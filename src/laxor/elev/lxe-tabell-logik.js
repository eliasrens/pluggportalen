// ============================================================================
// Läxor E2 (#942, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.3): gångertabell-
// övningens rena logik – frågekällan och räknaren. Ingen DOM, ingen Firebase;
// testas i Node (test/laxor-tabell.test.js). Vyn är lxe-tabell.js,
// sparningen lxe-tabell-spara.js.
//
//   tabellKalla(bilaga, { rng?, aterEfter? }) → { next(), missad(q) }
//     Generatorn med lärarens tabeller (opts.tabeller/division). Ett missat
//     tal kommer tillbaka "strax efter": aterEfter frågor emellan (default 2)
//     – aldrig samma fråga två gånger i rad. missad(q) anropas när NÄSTA
//     fråga redan visas (fast-answer.js drar den före onAnswer), den räknas
//     alltså som den första emellan.
//   nyRaknare(mal, sparat?) → räknaren (rätt i rad, bästa hittills, osparat)
//   nySpelraknare()       → räknaren för "Hoppa på isflak" (#969): inget mål, och
//                           attSpara ger aldrig basta (målet nås bara i "Skriv svaren")
//   ateruppta(r, mal, sparat?)  vyn öppnas igen: ny omgång, det osparade är kvar
//   registrera(r, ratt) → { malNatt, nyttBasta }
//   nyOmgang(r)           "Vill du köra en gång till?" → rätt i rad = 0
//   attSpara(r)           → { basta?, ratt, forsok, fore } att lägga till i bocken
//                           (ratt/forsok som ÖKNINGAR sedan förra sparningen,
//                           fore = förra sparade bästa) eller null om inget nytt
//   angraSpara(r, ut)     sparningen misslyckades → ökningarna läggs tillbaka
//
// BOCKENS FÄLT (§3, tabell[bilagaId]): basta = flest rätt i rad (någonsin),
// ratt = rätt svar totalt, forsok = antal omgångar med minst ett svar (en
// omgång = från "Skriv svaren"/"Kör igen" till målet eller till eleven slutar;
// samma betydelse som glosornas "Skriv"-omgångar). I Havshoppet är en omgång en
// spelstart, inte ett plask.
// ============================================================================

import { createMultGenerator, isMirror } from "../../mult/generator.js";
import { STANDARD_MAL } from "../typer/tabell.js";

const krockar = (p, q) => !!p && !!q && (p.key === q.key || isMirror(p, q));

/** Frågekällan för en tabellbilaga ({ tabeller, division }). */
export function tabellKalla(b, { rng, aterEfter = 2 } = {}) {
  const gen = createMultGenerator({ tabeller: b.tabeller, division: b.division === true, rng });
  const ater = []; // { q, kvar } – missade frågor som ska tillbaka
  let forra = null;

  function next() {
    for (const m of ater) m.kvar--;
    let q = null;
    const i = ater.findIndex((m) => m.kvar <= 0 && !krockar(forra, m.q));
    if (i >= 0) q = ater.splice(i, 1)[0].q;
    else {
      // Generatorn undviker sin egen förra fråga – men förra VISADE kan vara en återkommande.
      q = gen.next();
      for (let n = 0; n < 3 && krockar(forra, q); n++) q = gen.next();
    }
    forra = q;
    return q;
  }

  /** Eleven svarade fel: frågan kommer tillbaka strax (en gång per miss, inga dubbletter i kön). */
  function missad(q) {
    if (!q || ater.some((m) => m.q.key === q.key)) return;
    ater.push({ q, kvar: aterEfter });
  }

  return { next, missad };
}

/**
 * Räknaren. sparat = bockens tabell[bilagaId] (eller null) – "bästa hittills"
 * börjar där.
 */
export function nyRaknare(mal, sparat = null) {
  const m = Number.isInteger(mal) && mal > 0 ? mal : STANDARD_MAL;
  return {
    mal: m,
    iRad: 0,
    basta: Math.max(0, Number(sparat?.basta) || 0),
    sparatBasta: Math.max(0, Number(sparat?.basta) || 0),
    nyaRatt: 0,      // rätt sedan förra sparningen
    nyaOmgangar: 0,  // påbörjade omgångar sedan förra sparningen
    svarIOmgang: 0,
    klar: false,     // målet nått i den här omgången
  };
}

/** Räknaren för Havshoppet: samma ökningar, men inget mål och aldrig något bästa i bocken. */
export const nySpelraknare = () => ({ ...nyRaknare(Number.MAX_SAFE_INTEGER), spel: true });

/** Vyn öppnas igen i samma session: det som inte hann sparas och bästa hittills följer med. */
export function ateruppta(r, mal, sparat = null) {
  const ny = nyRaknare(mal, sparat);
  r.mal = ny.mal;
  r.basta = Math.max(r.basta, ny.basta);
  r.sparatBasta = Math.max(r.sparatBasta, ny.basta);
  nyOmgang(r);
}

/** Ett svar. Rätt → +1 i rad (och kanske nytt bästa); fel → 0 i rad. */
export function registrera(r, ratt) {
  if (r.klar) return { malNatt: false, nyttBasta: false };
  if (r.svarIOmgang++ === 0) r.nyaOmgangar++;
  if (!ratt) {
    r.iRad = 0;
    return { malNatt: false, nyttBasta: false };
  }
  r.nyaRatt++;
  r.iRad++;
  const nyttBasta = r.iRad > r.basta;
  if (nyttBasta) r.basta = r.iRad;
  const malNatt = r.iRad >= r.mal;
  if (malNatt) r.klar = true;
  return { malNatt, nyttBasta };
}

/** En ny omgång ("Kör igen"). */
export function nyOmgang(r) {
  r.iRad = 0;
  r.svarIOmgang = 0;
  r.klar = false;
}

/** Det som ska sparas nu (och nollställ ökningarna), eller null om inget är nytt. */
export function attSpara(r) {
  if (!r.nyaRatt && !r.nyaOmgangar && r.basta <= r.sparatBasta) return null;
  const ut = { ...(r.spel ? {} : { basta: r.basta }), ratt: r.nyaRatt, forsok: r.nyaOmgangar, fore: r.sparatBasta };
  r.nyaRatt = 0;
  r.nyaOmgangar = 0;
  r.sparatBasta = r.basta;
  return ut;
}

/** Sparningen misslyckades: lägg tillbaka ökningarna så att nästa sparning tar dem. */
export function angraSpara(r, ut) {
  r.nyaRatt += ut.ratt;
  r.nyaOmgangar += ut.forsok;
  r.sparatBasta = Math.min(r.sparatBasta, ut.fore);
}
