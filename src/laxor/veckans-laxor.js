// ============================================================================
// Läxor (#937, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §0.1, §5.2, §6.2–§6.3):
// "veckans läxor för en klass" och veckohjälparna. REN modul – ingen DOM,
// ingen Firebase, inga elevdata – så att Klassrumsverktyget (Etapp 2) kan
// återanvända veckansLaxor() och testerna köra i Node (test/laxor-vecka.test.js).
//
// Tider tas emot som ms, Date eller Firestore-Timestamp (tillMs) och räknas
// i webbläsarens lokala tid (Sverige). Veckan börjar på måndag (ISO 8601);
// veckonumret följer ISO, så fredag 1/1 2027 hör till vecka 53 2026.
// Slutdatum sparas som dagens slut (slutetAvDagen): "till fredag" är försenad
// först på lördagen.
// ============================================================================

const DAG_MS = 24 * 60 * 60 * 1000;
export const VECKODAGAR = Object.freeze(["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"]);
/** Hur många veckor bakåt "Tidigare läxor" visar (§5.2). */
export const TIDIGARE_VECKOR = 4;

/** ms ur ms / Date / Firestore-Timestamp ({ toMillis } eller { seconds }) – annars null. */
export function tillMs(v) {
  let ms = null;
  if (typeof v === "number") ms = v;
  else if (v instanceof Date) ms = v.getTime();
  else if (v && typeof v.toMillis === "function") ms = v.toMillis();
  else if (v && typeof v.seconds === "number") ms = v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6);
  return Number.isFinite(ms) ? ms : null;
}

const lokal = (ms) => new Date(ms);
const plusDagar = (ms, n) => {
  const d = lokal(ms);
  d.setDate(d.getDate() + n);
  return d.getTime();
};

