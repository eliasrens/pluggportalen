// ============================================================================
// Läxor F (#941, spec §6.2, §9): "18 av 24 klara" i lärarens lista och
// översikten per elev (klick på siffran). Laddas lat med listan (laxl-lista.js).
//
// Kvoten (docs/LAXOR.md, beslut F):
//   • Siffran = EN räknefråga per läxa (getCountFromServer, klar == true) –
//     en läsning per läxa i stället för en per elev. Bara läxor som syns i
//     listan: de öppna veckorna direkt, "Äldre läxor" först när den fälls ut.
//     Schemalagda läxor får ingen siffra (eleverna ser dem inte än).
//   • Översikten (klick) läser läxans bockar (≤ en per elev) och elevernas
//     namn (en gång per klass och listvisning) – den exakta siffran ersätter
//     räknefrågans (bara klassens nuvarande elever räknas).
//   • Svaren sparas så länge listan visas: Arkivera/Radera ritar om korten
//     utan att läsa något igen. Siffrorna läses om högst en gång i minuten
//     medan listan och fliken syns (uppdatera, #945).
// ============================================================================

import { db } from "../../firebase-config.js";
import {
  collection, getCountFromServer, getDocs, query, where,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStudentsByIds } from "../../data-content.js";
import { el, esc, icon } from "../../teacher-shared.js";
import { kapaAntal, klaraText, oversikt, skaRaknas, skaUppdatera } from "./laxl-klara-logik.js";
import { SAMLING } from "./laxl-data.js";

const bockarRef = (laxaId) => collection(db, SAMLING, laxaId, "elev");

/**
 * Räknarna för en klass. `fyll(rot, laxor)` efter varje omritning av korten.
 * @param {{ id: string, studentIds?: string[] }} klass
 */
export function klaraRaknare(klass) {
  const elever = [...new Set(Array.isArray(klass?.studentIds) ? klass.studentIds.filter(Boolean) : [])];
  const totalt = elever.length;
  const antal = new Map(); // laxaId → Promise<number> (räknefrågan eller översiktens exakta)
  const kopplade = new Map(); // laxaId → knappen (siffran) i listan
  let namnLofte = null;
  let senast = Date.now();

  const raknaAntal = (laxaId) => {
    if (!antal.has(laxaId)) {
      const p = getCountFromServer(query(bockarRef(laxaId), where("klar", "==", true)))
        .then((s) => kapaAntal(s.data().count, totalt));
      p.catch(() => { if (antal.get(laxaId) === p) antal.delete(laxaId); }); // nästa omritning försöker igen
      antal.set(laxaId, p);
    }
    return antal.get(laxaId);
  };

  const hamtaNamn = () => {
    namnLofte ||= getStudentsByIds(elever)
      .then((lista) => Object.fromEntries(lista.map((s) => [s.id, s.namn || s.username || ""])))
      .catch((err) => {
        namnLofte = null;
        throw err;
      });
    return namnLofte;
  };

  async function visaSiffra(knapp, laxaId) {
    const text = knapp.querySelector(".lxl-klara-text");
    if (!totalt) {
      text.textContent = klaraText(0, 0);
      return;
    }
    try {
      const a = await raknaAntal(laxaId);
      text.textContent = klaraText(a, totalt);
      knapp.classList.toggle("lxl-klara-alla", a === totalt);
    } catch (err) {
      console.warn("Läxor: klara kunde inte räknas", laxaId, err);
      text.textContent = "Se vilka som är klara";
    }
  }

  async function oppna(kort, knapp, laxa) {
    const panelId = `lxl-ov-${laxa.id}`;
    const finns = kort.querySelector(".lxl-oversikt");
    if (finns) {
      finns.remove();
      knapp.setAttribute("aria-expanded", "false");
      return;
    }
    const panel = el(`<div class="lxl-oversikt" id="${esc(panelId)}"><div class="spinner">Hämtar elevernas bockar…</div></div>`);
    kort.querySelector(".lxl-kort-knappar").before(panel);
    knapp.setAttribute("aria-expanded", "true");
    knapp.setAttribute("aria-controls", panelId);
    await ritaPanel(panel, knapp, laxa);
  }

  async function ritaPanel(panel, knapp, laxa) {
    let bockar, namn;
    try {
      [bockar, namn] = await Promise.all([
        getDocs(bockarRef(laxa.id)).then((s) => new Map(s.docs.map((d) => [d.id, d.data()]))),
        hamtaNamn(),
      ]);
    } catch (err) {
      console.warn("Läxor: översikten kunde inte läsas", laxa.id, err);
      if (!panel.isConnected) return;
      panel.replaceChildren(el(`<p class="err-inline">Elevernas bockar gick inte att läsa just nu. Försök igen om en stund.</p>`));
      return;
    }
    if (!panel.isConnected) return;
    const ov = oversikt({ laxa, studentIds: elever, namn, bockar, nu: Date.now() });
    antal.set(laxa.id, Promise.resolve(ov.antal));
    visaSiffra(knapp, laxa.id);
    panel.replaceChildren(el(panelHtml(ov)));
    panel.querySelector('[data-act="uppdatera"]')?.addEventListener("click", () => {
      panel.replaceChildren(el(`<div class="spinner">Hämtar elevernas bockar…</div>`));
      ritaPanel(panel, knapp, laxa);
    });
  }

  function koppla(kort, laxa) {
    const plats = kort.querySelector(".lxl-klara");
    if (!plats || plats.dataset.kopplad) return;
    plats.dataset.kopplad = "1";
    plats.hidden = false;
    const knapp = el(`<button type="button" class="lxl-klara-knapp" aria-expanded="false">
      ${icon("users", 15)}<span class="lxl-klara-text">Räknar…</span>
    </button>`);
    plats.replaceChildren(knapp);
    kopplade.set(laxa.id, knapp);
    knapp.addEventListener("click", () => oppna(kort, knapp, laxa));
    visaSiffra(knapp, laxa.id);
  }

  /** Koppla räknarna i de synliga korten; korten under en stängd <details> när den öppnas. */
  function fyll(rot, laxor) {
    const nu = Date.now();
    const perId = new Map(laxor.map((l) => [l.id, l]));
    const kopplaI = (omrade) => omrade.querySelectorAll(".lxl-kort[data-id]").forEach((kort) => {
      if (kort.parentElement.closest("details:not([open])")) return;
      const laxa = perId.get(kort.dataset.id);
      if (laxa && skaRaknas(laxa, nu)) koppla(kort, laxa);
    });
    kopplaI(rot);
    rot.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => {
      if (d.open) kopplaI(d);
    }));
  }

  /**
   * Läs om siffrorna i listan (#945: eleverna bockar medan läraren tittar).
   * Anropas av listan med jämna mellanrum och när fliken syns igen; läser bara
   * om det gått UPPDATERA_MS sedan sist och fliken syns. Öppna översikter rörs inte.
   */
  function uppdatera(nu = Date.now(), synlig = document.visibilityState === "visible") {
    if (!skaUppdatera(senast, nu, synlig)) return false;
    senast = nu;
    for (const [laxaId, knapp] of kopplade) {
      if (!knapp.isConnected) {
        kopplade.delete(laxaId);
        continue;
      }
      antal.delete(laxaId);
      visaSiffra(knapp, laxaId);
    }
    return true;
  }

  return { fyll, uppdatera };
}

