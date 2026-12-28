// ============================================================================
// Fråga klassen (#931, spec §5.2): listan över frågestunderna
// ----------------------------------------------------------------------------
// Per klass, nyast först: titel, antal frågor, status (Förberedd / Öppen · 14
// av 22 har svarat / Stängd) och knapparna Öppna, Redigera (förberedd), Stäng,
// Öppna igen, Visa resultat, Projektor, Kopiera (ny förberedd kopia, valfri
// klass) och Radera (bekräftelse i en rad på sidan, inte confirm()).
// Visa resultat/Projektor är bara länkar – vyerna byggs i D (#5.4) och E (§5.5).
// Läsningar: en fråga per 30 klasser + svaren för varje ÖPPEN frågestund
// (räknaren "14 av 22"), en gång när listan ritas.
// ============================================================================

import { el, emptyState, errText, esc, icon, wireHashLinks } from "../../teacher-shared.js";
import {
  hamtaSvar, kopieraFragestund, listaFragestunder, oppnaFragestund, raderaFragestund, stangFragestund,
} from "../fraga-data.js";
import { STATUS, VISNING, harSvarat } from "../fraga-modell.js";
import {
  MALLAR, NY_HASH, antalFragorText, grupperaPerKlass, knappar, projektorHash, redigeraHash, resultatHash, statusText, tillMs,
} from "./fkl-logik.js";
import { minaKlasser } from "./page-larare-fraga.js";

const datum = (ms) => (ms ? new Date(ms).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }) : "");

/** En knapp i raden (act = knappar() i fkl-logik.js). */
function knappHtml(act, fs) {
  const namn = esc(fs.titel);
  switch (act) {
    case "oppna": return `<button type="button" class="btn gron small" data-act="oppna">Öppna</button>`;
    case "redigera": return `<button type="button" class="btn ghost small" data-hash="${esc(redigeraHash(fs.id))}">${icon("pencil", 15)}<span>Redigera</span></button>`;
    case "stang": return `<button type="button" class="btn small" data-act="stang">Stäng</button>`;
    case "oppnaIgen": return `<button type="button" class="btn ghost small" data-act="oppna">Öppna igen</button>`;
    case "resultat": return `<button type="button" class="btn ghost small" data-hash="${esc(resultatHash(fs.id))}">${icon("chart", 15)}<span>Visa resultat</span></button>`;
    case "projektor": return `<button type="button" class="btn ghost small" data-hash="${esc(projektorHash(fs.id))}">${icon("eye", 15)}<span>Projektor</span></button>`;
    case "kopiera": return `<button type="button" class="btn ghost small" data-act="kopiera" aria-label="Kopiera ${namn}">${icon("copy", 15)}<span>Kopiera</span></button>`;
    case "radera": return `<button type="button" class="btn ghost small danger" data-act="radera" title="Radera" aria-label="Radera ${namn}">${icon("trash", 15)}</button>`;
    default: return "";
  }
}

function radHtml(fs) {
  const val = [
    antalFragorText((fs.fragor || []).length),
    fs.visning === VISNING.TYST ? "Tyst" : "Live på projektorn",
    fs.anonym !== false ? "Anonym" : "Med namn",
    fs.visaForElever === true ? "Eleverna ser resultatet" : "",
    datum(tillMs(fs.oppnad) ?? tillMs(fs.skapad)),
  ].filter(Boolean);
  return `<li class="fkl-rad" data-fs="${esc(fs.id)}">
    <div class="fkl-rad-info">
      <span class="fkl-rad-titel">${esc(fs.titel)}</span>
      <span class="fkl-status fkl-status-${esc(fs.status)}" data-status>${esc(statusText(fs))}</span>
      <span class="hint fkl-rad-val">${val.map(esc).join(" · ")}</span>
    </div>
    <div class="fkl-rad-knappar">${knappar(fs).map((a) => knappHtml(a, fs)).join("")}</div>
  </li>`;
}

/**
 * Listan. `meddelande` (HTML) visas överst, t.ex. efter att en frågestund
 * skapats i formuläret.
 */
