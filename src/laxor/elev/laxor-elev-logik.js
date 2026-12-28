// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5, §9): elevsidans rena
// logik – ingen DOM, ingen Firebase – så att menyn, bubblan och frågans
// gränser testas i Node (test/laxor-elev.test.js).
//
//   fragaGranser(nu)          lyssnarens synligFran-fönster (§9: 6 veckor bakåt,
//                             övre gräns en marginal före serverns nu – reglerna
//                             nekar annars hela frågan, docs/LAXOR.md)
//   nyaGranser(grans, fel, nu) fönstret för REST-frågan efter nya läxor
//   nyaAttFlasha(…)           läxor som ska ge "ny läxa"-flashen
//   delaAktuella(aktuella, nu) "Den här veckan" och "Senare"
//   bubblaAntal(laxor, klara, nu)   menybubblan: synliga, inte klara, klarTill framåt
//   menyInfo(laxor, klara, nu)      false (dold) | { antal } – NAV_VILLKOR.laxor i ui.js
//   behoverBock(laxa, nu)     läxor vars bock läses direkt (den här veckan och framåt)
//   amneFarg(amne)            kortets färg ur ämnesetiketten (Plugga-korten #702)
//   kortStatus(laxa, klar, nu) { status, text } – "Till fredag 24/1" / lugn försenad-text
// ============================================================================

import { arSynlig, forsenadText, laxStatus, tillMs, tillText, veckoStart } from "../veckans-laxor.js";

const VECKA_MS = 7 * 24 * 60 * 60 * 1000;
/** Lyssnarens fönster bakåt (§9). "Tidigare läxor" visar 4 veckor – 6 ger marginal för läxor som syntes tidigt. */
export const FRAGA_VECKOR = 6;
/** Frågans övre gräns ligger så här långt före serverns nu (serverNow) – reglerna prövar mot request.time. */
export const KLOCK_MARGINAL_MS = 60 * 1000;
/** Tak på lyssnarens träffar (kvoten, §9) – en klass har några läxor i veckan. */
export const FRAGA_MAX = 60;
/** Nya läxor (även schemalagda som blivit synliga) letas efter högst så här ofta vid sidbyte … */
export const NYA_INTERVALL_MS = 3 * 60 * 1000;
/** … och så här ofta medan fliken syns (plus när fliken blir synlig igen). */
export const NYA_TIMER_MS = 10 * 60 * 1000;

/** synligFran-fönstret för lyssnaren: { fran, till } i ms. */
export function fragaGranser(nu) {
  return { fran: nu - FRAGA_VECKOR * VECKA_MS, till: nu - KLOCK_MARGINAL_MS };
}

/**
 * REST-frågan efter nya läxor (laxor-watch.js kollaNya): synligFran efter förra
 * gränsen och fram till "nu − marginal". Nekades lyssnaren hämtas hela fönstret
 * (6 veckor). null = inget nytt fönster än (gränsen ligger redan där).
 */
export function nyaGranser(grans, lyssnarFel, nu) {
  const { fran, till } = fragaGranser(nu);
  const start = lyssnarFel ? fran : Math.max(grans, fran);
  return till > start ? { fran: start, till } : null;
}

/**
 * "Du har fått en ny läxa": synliga läxor som räknas i bubblan (inte klara,
 * slutdatum framåt), inte setts på läxsidan och inte redan flashats.
 * @returns {string[]} läxornas id
 */
export function nyaAttFlasha(laxor, klara, sedda, flashade, nu) {
  return (laxor || []).filter((l) => bubblaAntal([l], klara, nu) && !sedda.has(l.id) && !flashade.has(l.id)).map((l) => l.id);
}

/** Läxor som räknas i bubblan: synliga, inte klara, slutdatum som inte passerat. */
export function bubblaAntal(laxor, klara, nu) {
  return (laxor || []).filter((l) => {
    const till = tillMs(l?.klarTill);
    return arSynlig(l, nu) && till !== null && till >= nu && !klara.has(l.id);
  }).length;
}

/** Menylänken (§5.1): syns när klassen har minst en synlig läxa; bubblan = bubblaAntal. */
export function menyInfo(laxor, klara, nu) {
  if (!(laxor || []).some((l) => arSynlig(l, nu))) return false;
  return { antal: bubblaAntal(laxor, klara, nu) };
}

/**
 * Bocken (elevens Klar!) läses direkt för läxor som syns överst på sidan och
 * räknas i bubblan: slutdatum den här veckan eller senare. Äldre läxors bockar
 * läses först när eleven fäller ut "Tidigare läxor" (§9).
 */
export function behoverBock(laxa, nu) {
  const till = tillMs(laxa?.klarTill);
  return arSynlig(laxa, nu) && till !== null && till >= veckoStart(nu);
}

// Ämnesetiketten (fri text, "Svenska", "Matte" …) → färg, samma färger som
// Plugga-korten (plugga-framsteg.js SUBJECT_COLOR_TABLE). Okänt ämne får en
// fast färg ur listan efter namnet; inget ämne = neutral.
const FARGER = ["bla", "gron", "lila", "rosa", "orange"];
const AMNE_FARG = {
  so: "bla", "samhällskunskap": "bla", historia: "bla", geografi: "bla", religion: "bla",
  ma: "orange", matematik: "orange", matte: "orange",
  no: "gron", biologi: "gron", fysik: "gron", kemi: "gron", teknik: "gron",
  sv: "lila", svenska: "lila",
  en: "rosa", engelska: "rosa",
};

/** "bla" | "gron" | "lila" | "rosa" | "orange" | "neutral" */
export function amneFarg(amne) {
  const k = String(amne ?? "").trim().toLocaleLowerCase("sv");
  if (!k) return "neutral";
  if (AMNE_FARG[k]) return AMNE_FARG[k];
  let h = 0;
  for (const ch of k) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return FARGER[h % FARGER.length];
}

/** Kortets status och datumrad: klar / försenad ("Skulle vara klar i onsdags") / aktuell ("Till fredag 24/1"). */
export function kortStatus(laxa, klar, nu) {
  const status = laxStatus(laxa, nu, klar);
  return { status, text: status === "forsenad" ? forsenadText(laxa.klarTill, nu) : tillText(laxa.klarTill) };
}

/**
 * Läxsidans övre del (§5.2): "Den här veckan" = slutdatum till och med söndag i
 * veckan som nu ligger i (även försenade från tidigare i veckan), "Senare" =
 * nästa vecka och framåt. På lördag och söndag räknas även den kommande veckan
 * in (#945) – annars hamnar söndagskvällens läxor till fredag under "Senare".
 * `aktuella` kommer från grupperaElevLaxor (sorterade).
 */
export function delaAktuella(aktuella, nu) {
  const helg = [0, 6].includes(new Date(nu).getDay());
  const nastaVecka = veckoStart(veckoStart(nu) + (helg ? 15 : 8) * 24 * 60 * 60 * 1000);
  const veckan = [];
  const senare = [];
  for (const l of aktuella || []) (tillMs(l.klarTill) < nastaVecka ? veckan : senare).push(l);
  return { veckan, senare };
}