/** Dagens början (00:00 lokal tid). */
export function dagensStart(ms) {
  const d = lokal(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Dagens slut (23:59:59.999 lokal tid) – så sparas slutdatumet. */
export function slutetAvDagen(ms) {
  const d = lokal(ms);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

/** Måndag 00:00 i veckan som ms ligger i. */
export function veckoStart(ms) {
  const d = lokal(dagensStart(ms));
  return plusDagar(d.getTime(), -((d.getDay() + 6) % 7));
}

/** ISO-veckan: { ar, vecka } – veckan hör till året där dess torsdag ligger. */
export function isoVecka(ms) {
  const tors = lokal(plusDagar(veckoStart(ms), 3));
  const ar = tors.getFullYear();
  const forstaTors = new Date(ar, 0, 4); // 4 januari ligger alltid i vecka 1
  const vecka = 1 + Math.round((veckoStart(tors.getTime()) - veckoStart(forstaTors.getTime())) / (7 * DAG_MS));
  return { ar, vecka };
}

/** Sorterbar nyckel för veckan, t.ex. "2026-W53". */
export function veckoNyckel(ms) {
  const { ar, vecka } = isoVecka(ms);
  return `${ar}-W${String(vecka).padStart(2, "0")}`;
}

/** "24/1" */
export function datumKort(ms) {
  const d = lokal(ms);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

/** Hela kalenderdagar från a till b (DST-säkert). */
function dagarMellan(a, b) {
  return Math.round((dagensStart(b) - dagensStart(a)) / DAG_MS);
}

/** "Till fredag 24/1" */
export function tillText(klarTill) {
  const ms = tillMs(klarTill);
  if (ms === null) return "";
  return `Till ${VECKODAGAR[lokal(ms).getDay()]} ${datumKort(ms)}`;
}

/**
 * Lugn text för en försenad läxa (§5.2, inget rött, ingen skam):
 * "Skulle vara klar idag" / "igår" / "i onsdags" (inom en vecka) / "14/1".
 */
export function forsenadText(klarTill, nu = Date.now()) {
  const ms = tillMs(klarTill);
  if (ms === null) return "";
  const dagar = dagarMellan(ms, nu);
  if (dagar <= 0) return "Skulle vara klar idag";
  if (dagar === 1) return "Skulle vara klar igår";
  if (dagar < 7) return `Skulle vara klar i ${VECKODAGAR[lokal(ms).getDay()]}s`;
  return `Skulle vara klar ${datumKort(ms)}`;
}

/** Syns läxan för eleverna nu? (synligFran <= nu och inte arkiverad – samma som reglerna.) */
export function arSynlig(laxa, nu = Date.now()) {
  const fran = tillMs(laxa?.synligFran);
  return !!laxa && laxa.arkiverad !== true && fran !== null && fran <= nu;
}

/** "klar" | "forsenad" | "aktuell" – klar = elevens bock (§3 elev.klar). */
export function laxStatus(laxa, nu = Date.now(), klar = false) {
  if (klar) return "klar";
  const till = tillMs(laxa?.klarTill);
  return till !== null && till < nu ? "forsenad" : "aktuell";
}

// --- Snabbval för slutdatumet (§6.3) – alla ger dagens slut ------------------

/** "Till imorgon" */
export const tillImorgon = (nu = Date.now()) => slutetAvDagen(plusDagar(nu, 1));

/** "Till fredag": nästa fredag efter idag (på en fredag = fredagen veckan efter). */
export function tillFredag(nu = Date.now()) {
  const dag = lokal(nu).getDay();
  const fram = ((5 - dag + 7) % 7) || 7;
  return slutetAvDagen(plusDagar(nu, fram));
}

/** "Om en vecka" */
export const omEnVecka = (nu = Date.now()) => slutetAvDagen(plusDagar(nu, 7));

// --- Gruppering ------------------------------------------------------------------

const efterKlarTill = (a, b) => (tillMs(a.klarTill) ?? 0) - (tillMs(b.klarTill) ?? 0);

/**
 * Läxorna vecka för vecka efter slutdatumet (lärarens lista, §6.2):
 * [{ nyckel, ar, vecka, start, rubrik: "Vecka 3", laxor }] äldst först,
 * läxorna i varje vecka sorterade på klarTill.
 */
export function perVecka(laxor) {
  const veckor = new Map();
  for (const l of laxor || []) {
    const ms = tillMs(l?.klarTill);
    if (ms === null) continue;
    const nyckel = veckoNyckel(ms);
    if (!veckor.has(nyckel)) {
      const { ar, vecka } = isoVecka(ms);
      veckor.set(nyckel, { nyckel, ar, vecka, start: veckoStart(ms), rubrik: `Vecka ${vecka}`, laxor: [] });
    }
    veckor.get(nyckel).laxor.push(l);
  }
  const ut = [...veckor.values()].sort((a, b) => a.start - b.start);
  for (const v of ut) v.laxor.sort(efterKlarTill);
  return ut;
}

/**
 * Elevens läxsida (§5.2): synliga läxor (inte arkiverade, synligFran <= nu).
 *   aktuella  – slutdatum den här veckan eller senare, sorterade på klarTill
 *               (försenade från tidigare i veckan ligger kvar här)
 *   tidigare  – de TIDIGARE_VECKOR senaste veckorna före denna, nyast först
 *               (perVecka-formen)
 */
export function grupperaElevLaxor(laxor, nu = Date.now()) {
  const start = veckoStart(nu);
  const grans = plusDagar(start, -7 * TIDIGARE_VECKOR);
  const synliga = (laxor || []).filter((l) => arSynlig(l, nu) && tillMs(l.klarTill) !== null);
  const aktuella = synliga.filter((l) => tillMs(l.klarTill) >= start).sort(efterKlarTill);
  const tidigare = perVecka(synliga.filter((l) => {
    const ms = tillMs(l.klarTill);
    return ms < start && ms >= grans;
  })).reverse();
  return { aktuella, tidigare };
}

/**
 * VECKANS LÄXOR FÖR EN KLASS (§0.1) – det enda Klassrumsverktyget ska behöva:
 * synliga läxor med slutdatum i veckan som nu ligger i, sorterade på klarTill.
 * Bara titel, ämne, slutdatum och bilagornas typer – INGA elevdata, inga bockar
 * och inget bilageinnehåll (inga filadresser eller glosor).
 * @returns {{ id, titel, amne, klarTill: number, tillText: string, bilagetyper: string[] }[]}
 */
export function veckansLaxor(laxor, nu = Date.now()) {
  const start = veckoStart(nu);
  const slut = plusDagar(start, 7);
  return (laxor || [])
    .filter((l) => {
      const ms = tillMs(l?.klarTill);
      return arSynlig(l, nu) && ms !== null && ms >= start && ms < slut;
    })
    .sort(efterKlarTill)
    .map((l) => ({
      id: l.id ?? null,
      titel: String(l.titel ?? ""),
      amne: l.amne ?? null,
      klarTill: tillMs(l.klarTill),
      tillText: tillText(l.klarTill),
      bilagetyper: Array.isArray(l.bilagor) ? l.bilagor.map((b) => String(b?.typ ?? "")) : [],
    }));
}
