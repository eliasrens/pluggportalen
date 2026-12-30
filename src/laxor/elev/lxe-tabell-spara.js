// ============================================================================
// Läxor (#942, utbruten ur lxe-tabell.js i #969): sparningen av gångertabellens
// resultat, gemensam för "Skriv svaren" (lxe-tabell.js) och "Hoppa på isflak"
// (lxe-tabell-spel.js).
//
//   tabellSparning({ laxa, meId, bilagaId, hur, mal?, sparat? }) → { r, snart(), nu(), stang() }
//     hur    "skriv" | "spel" – var sin räknare (lxe-tabell-logik.js)
//     r      räknaren: registrera(r, ratt) efter varje svar, sedan snart()
//     nu()   spara direkt → Promise
//     stang() spara och sluta lyssna (vyn stängs)
//
// Bocken laxor/{id}/elev/{uid}.tabell[bilagaId] = { basta, ratt, forsok, senast }.
// En skrivning högst var SPARA_MS under övningen (ratt/forsok som increment –
// aldrig en läsning först), direkt när eleven slutar, när fliken döljs, när vyn
// stängs och före en utloggning. Spelet skickar aldrig basta (attSpara): annars
// skulle lärarens mål se klart ut.
//
// Räknarna lever kvar mellan visningarna, med elevens uid i nyckeln (delad dator).
// Det som inte gick att spara (fel, eller en annan elev hann logga in) ligger
// kvar där och följer med nästa gång samma elev öppnar samma läxa.
// ============================================================================

import { increment, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { skrivBock } from "./lxe-bock.js";
import { innanUtloggning } from "./lxe-lamna.js";
import { angraSpara, ateruppta, attSpara, nyRaknare, nySpelraknare } from "./lxe-tabell-logik.js";

const SPARA_MS = 5000;

const raknare = new Map(); // `${meId}/${laxaId}/${bilagaId}/${hur}` → räknaren
const koer = new Map();    // `${meId}/${laxaId}` → bockens senaste skrivning (en i taget)

/** Ökningarna i bocken (merge, klar rörs inte – se lxe-bock.js). */
function skriv(laxa, meId, bilagaId, { basta, ratt, forsok }) {
  return skrivBock(laxa, meId, {
    tabell: { [bilagaId]: {
      ...(basta === undefined ? {} : { basta }),
      ratt: increment(ratt), forsok: increment(forsok), senast: serverTimestamp(),
    } },
  });
}

export function tabellSparning({ laxa, meId, bilagaId, hur, mal, sparat = null }) {
  const nyckel = `${meId}/${laxa.id}/${bilagaId}/${hur}`;
  if (!raknare.has(nyckel)) raknare.set(nyckel, hur === "spel" ? nySpelraknare() : nyRaknare(mal, sparat));
  const r = raknare.get(nyckel);
  ateruppta(r, hur === "spel" ? r.mal : mal, sparat);
  let timer = 0;

  function nu() {
    clearTimeout(timer);
    timer = 0;
    const kon = `${meId}/${laxa.id}`;
    const ut = attSpara(r);
    if (!ut) return koer.get(kon) || Promise.resolve();
    const klar = (koer.get(kon) || Promise.resolve()).then(() => skriv(laxa, meId, bilagaId, ut)).catch((err) => {
      console.warn("Läxor: tabellresultatet kunde inte sparas", err);
      angraSpara(r, ut);
    });
    koer.set(kon, klar);
    return klar;
  }
  const vidDold = () => {
    if (document.visibilityState === "hidden") nu();
  };
  document.addEventListener("visibilitychange", vidDold);
  const slutaVanta = innanUtloggning(nu);
  nu(); // det som blev kvar sedan sist

  return {
    r,
    snart() {
      if (!timer) timer = setTimeout(nu, SPARA_MS);
    },
    nu,
    stang() {
      document.removeEventListener("visibilitychange", vidDold);
      slutaVanta();
      return nu();
    },
  };
}
