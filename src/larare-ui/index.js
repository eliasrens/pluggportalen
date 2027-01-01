// ============================================================================
// Pluggporten – lärarsidans gemensamma byggstenar (src/larare-ui/, #993)
// ----------------------------------------------------------------------------
// Epic #985: alla lärarsidor byggs av delarna här, enligt M2 i färgen Hav.
//   const ui = await import("./larare-ui/index.js");   // alltid lat (#271)
//   await ui.laddaLarareUi();
// Sidan ligger i ett element med klassen .larare-ui (data-tema="ljus" för ljust).
// En elevvy eller en gammal sida inuti läggs i .lu-orord, så att den ser ut som
// förut; provets elevvy (.provv-rot) får det av sig själv. Alla delar visas i
// preview/larare-ui.html. Färger, storlekar och avstånd: tokens.css.
// ============================================================================

export { h, ikon, laddaLarareUi } from "./grund.js";
export { bytTema, lasTema } from "./tema.js";
export { knapp, knapprad, reglage, reglagerad, sparat } from "./knappar.js";
export { osparat } from "./spara.js";
export { bekrafta } from "./bekrafta.js";
export { meny } from "./meny.js";
export { hjalp } from "./hjalp.js";
export { fallbar } from "./fallbar.js";
export { flikar } from "./flikar.js";
export { avsnitt, fakta, rad, rader, sidhuvud, tomtLage } from "./sida.js";
export { tabell } from "./tabell.js";
export { detaljyta } from "./detaljyta.js";
