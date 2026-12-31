// ============================================================================
// Inga lösa färgkoder i lärarsidans CSS (#993, epic #985). Färger kommer från
// src/larare-ui/tokens.css. Filerna som fanns före står i UNDANTAG med sitt antal,
// och listan får bara krympa: fler färger i en fil, en ny fil eller ett för högt
// tal gör testet rött. Sub-issue H tömmer listan.
//   Rött för att en fil har färre än förut? Bra – sänk talet, eller ta bort raden vid 0.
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
/** Lärarens filer med ett annat namn. */
const HELA = new Set([
  "styles/24-innehallsstudion.css", "styles/61-laxor-oversikt.css",
  "prov/prov-ratta.css", "prov/prov-statistik.css", "prov/prov-tillfalle.css", "prov/prov-utskrift.css",
  "live/formats/snilleblixt/snilleblixt-studio.css",
  ...["datakuppen", "guldrush", "kurragomma", "meteorstorm", "snilleblixt"].map((x) => `live/formats/${x}/${x}-historik.css`),
]);
/** Delade filer där lärarens del börjar vid en rubrik. */
const FRAN = { "live/live.css": "/* --- Lärare: Live-fliken" };

/** Läget 2026-12-31, när listan skrevs. Höj aldrig de här talen. */
const START = { filer: 42, farger: 983 };
const UNDANTAG = {
  "brakresan/larare/larare.css": 79,
  "ekvationsresan/larare.css": 41,
  "hitta-ratt/larare/hitta-ratt-larare.css": 13,
  "klasscenter/kc-larare-pokal.css": 13,
  "live/formats/datakuppen/datakuppen-historik.css": 5,
  "live/formats/guldrush/guldrush-historik.css": 13,
  "live/formats/kurragomma/kurragomma-historik.css": 15,
  "live/formats/meteorstorm/meteorstorm-historik.css": 13,
  "live/formats/snilleblixt/snilleblixt-historik.css": 13,
  "live/formats/snilleblixt/snilleblixt-studio.css": 75,
  "live/live.css": 41,
  "prov/larare/prov-larare.css": 7,
  "prov/prov-elev.css": 4,
  "prov/prov-ratta.css": 51,
  "prov/prov-statistik.css": 59,
  "prov/prov-tillfalle.css": 30,
  "prov/prov-utskrift.css": 38,
  "schack/larare/schack-larare.css": 25,
  "styles/04-larare-bas.css": 16,
  "styles/05-larare-mork.css": 49,
  "styles/06-larare-mork-vyer.css": 83,
  "styles/07-larare-listor.css": 26,
  "styles/13-larare-klassoversikt.css": 30,
  "styles/15-larare-klasshantering.css": 6,
  "styles/17-larare-klasser-konton.css": 10,
  "styles/22-larare-inloggning.css": 24,
  "styles/24-innehallsstudion.css": 25,
  "styles/26-larare-revamp.css": 9,
  "styles/27-larare-wizard.css": 27,
  "styles/28-larare-tidsjakt.css": 4,
  "styles/29-larare-amneslasning.css": 22,
  "styles/30-larare-roller.css": 6,
  "styles/42-larare-meny.css": 3,
  "styles/43-larare-mina-klasser.css": 6,
  "styles/45-larare-elever-admin.css": 7,
  "styles/46-larare-hem.css": 14,
  "styles/48-matchdagen.css": 3,
  "styles/56-larare-fraga.css": 46,
  "styles/59-laxor-larare.css": 4,
  "tavling/mm-larare.css": 20,
  "teacher-accounts.css": 6,
  "teacher-season.css": 2,
};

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

it("inga lösa färgkoder i lärarsidans CSS utöver undantagen, och undantagen krymper bara", () => {
  const nu = rakna();
  for (const [fil, n] of Object.entries(nu)) assert.ok(n <= (UNDANTAG[fil] ?? 0), `src/${fil} har ${n} färgkoder, tillåtet ${UNDANTAG[fil] ?? 0}. Använd src/${TOKENS}.`);
  const tal = Object.values(UNDANTAG);
  assert.ok(tal.length <= START.filer && tal.reduce((s, n) => s + n, 0) <= START.farger, "undantagslistan har vuxit");
  for (const [fil, n] of Object.entries(UNDANTAG)) assert.equal(nu[fil] ?? 0, n, `src/${fil} har färre färgkoder än i listan. Sänk talet till ${nu[fil] ?? 0}${nu[fil] ? "" : " (ta bort raden)"}.`);
});
