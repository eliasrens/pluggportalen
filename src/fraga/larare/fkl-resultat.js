// ============================================================================
// Fråga klassen (#933, spec §5.4): resultatvyn #/larare/fraga/resultat?id=
// ----------------------------------------------------------------------------
// Live-uppdaterad: EN onSnapshot på fragestunder/{id}/svar (§8), stängd när
// man lämnar vyn (hash-byte). "14 av 22 har svarat" (klassens elevantal som i
// Prov), en sektion per fråga med typens renderResultat, och – bara när
// frågestunden inte är anonym – vilka som inte svarat än. Exportera → CSV
// (fraga-csv.js, utan namn när den är anonym).
// Läsningar när vyn öppnas: frågestunden + klasslistan en gång, elevernas namn
// en gång (bara med namn). Anonym: namnen läses aldrig.
// ============================================================================

import { el, errText, esc, icon, wireHashLinks } from "../../teacher-shared.js";
import { getClasses } from "../../data-classes.js";
import { getStudentsByIds } from "../../data-content.js";
import { h } from "../delat.js";
import { csvFilnamn, resultatCsv } from "../fraga-csv.js";
import { hamtaFragestund, lyssnaSvar } from "../fraga-data.js";
import { STATUS, sammanstallFragestund } from "../fraga-modell.js";
import { fragetyp } from "../fragetyper.js";
import {
  ANONYM_TEXT, HASH, STATUS_NAMN, antalFragorText, harInteSvarat, projektorHash, svaradeUid, svaratText,
} from "./fkl-logik.js";

const elevNamn = (e) => e.namn || e.username || "Okänd elev";

