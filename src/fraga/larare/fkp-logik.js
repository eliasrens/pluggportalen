// ============================================================================
// Fråga klassen (#934, spec §5.5): projektorvyns logik utan DOM och utan
// Firestore – startläget (dolt när visning == "tyst"), bläddringen mellan
// frågorna, texterna och färgerna (Live-projektorns palett, proj-scale.js).
// Testat i test/fraga-projektor.test.js.
// ============================================================================

import { classColor } from "../../live/proj-scale.js";
import { STATUS, VISNING } from "../fraga-modell.js";

/** Överst på projektorn (§5.5) – "Fråga klassen" i fetstil i vyn. */
export const UPPMANING = "Gå in på Pluggporten och tryck på";
export const STANGD_TEXT = "Frågestunden är stängd.";

/** Dold från början när läraren valt "Tyst – bara jag ser svaren" (§5.5). */
export const startDold = (fs) => fs?.visning === VISNING.TYST;

/** Uppmaningen gäller bara när eleverna kan svara; annars "stängd" (förberedd kan inte öppnas här). */
export const kanSvara = (fs) => fs?.status === STATUS.OPPEN;

/**
 * Nästa/förra frågan: stannar vid första och sista (ingen runt-hopp – läraren
 * ska inte av misstag hamna på fråga 1 igen). n = antal frågor.
 */
export function bladdra(i, steg, n) {
  if (!(n > 0)) return 0;
  return Math.min(n - 1, Math.max(0, (Number.isInteger(i) ? i : 0) + steg));
}

/** "Fråga 2 av 3" ("" när det bara finns en). */
export const fragaNrText = (i, n) => (n > 1 ? `Fråga ${i + 1} av ${n}` : "");

/** "17 har svarat" – det enda som syns när resultatet är dolt. */
export function harSvaratText(n) {
  if (!(n > 0)) return "Ingen har svarat än";
  return `${n} har svarat`;
}

/** En färg per önskan, alltid samma för samma önskan (nyckeln från ordmoln.js). */
export function ordFarg(nyckel) {
  // FNV-1a + en sista blandning – de låga bitarna (färgvalet) sprids jämnt.
  let x = 2166136261;
  for (const c of String(nyckel ?? "")) x = Math.imul(x ^ c.codePointAt(0), 16777619);
  return classColor((x ^ (x >>> 15)) >>> 0);
}

/** Staplarnas färg i ordning: alternativ/steg nr i (samma palett som Live). */
export const stapelFarg = (i) => classColor(i);
