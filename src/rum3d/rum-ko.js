// ============================================================================
// Rummet i 3D (#1011): elevens kö till servern. En kö per elev, så länge fliken är öppen.
// Stängs rummet och öppnas igen medan servern dröjer fortsätter det nya rummet på samma kö.
// Därför går allt fram i den ordning eleven gjorde det, och inget gammalt skrivs sist.
//
//   const ko = koFor(meId, skriv)     skriv(patch) → Promise, från rum-spara.js
//     ko.taOver(rummet)     rummet = { sd, aktiv(), vidLage(lage), tuggaNekad() }, det senast öppnade
//     ko.lagg(patch)        det som väntar på nästa skrivning
//     ko.ny(arTugga)        det som väntar blir en egen rad i kön
//     ko.nu() → Promise     skicka → true när allt är sparat
//     ko.snart(ms)          skicka om en stund
//     ko.ovanpa(sd)         sd med allt som inte är bekräftat
//     ko.har(vag), ko.paVag, ko.stannat, ko.besked, ko.glom(), ko.sparaUndan()
//
// En skrivning i taget. Nekas den ligger den kvar först och provas igen efter en stund. Det
// obekräftade finns hela tiden i webbläsaren (rum-kvar.js), och tas bort först när servern svarat.
// ============================================================================

import { currentStudentId } from "../data.js";
import { medPatch, varde } from "./rum-andra.js";
import { minns } from "./rum-kvar.js";

const DROJER_MS = 8000; // utan nät svarar Firestore inte alls
const IGEN_MS = [2000, 5000, 15000, 30000, 60000];

const koer = new Map(); // uid → kön
const tom = (patch) => !Object.keys(patch).length;

/** Kön om den finns. */
export const oppenKo = (meId) => koer.get(meId) ?? null;

export function koFor(meId, skriv) {
  if (!koer.has(meId)) koer.set(meId, skapaKo(meId, skriv));
  return koer.get(meId);
}

function skapaKo(meId, skriv) {
  let vantar = {};
  let rader = []; // [{ patch, tugga, pa }] på väg till servern, i ordning
  let bas = {}; // fältväg → värdet servern har, för allt som inte är bekräftat
  let rummet = null, pumpar = null, timer = 0, igen = 0, felIRad = 0, drojer = false, besked = 0;

  const patchar = () => [...rader.map((rad) => rad.patch), vantar];
  const klart = () => !rader.length && tom(vantar);
  const sparaUndan = () => {
    if (meId) minns(meId, Object.assign({}, ...rader.filter((rad) => !rad.tugga).map((rad) => rad.patch), vantar), bas);
  };

  function bekrafta({ patch }) {
    const kvar = Object.assign({}, ...patchar());
    for (const vag of Object.keys(patch)) {
      if (Object.hasOwn(kvar, vag)) bas[vag] = patch[vag];
      else delete bas[vag];
    }
  }

  async function skickaForst() {
    const forst = rader[0];
    const klocka = setTimeout(() => {
      drojer = true;
      rummet.vidLage("drojer");
    }, DROJER_MS);
    forst.pa = true;
    try {
      await skriv(forst.patch);
      rader.shift();
      bekrafta(forst);
      felIRad = 0;
      sparaUndan();
      return true;
    } catch (err) {
      console.warn("Rummet i 3D kunde inte sparas", err);
      if (forst.tugga) { // görs inte om: reglerna tar ett steg i taget
        rader.shift();
        bekrafta(forst);
        await rummet.tuggaNekad();
        return true;
      }
      sparaUndan();
      return false;
    } finally {
      besked++;
      forst.pa = drojer = false;
      clearTimeout(klocka);
    }
  }

  async function pumpa() {
    rummet.vidLage("sparar");
    while (rader.length) {
      if (await skickaForst()) continue;
      pumpar = null;
      rummet.vidLage("fel");
      provaIgen();
      return;
    }
    pumpar = null; // i samma steg som kön blev tom, så att inget nytt blir liggande
    if (tom(vantar)) rummet.vidLage("sparat");
  }

  /** Bara medan samma elev är inloggad: annars nekas skrivningen, och den görs om nästa gång. */
  function provaIgen() {
    clearTimeout(igen);
    if (!rummet.aktiv() || currentStudentId() !== meId) return;
    igen = setTimeout(ko.nu, IGEN_MS[Math.min(felIRad++, IGEN_MS.length - 1)]);
  }

  const ko = {
    get paVag() { return !!pumpar; },
    get stannat() { return !pumpar && rader.length > 0; },
    /** Räknar upp varje gång servern har svarat. */
    get besked() { return besked; },
    sparaUndan,
    ovanpa: (sd) => patchar().reduce(medPatch, sd),
    har: (vag) => patchar().some((patch) => Object.hasOwn(patch, vag)),
    taOver(nytt) {
      rummet = nytt;
      if (drojer) rummet.vidLage("drojer");
    },
    /** Kommer ihåg vad som stod på servern före, så att en äldre ändring aldrig läggs över en nyare. */
    lagg(patch) {
      for (const vag of Object.keys(patch)) if (!Object.hasOwn(bas, vag)) bas[vag] = varde(rummet.sd, vag);
      Object.assign(vantar, patch);
    },
    ny(arTugga = false) {
      clearTimeout(timer);
      if (tom(vantar)) return;
      const sist = rader.at(-1);
      if (sist && !sist.tugga && !sist.pa && !arTugga) Object.assign(sist.patch, vantar);
      else rader.push({ patch: vantar, tugga: arTugga, pa: false });
      vantar = {};
    },
    async nu() {
      ko.ny();
      clearTimeout(igen);
      if (rader.length) pumpar ??= pumpa();
      await pumpar;
      return klart();
    },
    snart(ms) {
      sparaUndan();
      clearTimeout(timer);
      timer = setTimeout(ko.nu, ms);
    },
    /** Tömmer en kö som har stannat. Det som låg i den finns kvar i webbläsaren. */
    glom() {
      clearTimeout(timer);
      clearTimeout(igen);
      vantar = {};
      rader = [];
      bas = {};
      felIRad = 0;
    },
  };
  return ko;
}