export async function renderLista(ctx, host, { meddelande = "" } = {}) {
  host.replaceChildren(el(`<div class="spinner">Laddar frågestunderna…</div>`));
  const route = window.location.hash;
  let klasser, role, fragestunder;
  try {
    ({ role, klasser } = await minaKlasser());
    fragestunder = klasser.length ? await listaFragestunder(klasser.map((c) => c.id)) : [];
  } catch (err) {
    host.replaceChildren(el(`<div class="panel"><div class="msg error">Kunde inte läsa frågestunderna: ${esc(errText(err))}</div></div>`));
    return;
  }
  if (window.location.hash !== route) return;
  const omRita = (html) => renderLista(ctx, host, { meddelande: html });

  const vy = el(`<div class="fkl-lista">
    <div class="fkl-msg" aria-live="polite">${meddelande}</div>
    <div class="fkl-topp">
      <p class="hint fkl-ingress">Fråga klassen något – låt dem rösta, önska eller tycka till. Eleverna svarar under
        <b>Fråga klassen</b> i sin meny när du har öppnat frågan.</p>
      <button type="button" class="btn gron" data-hash="${esc(NY_HASH)}">${icon("plus", 16)}<span>Ny fråga</span></button>
    </div>
    <div class="fkl-mallar">
      <span class="hint">Snabbstart:</span>
      ${MALLAR.map((m) => `<button type="button" class="btn ghost small fkl-mall" data-hash="${esc(`${NY_HASH}&mall=${m.key}`)}">${esc(m.namn)}</button>`).join("")}
    </div>
    <div class="fkl-klasser"></div>
  </div>`);
  const fel = (text, err) => {
    console.warn(text, err);
    omRita(`<div class="msg error">${esc(text)}: ${esc(errText(err))}</div>`);
  };

  const grupper = grupperaPerKlass(fragestunder, klasser);
  const lista = vy.querySelector(".fkl-klasser");
  if (!grupper.length) {
    lista.append(emptyState(null, {
      icon: "chat", title: "Inga frågor än",
      text: klasser.length ? "Tryck <b>Ny fråga</b> eller välj en snabbstart ovanför." : "Du har inga klasser än.",
    }));
  }
  for (const { klass, lista: fsLista } of grupper) {
    const elever = (klass.studentIds || []).length;
    const sek = el(`<section class="panel fkl-klass">
      <h2 class="fkl-klass-namn">${esc(klass.name || klass.id)}</h2>
      <ul class="fkl-rader">${fsLista.map(radHtml).join("")}</ul>
    </section>`);
    for (const fs of fsLista) {
      const li = sek.querySelector(`li[data-fs="${CSS.escape(fs.id)}"]`);
      const knapp = (act) => li.querySelector(`[data-act="${act}"]`);
      const upptagen = (b, text) => {
        li.querySelectorAll("button").forEach((x) => (x.disabled = true));
        if (b) b.textContent = text;
      };
      knapp("oppna")?.addEventListener("click", async (e) => {
        upptagen(e.currentTarget, "Öppnar…");
        try {
          await oppnaFragestund(fs);
          omRita(`<div class="msg ok">"${esc(fs.titel)}" är öppen. Eleverna i ${esc(klass.name || klass.id)} kan svara nu.</div>`);
        } catch (err) {
          fel("Frågan kunde inte öppnas", err);
        }
      });
      knapp("stang")?.addEventListener("click", async (e) => {
        upptagen(e.currentTarget, "Stänger…");
        try {
          // Med "Visa resultatet för eleverna" skriver stangFragestund också resultatet (utan namn).
          await stangFragestund(fs);
          omRita(`<div class="msg ok">"${esc(fs.titel)}" är stängd.${fs.visaForElever === true ? " Eleverna kan se resultatet." : ""}</div>`);
        } catch (err) {
          fel("Frågan kunde inte stängas", err);
        }
      });
      knapp("kopiera").addEventListener("click", () => kopieraRuta(li, fs, klasser, role.uid, omRita));
      knapp("radera").addEventListener("click", () => raderaRuta(li, fs, omRita));
      // "14 av 22 har svarat": svaren läses en gång för de öppna.
      if (fs.status === STATUS.OPPEN) {
        hamtaSvar(fs.id).then((svar) => {
          const n = svar.filter((s) => harSvarat(s.svar, fs.fragor)).length;
          li.querySelector("[data-status]").textContent = statusText(fs, { svarat: n, elever });
        }, (err) => console.warn("Fråga klassen: svaren", err));
      }
    }
    lista.append(sek);
  }
  wireHashLinks(ctx, vy);
  host.replaceChildren(vy);
}

