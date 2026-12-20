// ============================================================================
// Läxor (#937, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §2–§3): det som alla
// bilagetyper delar – gränserna, id-formen och små texthjälpare. Ren modul
// (ingen DOM, inga beroenden), testas i test/laxor-bilagor.test.js.
// ============================================================================

export const GRANS = Object.freeze({
  bilagorMin: 1,
  bilagorMax: 6,
  titel: 80,             // läxans titel
  amne: 40,              // ämnesetiketten ("Svenska", "Engelska" …)
  beskrivning: 500,
  text: 2000,            // text-bilagans instruktion
  url: 2000,
  rubrik: 100,           // länkens rubrik
  filnamn: 200,
  filStorlek: 15 * 1024 * 1024, // storage.rules: request.resource.size < 15 MB
  sprak: 30,             // glosornas kolumnrubriker ("Svenska", "Engelska")
  ord: 100,              // ett ord/uttryck i gloslistan
  glosparMin: 2,
  glosparMax: 40,
  tabellMal: 100,        // "Klara 20 rätt i rad" – högst 100
  pluggaId: 100,         // subjectId / areaId
  mode: 40,
});

// Bilagans id blir nyckel i elevens bock (glosor.{id}, tabell.{id}) och i
// bonusarna ("glosor80:<id>") → enkla tecken.
export const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

// Filtyperna som Storage tar emot (storage.rules, §7.2).
export const FIL_MIME = Object.freeze(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export const arText = (v) => typeof v === "string" && v.trim().length > 0;
export const trimmad = (v) => (typeof v === "string" ? v.trim() : "");

/** Antal tecken som eleven ser dem (kodpunkter). */
export const tecken = (s) => Array.from(String(s ?? "")).length;

/** Valfri text: tom/saknad → "", annars trimmad och högst max tecken ("rubriken är för lång"). */
export function valfriText(v, max, falt, fel) {
  if (v === undefined || v === null || v === "") return "";
  if (typeof v !== "string") {
    fel.push(`${falt} måste vara en text`);
    return "";
  }
  const t = v.trim();
  if (tecken(t) > max) fel.push(`${falt} är för lång (högst ${max} tecken)`);
  return t;
}

/** Ett resultat i registrets form. */
export const resultat = (fel, varningar, value) => ({ ok: !fel.length, fel, varningar, value });