/** Ladda ner en textfil (CSV) utan server – som Provs export. */
function laddaNer(text, filnamn) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = h("a", { href: url, download: filnamn, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** En fråga: rubrik, frågetext, antal svar och typens resultat (.fkl-). */
function fragaSektion(f, i, antalFragor, s) {
  const typ = fragetyp(f.typ);
  return h("section", { class: "panel fkl-res-fraga", "data-fraga": f.id },
    h("p", { class: "fkl-res-typ", text: `${antalFragor > 1 ? `Fråga ${i + 1} av ${antalFragor} · ` : ""}${typ.ikon} ${typ.namn}` }),
    h("h3", { class: "fkl-res-fragetext", text: f.text }),
    h("p", { class: "hint fkl-res-antal", text: s?.antal === 1 ? "1 elev har svarat på frågan" : `${s?.antal || 0} elever har svarat på frågan` }),
    typ.renderResultat(f, s, {}));
}

/**
 * Resultatvyn i lärarfliken (`host` = fliken under menyn).
 * @param {object} ctx teacherCtx
 * @param {HTMLElement} host
 * @param {{ id: string, route?: string }} o route = hashen när sidan öppnades (före den lata importen)
 */
export async function renderResultat(ctx, host, { id, route = window.location.hash }) {
  // Kvar på samma vy? Hashen kan vara densamma igen efter fram och tillbaka – då är host utbytt.
  const kvar = () => window.location.hash === route && host.isConnected;
  if (!kvar()) return;
  host.replaceChildren(el(`<div class="spinner">Laddar resultatet…</div>`));
  const tillbaka = `<a class="fkl-lank" data-hash="${esc(HASH)}">← Fråga klassen</a>`;
  const visaFel = (text) => {
    host.replaceChildren(el(`<div class="panel fkl-besked"><div class="msg error">${esc(text)}</div><p>${tillbaka}</p></div>`));
    wireHashLinks(ctx, host);
  };

  let fs, klass, namn;
  try {
    if (!id) throw new Error("Ingen frågestund vald.");
    fs = await hamtaFragestund(id);
    if (!fs) throw new Error("Frågestunden finns inte (den kan ha raderats).");
    klass = (await getClasses()).find((c) => c.id === fs.classId) || null;
    // Anonym: namnen läses aldrig (§3). Med namn: en gång, när vyn öppnas.
    namn = fs.anonym !== false ? null
      : Object.fromEntries((await getStudentsByIds(klass?.studentIds || [])).map((e) => [e.id, elevNamn(e)]));
  } catch (err) {
    if (kvar()) visaFel(errText(err));
    return;
  }
  if (!kvar()) return;

  const anonym = namn === null;
  const fragor = (fs.fragor || []).filter((f) => fragetyp(f.typ));
  const klassens = new Set(klass?.studentIds || []);
  const elever = klassens.size;
  const klassNamn = klass?.name || fs.classId;
  const vy = el(`<div class="fkl-res">
    <div class="panel fkl-res-huvud">
      ${tillbaka}
      <div class="fkl-res-rad">
        <h2 class="fkl-res-titel">${esc(fs.titel)} <span class="fkl-res-klass">· ${esc(klassNamn)}</span></h2>
        <span class="fkl-status fkl-status-${esc(fs.status)}">${esc(STATUS_NAMN[fs.status] || fs.status)}</span>
      </div>
      <p class="fkl-res-svarat" aria-live="polite" data-svarat></p>
      <p class="hint fkl-res-val">${esc(antalFragorText(fragor.length))} · ${anonym ? esc(ANONYM_TEXT) : "Med namn – du ser vilka som inte har svarat än."}</p>
      <div class="fkl-knappar fkl-res-knappar">
        <button type="button" class="btn small" data-act="exportera">${icon("save", 15)}<span>Exportera</span></button>
        <button type="button" class="btn ghost small" data-hash="${esc(projektorHash(fs.id))}">${icon("eye", 15)}<span>Projektor</span></button>
      </div>
      <div class="fkl-msg" aria-live="polite" data-fel></div>
    </div>
    <div class="fkl-res-saknas" data-saknas></div>
    <div class="fkl-res-fragor" data-fragor><div class="spinner">Laddar svaren…</div></div>
  </div>`);
  const $ = (sel) => vy.querySelector(sel);
  const exportera = $('[data-act="exportera"]');
  let svar = null;

  const rita = () => {
    const svarade = svaradeUid(svar, fragor);
    // "av 22" räknar klassens elever – en elev som flyttat ur klassen räknas inte där.
    const iKlassen = elever ? [...svarade].filter((uid) => klassens.has(uid)).length : svarade.size;
    $("[data-svarat]").textContent = svaratText(iKlassen, elever);
    exportera.disabled = svarade.size === 0;
    exportera.title = svarade.size ? "Alla svar som en CSV-fil (Excel)" : "Inga svar än";
    const s = sammanstallFragestund(fragor, svar);
    $("[data-fragor]").replaceChildren(...fragor.map((f, i) => fragaSektion(f, i, fragor.length, s.fragor[f.id])));
    if (anonym) return;
    const saknas = harInteSvarat(klass?.studentIds, svarade, namn);
    const rubrik = fs.status === STATUS.OPPEN ? "Har inte svarat än" : "Svarade inte";
    $("[data-saknas]").replaceChildren(h("section", { class: "panel fkl-res-vem" },
      saknas.length
        ? [h("h3", { class: "fkl-res-vem-rubrik", text: `${rubrik} (${saknas.length})` }),
          h("ul", { class: "fkl-res-namn" }, saknas.map((e) => h("li", { text: e.namn })))]
        : h("p", { class: "fkl-res-alla", text: elever ? "Alla har svarat! 🎉" : "Klassen har inga elever." })));
  };

  exportera.addEventListener("click", async () => {
    if (!svar) return;
    $("[data-fel]").replaceChildren();
    try {
      let namnFor = {};
      if (!anonym) {
        // Svar från elever som inte (längre) finns i klassen: läs deras namn nu.
        const okanda = [...svaradeUid(svar, fragor)].filter((uid) => !(uid in namn));
        if (okanda.length) for (const e of await getStudentsByIds(okanda)) namn[e.id] = elevNamn(e);
        namnFor = namn;
      }
      laddaNer(resultatCsv({ fragor, svarDocs: svar, anonym, namn: namnFor }), csvFilnamn(fs.titel, klassNamn));
    } catch (err) {
      $("[data-fel]").replaceChildren(el(`<div class="msg error">Kunde inte exportera: ${esc(errText(err))}</div>`));
    }
  });

  wireHashLinks(ctx, vy);
  host.replaceChildren(vy);

  // EN lyssnare (§8) – stängs när man lämnar vyn.
  const avsluta = lyssnaSvar(fs.id, (docs) => {
    svar = docs;
    rita();
  }, (err) => {
    console.warn("Fråga klassen: svaren", err);
    $("[data-fel]").replaceChildren(el(`<div class="msg error">Svaren kunde inte läsas: ${esc(errText(err))}</div>`));
  });
  const lamnat = () => {
    if (kvar() && vy.isConnected) return;
    avsluta();
    window.removeEventListener("hashchange", lamnat);
  };
  window.addEventListener("hashchange", lamnat);
}
