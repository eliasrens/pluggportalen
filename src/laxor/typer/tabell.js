// ============================================================================
// Läxor (#937, spec §2, §4.3) – bilagetypen "tabell": gångertabeller att
// träna. Läraren kryssar i tabellerna 0–10 (en eller flera), ev. "även
// division", och målet "Klara 20 rätt i rad". Lärarens kryssrutor:
// larare/laxl-tabell.js, elevens övning (generatorns opts.tabeller +
// snabbsvaret): elev/lxe-tabell.js (E2, #942). tabellNamn delas av båda.
//   { tabeller: [int 0–10] 1–11 st, division: bool, mal: int }
// ============================================================================

import { GRANS, resultat } from "./delat.js";

export const STANDARD_MAL = 20;

/** Lärarens snabbval (§4.3). */
export const TABELL_SNABBVAL = Object.freeze([
  { namn: "2:an", tabeller: [2] },
  { namn: "2, 5, 10", tabeller: [2, 5, 10] },
  { namn: "3, 4, 6", tabeller: [3, 4, 6] },
  { namn: "Alla", tabeller: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
]);

/** "2:ans tabell", "2:ans, 5:ans och 10:ans tabeller", "alla tabellerna". */
export function tabellNamn(tabeller) {
  const t = [...new Set(Array.isArray(tabeller) ? tabeller : [])].sort((x, y) => x - y);
  if (t.length === 11) return "alla tabellerna";
  if (!t.length) return "tabellerna";
  const namn = t.map((x) => `${x}:ans`);
  const lista = namn.length === 1 ? namn[0] : `${namn.slice(0, -1).join(", ")} och ${namn.at(-1)}`;
  return `${lista} ${t.length === 1 ? "tabell" : "tabeller"}`;
}

export default {
  id: "tabell",
  namn: "Gångertabell",
  ikon: "✖️",
  beskrivning: "Gångertabeller att träna, t.ex. bara 2:ans tabell eller 2:an, 5:an och 10:an.",

  validera(b) {
    const fel = [];
    let tabeller = [];
    if (!Array.isArray(b.tabeller) || !b.tabeller.length) fel.push("kryssa i minst en tabell");
    else if (b.tabeller.some((t) => !Number.isInteger(t) || t < 0 || t > 10)) fel.push("tabellerna måste vara heltal 0–10");
    else tabeller = [...new Set(b.tabeller)].sort((x, y) => x - y);
    if (b.division !== undefined && b.division !== null && typeof b.division !== "boolean") fel.push('"division" måste vara true eller false');
    let mal = STANDARD_MAL;
    if (b.mal !== undefined && b.mal !== null && b.mal !== "") {
      if (!Number.isInteger(b.mal) || b.mal < 1 || b.mal > GRANS.tabellMal) fel.push(`målet måste vara 1–${GRANS.tabellMal} rätt i rad`);
      else mal = b.mal;
    }
    return resultat(fel, [], { tabeller, division: b.division === true, mal });
  },
};
