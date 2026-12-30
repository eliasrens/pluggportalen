// ============================================================================
// Pluggporten – vart eleven var på väg när inloggningen kom emellan (#982)
// ----------------------------------------------------------------------------
// En utloggad elev som öppnar en läxlänk får porten. Länken minns vi här, så att
// inloggningen kan skicka eleven vidare till läxan. sessionStorage: gäller bara
// den här fliken och överlever att porten laddas om.
//   • bara elevsidor i appen (#/elev/…) sparas och lämnas ut – aldrig en adress
//     till en annan webbplats
//   • används EN gång (taMal tömmer alltid), glöms vid utloggning och efter
//     GILTIG_MS (nästa elev vid samma dator)
//   • vet vi vems sidan var (sessionen gick ut) får bara den eleven målet
// Ligger i bootgrafen (pages-elev.js, data.js) – importerar inget.
// ============================================================================

const NYCKEL = "pluggportalen.efterInloggning";
const GILTIG_MS = 30 * 60_000;
const arElevsida = (hash) => typeof hash === "string" && /^#\/elev\/[^\s\\]+$/.test(hash);

/** Minns `hash` till efter inloggningen. `agare` = elevens id om det är känt, annars null. */
export function minnsMal(hash, agare = null) {
  if (!arElevsida(hash)) return glomMal();
  try { sessionStorage.setItem(NYCKEL, JSON.stringify({ hash, agare, tid: Date.now() })); } catch {}
}

export function glomMal() {
  try { sessionStorage.removeItem(NYCKEL); } catch {}
}

/** Målet för eleven som just loggade in, eller null. Glöms i samma stund. */
export function taMal(elevId) {
  try {
    const { hash, agare, tid } = JSON.parse(sessionStorage.getItem(NYCKEL)) || {};
    const alder = Date.now() - tid;
    if (!arElevsida(hash) || !(alder >= 0 && alder < GILTIG_MS)) return null;
    return agare && agare !== elevId ? null : hash;
  } catch {
    return null;
  } finally {
    glomMal();
  }
}

/**
 * Direkt efter en lyckad inloggning: målet eller null (= huset som vanligt). En ny
 * elev väljer figur först – då sparas målet på eleven tills figuren är vald.
 */
export function malEfterInloggning(elevId, harAvatar) {
  const mal = taMal(elevId);
  if (mal && !harAvatar) minnsMal(mal, elevId);
  return mal;
}