/** En ruta direkt under raden (Kopiera, Radera); en i taget. */
function rutaUnder(li, html, etikett) {
  li.closest(".fkl-klasser").querySelector(".fkl-ruta")?.remove();
  const ruta = el(`<div class="msg fkl-ruta" role="group" aria-label="${esc(etikett)}">${html}</div>`);
  li.after(ruta);
  ruta.querySelector('[data-act="nej"]').addEventListener("click", () => ruta.remove());
  ruta.addEventListener("keydown", (e) => { if (e.key === "Escape") ruta.remove(); });
  (ruta.querySelector("select") || ruta.querySelector('[data-act="ja"]')).focus();
  return ruta;
}

/** Kopiera (§5.2): en ny förberedd kopia – samma klass eller en annan. */
function kopieraRuta(li, fs, klasser, uid, omRita) {
  const ruta = rutaUnder(li, `
    <label class="fkl-ruta-falt">Kopiera <b>${esc(fs.titel)}</b> till
      <select data-f="klass">${klasser.map((c) =>
        `<option value="${esc(c.id)}"${c.id === fs.classId ? " selected" : ""}>${esc(c.name || c.id)}</option>`).join("")}</select>
    </label>
    <span class="hint">Kopian blir förberedd – du öppnar den när du vill.</span>
    <span class="fkl-knappar">
      <button type="button" class="btn small gron" data-act="ja">${icon("copy", 15)}<span>Kopiera</span></button>
      <button type="button" class="btn small ghost" data-act="nej">Avbryt</button>
    </span>`, "Kopiera frågan");
  const ja = ruta.querySelector('[data-act="ja"]');
  ja.addEventListener("click", async () => {
    const classId = ruta.querySelector('[data-f="klass"]').value;
    const klass = klasser.find((c) => c.id === classId);
    ja.disabled = true;
    ja.lastElementChild.textContent = "Kopierar…";
    try {
      await kopieraFragestund(fs, classId, uid);
      omRita(`<div class="msg ok">En kopia av "${esc(fs.titel)}" ligger nu som förberedd i ${esc(klass?.name || classId)}.</div>`);
    } catch (err) {
      ja.disabled = false;
      ja.lastElementChild.textContent = "Kopiera";
      const f = err?.fel ? Object.values(err.fel)[0] : errText(err);
      ruta.querySelector(".fkl-ruta-fel")?.remove();
      ruta.append(el(`<p class="err-inline fkl-ruta-fel">Kopian kunde inte skapas: ${esc(f)}</p>`));
    }
  });
}

/** Radera (§3): bekräftelse först; alla svar raderas också. */
function raderaRuta(li, fs, omRita) {
  const ruta = rutaUnder(li, `
    <span>Radera <b>${esc(fs.titel)}</b>? Alla svar raderas också. Det går inte att ångra.</span>
    <span class="fkl-knappar">
      <button type="button" class="btn small danger" data-act="ja">${icon("trash", 15)}<span>Radera</span></button>
      <button type="button" class="btn small ghost" data-act="nej">Avbryt</button>
    </span>`, "Radera frågan");
  ruta.classList.add("warn");
  // Destruktivt: fokus på Avbryt, så att Enter inte raderar.
  ruta.querySelector('[data-act="nej"]').focus();
  const ja = ruta.querySelector('[data-act="ja"]');
  ja.addEventListener("click", async () => {
    ja.disabled = true;
    ja.lastElementChild.textContent = "Raderar…";
    try {
      await raderaFragestund(fs);
      omRita(`<div class="msg ok">"${esc(fs.titel)}" är raderad.</div>`);
    } catch (err) {
      ja.disabled = false;
      ja.lastElementChild.textContent = "Radera";
      ruta.querySelector(".fkl-ruta-fel")?.remove();
      ruta.append(el(`<p class="err-inline fkl-ruta-fel">Kunde inte radera: ${esc(errText(err))}</p>`));
    }
  });
}
