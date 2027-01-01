// ============================================================================
// Läxor F (#941, spec §6.2, §9): "18 av 24 klara" i lärarens lista och
// eleverna i detaljytan (klick på raden). Laddas lat med listan (laxl-lista.js).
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
import { h, ikon, knapp, tabell } from "../../larare-ui/index.js";
import { felText } from "../../larare-undervisning/vy.js";
import { stapel } from "../../larare-undervisning/stapel.js";
import { kapaAntal, klaraText, oversikt, skaRaknas, skaUppdatera } from "./laxl-klara-logik.js";
import { SAMLING } from "./laxl-data.js";

const bockarRef = (laxaId) => collection(db, SAMLING, laxaId, "elev");

/**
 * Räknarna för en klass: fyll() för listan, detalj() för detaljytan.
 * @param {{ id: string, studentIds?: string[] }} klass
 */
export function klaraRaknare(klass) {
  const elever = [...new Set(Array.isArray(klass?.studentIds) ? klass.studentIds.filter(Boolean) : [])];
  const totalt = elever.length;
  const antal = new Map(); // laxaId → Promise<number> (räknefrågan eller översiktens exakta)
  const kopplade = new Map(); // laxaId → platsen för siffran i listan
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

  /** Siffran i raden: en stapel och "18 av 24 klara". */
  async function visaSiffra(plats, laxaId) {
    if (!totalt) return void plats.replaceChildren(klaraText(0, 0));
    try {
      const a = await raknaAntal(laxaId);
      plats.replaceChildren(stapel(a, totalt), klaraText(a, totalt));
    } catch (err) {
      console.warn("Läxor: klara kunde inte räknas", laxaId, err);
      plats.replaceChildren("Se vilka som är klara");
    }
  }

  /**
   * Räkna i de rader som syns; raderna under en stängd del räknas när den öppnas.
   * Anropas efter varje omritning av listan.
   */
  function fyll(rot, laxor) {
    const nu = Date.now();
    const perId = new Map(laxor.map((l) => [l.id, l]));
    for (const li of rot.querySelectorAll("[data-laxa]")) {
      if (li.closest("[hidden]")) continue;
      const laxa = perId.get(li.dataset.laxa), plats = li.querySelector(".lxl-klara");
      if (!laxa || !skaRaknas(laxa, nu) || kopplade.get(laxa.id) === plats) continue;
      kopplade.set(laxa.id, plats);
      plats.replaceChildren("Räknar…");
      visaSiffra(plats, laxa.id);
    }
  }

  // --- Detaljerna: vilka elever som är klara ------------------------------------------
  let oppen = null; // { id, el } – samma element medan läxan är vald, så att inget läses om när listan ritas om
  /** Eleverna i en läxa. Läses när detaljerna öppnas (ingenting för en läxa som eleverna inte ser än). */
  function detalj(laxa) {
    if (oppen?.id === laxa.id) return oppen.el;
    if (!skaRaknas(laxa, Date.now())) return null;
    const el = h("section", { class: "lxl-oversikt" });
    oppen = { id: laxa.id, el };
    ritaDetalj(el, laxa);
    return el;
  }
  const slappDetalj = () => { if (oppen && !oppen.el.isConnected) oppen = null; };

  async function ritaDetalj(el, laxa) {
    el.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Hämtar elevernas bockar…"));
    let bockar, namn;
    try {
      [bockar, namn] = await Promise.all([
        getDocs(bockarRef(laxa.id)).then((s) => new Map(s.docs.map((d) => [d.id, d.data()]))),
        hamtaNamn(),
      ]);
    } catch (err) {
      console.warn("Läxor: översikten kunde inte läsas", laxa.id, err);
      return el.replaceChildren(felText("Elevernas bockar gick inte att läsa just nu. Försök igen om en stund."), lasOm(el, laxa));
    }
    const ov = oversikt({ laxa, studentIds: elever, namn, bockar, nu: Date.now() });
    antal.set(laxa.id, Promise.resolve(ov.antal));
    const plats = kopplade.get(laxa.id);
    if (plats?.isConnected) visaSiffra(plats, laxa.id);
    const hade = el.contains(document.activeElement);
    el.replaceChildren(...elevlista(ov), lasOm(el, laxa));
    if (hade) el.querySelector("button")?.focus();
  }
  const lasOm = (el, laxa) => knapp({ text: "Uppdatera", namn: "Läs om vilka som är klara", onClick: () => ritaDetalj(el, laxa) });

  /**
   * Läs om siffrorna i listan (#945: eleverna bockar medan läraren tittar).
   * Anropas av listan med jämna mellanrum och när fliken syns igen; läser bara
   * om det gått UPPDATERA_MS sedan sist och fliken syns. Öppna översikter rörs inte.
   */
  function uppdatera(nu = Date.now(), synlig = document.visibilityState === "visible") {
    if (!skaUppdatera(senast, nu, synlig)) return false;
    senast = nu;
    for (const [laxaId, plats] of kopplade) {
      if (!plats.isConnected) {
        kopplade.delete(laxaId);
        continue;
      }
      antal.delete(laxaId);
      visaSiffra(plats, laxaId);
    }
    return true;
  }

  return { fyll, uppdatera, detalj, slappDetalj };
}

/** Översikten i detaljytan: hur många, vilka som inte är klara och allas resultat. */
function elevlista(ov) {
  if (!ov.totalt) return [h("p", { class: "lu-svag" }, "Klassen har inga elever än.")];
  const inte = ov.rader.filter((r) => !r.klar);
  const typer = new Set(ov.bilagor.map((b) => b.typ));
  const fot = [
    typer.has("glosor") && "Glosor: bästa resultat i procent.",
    typer.has("tabell") && "Gångertabell: flest rätt i rad och rätt svar totalt.",
    typer.size && "Blått = målet nått.",
  ].filter(Boolean).join(" ");
  const resultat = (r, i) => h("span", { class: r.resultat[i].natt ? "lxl-natt" : r.resultat[i].finns ? "" : "lu-svag" }, r.resultat[i].text);
  return [
    h("p", { class: "lu-brod lxl-summa" }, stapel(ov.antal, ov.totalt), h("b", {}, klaraText(ov.antal, ov.totalt)), inte.length > 0 && inte.length < ov.totalt && h("span", { class: "lu-svag" }, `${inte.length} inte klara än`)),
    h("h3", { class: "lu-underrubrik" }, "Eleverna"),
    h("div", { class: "lxl-rulla", tabindex: ov.bilagor.length ? "0" : null, role: "region", "aria-label": "Eleverna" }, tabell({ namn: "Eleverna i läxan", rader: ov.rader, kolumner: [
      { namn: "Elev", varde: (r) => r.namn, sortera: true },
      { namn: "Klar", varde: (r) => (r.klar ? 1 : 0), sortera: true, cell: (r) => (r.klar
        ? h("span", { class: "lxl-ja" }, ikon("check", 16), h("span", { class: "uv-dold" }, "Klar"), r.nar && h("span", { class: "lu-svag" }, r.nar))
        : h("span", { class: "lu-svag" }, "Inte klar")) },
      ...ov.bilagor.map((b, i) => ({ namn: b.rubrik, varde: (r) => r.resultat[i].text, cell: (r) => resultat(r, i) })),
    ] })),
    fot && h("p", { class: "lu-svag lu-brod" }, fot),
  ].filter(Boolean);
}
