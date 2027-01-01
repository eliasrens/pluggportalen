// ============================================================================
// Rumstid (#1022): hur mycket tid eleven har. Ren logik, alla tider i sekunder. Talen ligger i rum-tal.js.
//
//   rumstidPa(klasser)            gäller läget? Bara om alla elevens klasser har rumstid: true
//   myntSomGerTid(kvitto)         dagens mynt ur myntDag/{dag}, null = inget kvitto än
//   dagens(falt, dag)             studentData.rumstid → { anvant, snabb }, noll om fältet är från en annan dag
//   tillgang({ mynt, snabb })     tiden eleven har fått i dag, med taket
//   paSvar({ mynt, snabb })       så mycket ger nästa rätta svar. 0 = det går inte att få mer
//   klocktext(sek)                "4:05"
// ============================================================================

import { RUMSTID } from "./rum-tal.js";

/** Källorna i kvittot som är plugg. Gårdsdjurens gåva (gard) ger ingen tid. */
export const TID_KALLOR = ["ovning", "lasresa", "amnes", "ekv", "laxa"];
export const START = RUMSTID.startMin * 60, MAX = RUMSTID.maxMin * 60, SNABB_MAX = RUMSTID.snabbMaxMin * 60;

export const tal = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

export const rumstidPa = (klasser) => klasser.length > 0 && klasser.every((k) => k?.rumstid === true);

export const myntSomGerTid = (kvitto) => TID_KALLOR.reduce((summa, kalla) => summa + tal(kvitto?.[kalla]), 0);

export function dagens(falt, dag) {
  return falt?.dag === dag ? { anvant: tal(falt.anvant), snabb: tal(falt.snabb) } : { anvant: 0, snabb: 0 };
}

export const tillgang = ({ mynt, snabb }) => Math.min(MAX, START + tal(mynt) * RUMSTID.sekPerMynt + Math.min(tal(snabb), SNABB_MAX));

export const paSvar = (t) => Math.max(0, Math.min(RUMSTID.snabbSekPerSvar, SNABB_MAX - tal(t.snabb), MAX - tillgang(t)));

export function klocktext(sek) {
  const s = Math.max(0, Math.ceil(sek - 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
