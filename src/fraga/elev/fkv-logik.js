// ============================================================================
// Fråga klassen (#932, spec §6.2): elevsidans val utan DOM och utan Firestore
// – vilken vy som visas, startsvaret och texterna. Testat i
// test/fraga-elev.test.js; sidan själv: page-elev-fraga.js.
// ============================================================================

import { rensaSvar, tomtSvar } from "../fraga-modell.js";

export const SIDA = "#/elev/fraga";
export const sidaFor = (id) => `${SIDA}?id=${encodeURIComponent(id)}`;

export const TEXT = Object.freeze({
  ingen: "Just nu finns ingen fråga att svara på.",
  stangd: "Frågan är stängd.",
  borta: "Den här frågan finns inte längre.",
  tack: "Tack! Du kan ändra dig så länge frågan är öppen.",
  sparar: "Sparar …",
  sparat: "Sparat ✓",
  fel: "Kunde inte spara – vi försöker igen.",
  lasfel: "Dina svar kunde inte hämtas just nu. Försök igen om en stund.",
  resultatSnart: "Resultatet kommer strax …",
});

/**
 * Vilken vy? `oppna` = bevakarens öppna frågestunder (nyast först), `id` =
 * ?id= ur adressen.
 *  - id bland de öppna → svara på den
 *  - id men inte öppen → "stangd" (sidan läser frågestunden en gång: stängd
 *    med resultat, eller borta)
 *  - inget id: en öppen → svara direkt, flera → lista, ingen → "ingen"
 * @returns {{ vy: "svara" | "lista" | "stangd" | "ingen", fs?: object, id?: string }}
 */
export function valjVy(oppna, id) {
  const lista = Array.isArray(oppna) ? oppna : [];
  if (id) {
    const fs = lista.find((f) => f.id === id);
    return fs ? { vy: "svara", fs } : { vy: "stangd", id };
  }
  if (lista.length === 1) return { vy: "svara", fs: lista[0] };
  return lista.length ? { vy: "lista" } : { vy: "ingen" };
}

/** Elevens startsvar: tomt per fråga, ovanpå det sparade (rensat mot frågorna). */
export function startSvar(fs, sparat) {
  return { ...tomtSvar(fs?.fragor), ...rensaSvar(sparat?.svar, fs?.fragor) };
}

/** "Fråga 2 av 3" – tomt när frågestunden bara har en fråga. */
export const fragaAv = (i, n) => (n > 1 ? `Fråga ${i + 1} av ${n}` : "");

/** "3 frågor" / "1 fråga". */
export const antalFragorText = (n) => `${n} ${n === 1 ? "fråga" : "frågor"}`;

/** "12 svarade" / "1 svarade" (antalSvar i resultatet; aldrig namn). */
export const antalSvaradeText = (n) => `${n} ${n === 1 ? "elev" : "elever"} svarade.`;

/**
 * Det eleven ser när frågestunden är stängd: resultatet om läraren valt
 * "Visa resultatet för eleverna" och det hunnit skrivas, annars bara beskedet.
 * @returns {"resultat" | "vantar" | "bara-stangd"}
 */
export function stangdLage(fs) {
  if (fs?.visaForElever !== true) return "bara-stangd";
  return fs.resultat && typeof fs.resultat === "object" && fs.resultat.fragor ? "resultat" : "vantar";
}
