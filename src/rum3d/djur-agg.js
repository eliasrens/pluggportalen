// ============================================================================
// Rummet i 3D (#1018): vilka av djuren som är ägg, och hur de ser ut. Formerna finns i recept/agg.js.
//
//   kannDjur(djur)        raderna ur djurMed. Kallas innan rummet ritas
//   djurRecept(nyckel)    receptet för `djur:<id>` i scenen, till receptFor. Bara ägg har en form, djuren är platta bilder
//
// Ett ägg står på golvet och tar lika stor plats som ett djur, så att inget flyttas när det kläcks.
// ============================================================================

import { getSpecies } from "../art-pets-creatures.js";
import { AGG } from "./recept/agg.js";

const DJUR = { yta: [1, 1], hojd: 0.75, sort: "golv" };
const VANLIGT = "mystery-egg";
const FORMER = Object.fromEntries(Object.entries(AGG).map(([id, { hojd, delar }]) => [id, { ...DJUR, hojd, delar }]));
let aggen = new Map(); // djurets nyckel → äggets sort

export const aggHojd = (art) => (FORMER[getSpecies(art)?.egg] ?? FORMER[VANLIGT]).hojd;
export function kannDjur(djur) {
  aggen = new Map(djur.filter((d) => d.sort === "agg").map((d) => [d.nyckel, getSpecies(d.art)?.egg]));
}
export const djurRecept = (nyckel) => (aggen.has(nyckel) ? FORMER[aggen.get(nyckel)] ?? FORMER[VANLIGT] : DJUR);
