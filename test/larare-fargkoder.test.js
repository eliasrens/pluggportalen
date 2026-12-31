// ============================================================================
// Inga lösa färgkoder i lärarsidans CSS (#993, #999). Alla färger står i
// src/larare-ui/tokens.css, även de som bara hör till ett visst innehåll (provets
// färggränser, papper, elevens uppgifter, projektorn). Det finns inga undantag.
// Som lärarsidans CSS räknas filer med "larare" eller "teacher-" i namnet och de i
// HELA. I andra filer räknas bara regler för .teacher-dark och .larare-ui.
// ============================================================================

import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const TOKENS = "larare-ui/tokens.css";
/** Lärarens filer med ett annat namn. (snilleblixt-studio.css är projektorns tv-studio, inte lärarsidan.) */
const HELA = new Set([
  "prov/prov-ratta.css", "prov/prov-statistik.css", "prov/prov-utskrift.css",
  ...["datakuppen", "guldrush", "kurragomma", "meteorstorm", "snilleblixt"].map((x) => `live/formats/${x}/${x}-historik.css`),
]);
/** Delade filer där lärarens del börjar vid en rubrik. */
const FRAN = { "live/live.css": "/* --- Lärare: Live-fliken" };

const NAMN = "aqua|beige|black|blue|brown|coral|crimson|cyan|fuchsia|gold|gr[ae]y|green|indigo|ivory|khaki|lavender|lime|magenta|maroon|navy|olive|orange|orchid|pink|plum|purple|red|salmon|silver|teal|tomato|turquoise|violet|white|yellow";
const FARG = new RegExp(`#[0-9a-f]{3,8}\\b|\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\(|(?<![\\w-])(?:(?:dark|light|medium|pale|deep|hot|dim|slate|steel|sky|royal|forest|sea)*(?:${NAMN}))(?![\\w-])`, "gi");
/** Färgkoderna i deklarationerna. Kommentarer, url(), strängar och väljare räknas inte. */
function farger(css, baraLarare) {
  const ren = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, "");
  let n = 0;
  for (const [, valjare, kropp] of ren.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    if (baraLarare && !/\.teacher-dark|\.larare-ui|\.larare-lage/.test(valjare)) continue;
    for (const [, v] of kropp.matchAll(/:([^;]*)/g)) n += (v.match(FARG) || []).length;
  }
  return n;
}
const filer = (mapp) => readdirSync(mapp).flatMap((f) => { const p = join(mapp, f); return statSync(p).isDirectory() ? filer(p) : p.endsWith(".css") ? [p] : []; });
function rakna() {
  const ut = {};
  for (const p of filer(SRC)) {
    const fil = relative(SRC, p).replaceAll("\\", "/");
    if (fil === "styles.css" || fil === TOKENS) continue; // styles.css byggs av styles/
    let css = readFileSync(p, "utf8");
    const hel = /larare|teacher-/.test(fil) || HELA.has(fil) || !!FRAN[fil];
    if (FRAN[fil]) { assert.ok(css.includes(FRAN[fil]), `${fil}: rubriken är borta`); css = css.slice(css.indexOf(FRAN[fil])); }
    const n = farger(css, !hel);
    if (n) ut[fil] = n;
  }
  return ut;
}

it("räknar rätt", () => {
  assert.equal(farger("/* #fff */ .a:hover { color: #FFF; background: url(#abc) } #abc { border: 1px solid rgba(0,0,0,.1) }"), 2);
  assert.equal(farger(".a { color: white; background: linear-gradient(red, var(--red)); white-space: nowrap; color: darkgreen }"), 3);
  assert.equal(farger(".elev { color: #111111 } .teacher-dark .b { color: #222222 }", true), 1);
});

it("inga lösa färgkoder i lärarsidans CSS", () => {
  for (const [fil, n] of Object.entries(rakna())) assert.fail(`src/${fil} har ${n} färgkoder. Använd src/${TOKENS}.`);
});
