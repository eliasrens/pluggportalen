// ============================================================================
// Prov (#740, spec §5.3): lärarens översikt under provet
//   #/larare/prov/tillfalle?t=<id>  en rad per elev, läses om var 60:e sekund +
//                                   "Uppdatera nu" (ALDRIG onSnapshot på svaren, §5.3)
//   Omprov / Extra tid (#748)       prov-anpassningar-rutor.js
//   Helskärmsläget (#810)           prov-helskarm-larare.js: pausade elever överst
//                                   (EN lyssnare, bara på pausad == true) + "Helskärm"
// Re-exporteras av prov-tillfallen-sida.js, som routen i app.js laddar (#271).
// ============================================================================

import { errText, esc, isTeacher, lamnad, renderGate, teacherNav } from "../teacher-shared.js";
import { getClasses } from "../data-classes.js";
import { getStudentsByIds } from "../data-content.js";
import { formatKlockslag } from "../class-lock.js";
import { serverNow, syncServerClock } from "../data-class-lock.js";
import { h, ikon, knapp, knapprad, sidhuvud } from "../larare-ui/index.js";
import { enkelYta, felText, oppnaYta, tillbaka } from "../larare-undervisning/vy.js";
import { arFraga } from "./prov-fragetyper.js";
import { STATUS, STATUS_NAMN } from "./prov-modell.js";
import { extraTidText, gallerElev, tillfalleNamn } from "./prov-anpassningar.js";
import { extraTidRuta } from "./prov-anpassningar-rutor.js";
import { helskarmPa } from "./prov-helskarm.js";
import { helskarmRuta, pausPanel } from "./prov-helskarm-larare.js";
import { hamtaSvar, hamtaTillfalle } from "./prov-tillfalle-data.js";
import { OVERSIKT_INTERVALL_MS, kvarText, oversiktRader, oversiktSumma } from "./prov-tillfalle-logik.js";
import { LISTA, tillfalleVal } from "./prov-tillfalle-val.js";

const antalFragor = (fragor) => (fragor || []).filter(arFraga).length;

