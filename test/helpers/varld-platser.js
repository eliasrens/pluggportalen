// Platserna i husvärlden och vad eleven ska se på dem (#1025). Används med varld-rigg.js.
import assert from "node:assert/strict";

/** Adressen → det eleven ska se när allt har laddat klart. */
export const PLATS = {
  "#/elev/rum": { niva: "rum", titel: "Mitt rum 🛏️", lager: "rum-lager" },
  "#/elev/hus": { niva: "hus", titel: "Alvas hus 🏠", lager: "ute-lager" },
  "#/elev/gard": { niva: "gard", titel: "Gården 🌾", lager: "gard-lager" },
  "#/elev/laggard": { niva: "laggard", titel: "Inne i laggården 🐄", lager: "laggard-lager" },
  "#/elev/by": { niva: "by", titel: "Klass 4A 🏘️", lager: "by-lager" },
  "#/elev/skolan": { niva: "skola", titel: "Skolan 🏫", lager: "skola-lager" },
  "#/elev/kompis?id=bilal": { niva: "kompishus", titel: "Bilals hus 🏠", lager: "kompis-lager" },
  "#/elev/kompis?id=cleo": { niva: "kompishus", titel: "Cleos hus 🏠", lager: "kompis-lager" },
  "#/elev/grannby?id=4b": { niva: "grannby", titel: "Klass 4Bs by 🏘️", lager: "grannby-lager" },
  "#/elev/grannby?id=4c": { niva: "grannby", titel: "Klass 4Cs by 🏘️", lager: "grannby-lager" },
  "#/elev/grannhus?id=dani&klass=4b": { niva: "grannbyhus", titel: "Danis hus 🏠", lager: "grannbyhus-lager" },
  "#/elev/shop": { niva: null, titel: null }, // en sida utanför husvärlden
};

/** Eleven ser platsen som adressen säger, och ett 3D-rum är öppet bara i rummet. v = skapaVarld(). */
export function stammer(v, hash, var_ = "") {
  const { niva, titel, lager } = PLATS[hash];
  assert.deepEqual(v.lage(), { adress: hash, niva, titel, rum: niva === "rum" ? 1 : 0, lager: lager ? [lager] : [] }, var_);
  assert.deepEqual(v.fel, [], var_);
}