function panelHtml(ov) {
  if (!ov.totalt) {
    return `<div><p class="hint">Klassen har inga elever än.</p></div>`;
  }
  const huvud = ov.bilagor.map((b) => `<th scope="col">${esc(b.rubrik)}</th>`).join("");
  const rader = ov.rader.map((r) => `<tr class="${r.klar ? "lxl-ov-klar" : ""}">
      <th scope="row">${esc(r.namn)}</th>
      <td class="lxl-ov-bock">${r.klar
        ? `<span class="lxl-ov-ja" aria-label="Klar">✓</span>${r.nar ? ` <span class="hint">${esc(r.nar)}</span>` : ""}`
        : `<span class="lxl-ov-nej" aria-label="Inte klar">–</span>`}</td>
      ${r.resultat.map((x) => `<td class="${x.natt ? "lxl-ov-natt" : x.finns ? "" : "lxl-ov-tom"}">${esc(x.text)}</td>`).join("")}
    </tr>`).join("");
  const inte = ov.rader.filter((r) => !r.klar).length;
  const typer = new Set(ov.bilagor.map((b) => b.typ));
  const fot = [
    typer.has("glosor") && "Glosor: bästa resultat i procent.",
    typer.has("tabell") && "Gångertabell: flest rätt i rad och rätt svar totalt.",
    typer.size && "Grönt = målet nått.",
  ].filter(Boolean).join(" ");
  return `<div>
    <div class="lxl-ov-topp">
      <p class="lxl-ov-summa"><b>${esc(klaraText(ov.antal, ov.totalt))}</b>${inte && inte < ov.totalt ? ` <span class="hint">· ${inte} inte klara än</span>` : ""}</p>
      <button type="button" class="btn small ghost" data-act="uppdatera">Uppdatera</button>
    </div>
    <div class="lxl-ov-rulla">
      <table class="lxl-ov-tabell">
        <thead><tr><th scope="col">Elev</th><th scope="col">Klar</th>${huvud}</tr></thead>
        <tbody>${rader}</tbody>
      </table>
    </div>
    ${fot ? `<p class="hint lxl-ov-fot">${fot}</p>` : ""}
  </div>`;
}