/** Route-handler: lärarens översikt under provet (§5.3). */
export async function pageProvTillfalle(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const route = window.location.hash;
  const t = new URLSearchParams(route.split("?")[1] || "").get("t") || "";
  teacherNav(ctx, "provtillfallen");
  const rot = await oppnaYta(ctx, { cls: "provl-sida", laddar: "Laddar provet…", stilar: ["former.css", "prov.css"] });
  const bakat = () => tillbaka("Provtillfällen", LISTA);
  let tf;
  let elever;
  try {
    await syncServerClock();
    tf = t ? await hamtaTillfalle(t) : null;
    if (!tf) throw new Error("Provtillfället finns inte (det kan ha raderats).");
    const klass = (await getClasses()).find((c) => c.id === tf.classId);
    // Elevernas namn – en gång när vyn öppnas (§9.2: en klass i taget). Ett omprov: bara de valda (#748).
    elever = (await getStudentsByIds((klass?.studentIds || []).filter((id) => gallerElev(tf, id))))
      .map((e) => ({ id: e.id, namn: e.namn || e.username || e.id }))
      .sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
    tf.klassNamn = klass?.name || tf.classId;
  } catch (err) {
    rot.replaceChildren(enkelYta(bakat(), sidhuvud({ rubrik: "Prov" }), felText(errText(err))));
    return;
  }
  if (lamnad(ctx) || window.location.hash !== route) return;

  const huvud = h("div", {}), faktarad = h("p", { class: "lu-svag provl-fakta" }), knappar = h("div", {});
  const summa = h("p", { class: "lu-brod provl-summa", role: "status" }), uppdaterad = h("span", { class: "lu-svag provl-uppdaterad" });
  const tbody = h("tbody", {});
  const kolumn = (text) => h("th", { scope: "col", class: "lu-cell lu-kolumn" }, text);
  // #810: pausade elever överst, direkt (lyssnaren) – resten som förut en gång i minuten.
  // Lyssnarens dokument är färskare än minutläsningen – de ersätter elevens rad (även efter Släpp in).
  let svar = {};
  let senast = 0;
  let laddar = false;
  const panel = pausPanel({ tf, elever, onAndrat: (p) => {
    for (const [uid, d] of Object.entries(p)) svar[uid] = d;
    ritaHuvud();
    ritaTabell();
  } });
  const vy = enkelYta(bakat(), huvud, faktarad, knappar, h("div", { class: "teacher-dark uv-form" }, panel.el),
    h("section", { class: "uv-del provl-oversikt", "aria-label": "Eleverna" },
      h("div", { class: "provl-uppdatera" }, summa, h("span", { class: "provl-uppdatera-hoger" }, uppdaterad, knapp({ text: "Uppdatera nu", onClick: () => uppdatera(true) }))),
      h("div", { class: "provl-tabell-wrap" }, h("table", { class: "lu-tabell provl-tabell" },
        h("thead", {}, h("tr", {}, kolumn("Namn"), kolumn("Status"), kolumn("Besvarade"), tf.tidsgransMin && kolumn("Tid kvar"))), tbody))));
  rot.replaceChildren(vy);
  const lamnat = () => {
    if (window.location.hash === route && vy.isConnected) return;
    panel.stoppa();
    window.removeEventListener("hashchange", lamnat);
  };
  window.addEventListener("hashchange", lamnat);

  function ritaHuvud() {
    const v = tillfalleVal(ctx, tf, { klar: () => uppdatera(true), raderad: () => ctx.go(LISTA) });
    const omRitat = () => { ritaHuvud(); ritaTabell(); };
    // Sidans huvudknapp följer läget: Öppna → Stäng → Rätta.
    const huvudval = tf.status === STATUS.FORBERETT ? v.oppna : tf.status === STATUS.OPPET ? v.stang : v.ratta;
    huvud.replaceChildren(sidhuvud({ rubrik: tillfalleNamn(tf), klass: tf.klassNamn, knappar: [knapp({ ...huvudval, ikon: null, typ: "huvud" })] }));
    const namn = Object.fromEntries(elever.map((e) => [e.id, e.namn]));
    faktarad.textContent = [STATUS_NAMN[tf.status] || tf.status, `${antalFragor(tf.fragor)} frågor`,
      tf.tidsgransMin ? `${tf.tidsgransMin} minuter per elev` : "ingen tidsgräns", `${elever.length} elever`,
      tf.tidsgransMin ? extraTidText(tf.extraTid, namn) : ""].filter(Boolean).join(" · ");
    knappar.replaceChildren(knapprad(...[
      v.ratta, v.rattaAlla, v.resultat, v.oppna,
      // Anpassningar (#748): extra tid medan provet pågår. Helskärmsläget (#810): av/på + undantag.
      tf.status === STATUS.OPPET && { text: "Extra tid", onClick: () => extraTidRuta(tf, elever, omRitat) },
      tf.status !== STATUS.STANGT && { text: `Helskärm: ${helskarmPa(tf) ? "på" : "av"}`, onClick: () => helskarmRuta(tf, elever, omRitat) },
      v.omprov, v.radera,
    ].filter((k) => k && k !== huvudval).map((k) => knapp({ ...k, ikon: null, typ: k.tabort ? "tabort" : "vanlig" }))));
  }
  function ritaTabell() {
    // #810: lyssnaren vet vilka som är pausade just nu – den går före minutläsningen.
    const live = panel.pausade();
    const svarNu = Object.fromEntries(Object.entries(svar).map(([uid, d]) => [uid, { ...d, pausad: !!live[uid] }]));
    const rader = oversiktRader(elever, svarNu, tf, serverNow());
    const sum = oversiktSumma(rader);
    const pausade = rader.filter((r) => r.pausad).length;
    summa.innerHTML = `<b>${sum.antal} elever:</b> ${sum.ej} inte börjat · ${sum.skriver} skriver${
      pausade ? ` (${pausade} pausad${pausade === 1 ? "" : "e"})` : ""} · ${sum.inlamnat} inlämnat`;
    const cell = (html, tagg = "td", attr = "") => `<${tagg} class="lu-cell"${attr}>${html}</${tagg.split(" ")[0]}>`;
    tbody.innerHTML = rader.map((r) => `<tr class="provl-elev provl-elev-${r.status}">
      ${cell(`<span class="lu-radnamn">${esc(r.namn)}</span>${r.extraMin ? ` <span class="lu-svag" title="Extra tid">+${r.extraMin} min</span>` : ""}${
        r.helskarmFel ? ` <span class="lu-pagar">Helskärm fungerade inte</span>` : ""}`, "th", ' scope="row"')}
      ${cell(`<span class="provl-elevstatus provl-elevstatus-${r.pausad ? "pausad" : r.status}">${r.status === "inlamnat" && !r.pausad ? ikon("check", 14).outerHTML : ""}${esc(r.statusText)}${r.inlamnadNar === "tid" ? " (tiden)" : r.inlamnadNar === "stangt" ? " (stängt)" : ""}</span>`)}
      ${cell(r.status === "ej" ? "–" : `${r.besvarade} av ${r.antal}`)}
      ${tf.tidsgransMin ? cell(r.kvarMs == null ? "–" : esc(kvarText(r.kvarMs).replace(/ kvar$/, ""))) : ""}
    </tr>`).join("") || `<tr><td colspan="4" class="lu-cell">Klassen har inga elever.</td></tr>`;
    uppdaterad.textContent = senast ? `Uppdaterad ${formatKlockslag(senast)}` : "";
  }
  // Svaren läses om var 60:e sekund och med "Uppdatera nu" – aldrig onSnapshot,
  // och inte medan fliken är dold (§5.3, §9.1: 25 elever × 40 läsningar).
  async function uppdatera(medTillfalle = false) {
    if (laddar) return;
    laddar = true;
    try {
      if (medTillfalle) {
        const ny = await hamtaTillfalle(t);
        if (!ny) return ctx.go(LISTA);
        Object.assign(tf, ny);
        ritaHuvud();
      }
      if (tf.status !== STATUS.FORBERETT) svar = await hamtaSvar(t);
      senast = serverNow();
      ritaTabell();
    } catch (err) {
      uppdaterad.textContent = `Kunde inte uppdatera: ${errText(err)}`;
    } finally {
      laddar = false;
    }
  }
  ritaHuvud();
  await uppdatera();

  const iv = setInterval(() => {
    if (window.location.hash !== route || !vy.isConnected) return clearInterval(iv), lamnat();
    if (!document.hidden && tf.status === STATUS.OPPET && serverNow() - senast >= OVERSIKT_INTERVALL_MS) uppdatera();
    else ritaTabell(); // tid kvar räknas ner utan läsning
  }, 15_000);
}
