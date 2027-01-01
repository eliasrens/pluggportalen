// ============================================================================
// Lärarsidans tokens (#993, epic #985): färgerna är Hav ur skissen, kontrasten
// klarar WCAG AA i båda lägena, skalorna håller sina gränser, stilen stannar på
// lärarsidan och byggstenarna laddas lat. Lösa färgkoder: larare-fargkoder.test.js.
// Ren Node: node --test test/larare-ui-tokens.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAPP = join(ROT, "src/larare-ui");
const las = (p) => readFileSync(join(ROT, p), "utf8");
const utanKommentar = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const TOKENS = utanKommentar(las("src/larare-ui/tokens.css"));
const DELAR = ["grund.css", "delar.css"].map((f) => [f, utanKommentar(las(`src/larare-ui/${f}`))]);

const variabler = (block) => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const block = (css, valjare) => { const i = css.indexOf(`${valjare} {`); assert.ok(i >= 0, valjare); return css.slice(i, css.indexOf("}", i)); };
const MORK = variabler(block(TOKENS, ".larare-ui"));
const LJUS = { ...MORK, ...variabler(block(TOKENS, '.larare-ui[data-tema="ljus"]')) };

// --- Färgräkning: hex, var() och color-mix(in srgb, …) ------------------------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function farg(v, T) {
  v = v.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return rgb(v);
  const namn = /^var\((--[\w-]+)\)$/.exec(v);
  if (namn) return farg(T[namn[1]], T);
  const mix = /^color-mix\(in srgb, (.+?\)|#\w+)(?: (\d+)%)?, (.+?\)|#\w+)(?: (\d+)%)?\)$/.exec(v);
  assert.ok(mix, `kan inte räkna ut ${v}`);
  const a = mix[2] ? mix[2] / 100 : 1 - (mix[4] ?? 50) / 100;
  const [x, y] = [farg(mix[1], T), farg(mix[3], T)];
  return x.map((c, i) => c * a + y[i] * (1 - a));
}
const lum = (c) => c.map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
function kontrast(a, b, T) {
  const [x, y] = [lum(farg(`var(--lu-${a})`, T)), lum(farg(`var(--lu-${b})`, T))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe("färgerna", () => {
  const PAR = { bg: "bakgrund", yta: "yta", linje: "linje", text: "text", dampad: "text-svag", accent: "markering", fyll: "knapp", "pa-fyll": "knapp-text", mjuk: "hovring", varning: "uppmarksamhet", fara: "ta-bort" };
  const FARGER = utanKommentar(las("preview/larare-forslag-m/farger.css"));
  for (const [tema, T] of [["mork", MORK], ["ljus", LJUS]]) {
    it(`${tema}: samma värden som Hav i skissen`, () => {
      const hav = { ...variabler(block(FARGER, `[data-tema="${tema}"]`)), ...Object.fromEntries([...FARGER.matchAll(new RegExp(`\\[data-tema="${tema}"\\]\\[data-farg="hav"\\]\\s*\\{([^}]*)`, "g"))].flatMap((m) => Object.entries(variabler(m[1])))) };
      for (const [skiss, token] of Object.entries(PAR)) assert.equal(T[`--lu-${token}`]?.toLowerCase(), hav[`--${skiss}`]?.toLowerCase(), token);
    });
    it(`${tema}: text klarar 4,5:1, även under pekaren`, () => {
      const text = [["text", ["bakgrund", "yta", "hovring"]], ["text-svag", ["bakgrund", "yta"]], ["markering", ["bakgrund", "yta"]],
        ["uppmarksamhet", ["bakgrund", "yta"]], ["ta-bort", ["bakgrund", "yta", "hovring"]], ["knapp-text", ["knapp", "knapp-hovring"]]];
      for (const [t, ytor] of text) for (const y of ytor) assert.ok(kontrast(t, y, T) >= 4.5, `${t} på ${y}: ${kontrast(t, y, T).toFixed(2)}`);
    });
    it(`${tema}: reglage, fält, ikoner och fokusringen klarar 3:1`, () => {
      const delar = [["kant", ["bakgrund", "yta"]], ["knapp", ["bakgrund"]], ["markering", ["bakgrund", "yta", "hovring"]], ["bakgrund", ["kant", "knapp"]]];
      for (const [d, ytor] of delar) for (const y of ytor) assert.ok(kontrast(d, y, T) >= 3, `${d} på ${y}: ${kontrast(d, y, T).toFixed(2)}`);
    });
  }
  it("inget grönt", () => {
    for (const T of [MORK, LJUS]) for (const [k, v] of Object.entries(T)) if (v.startsWith("#")) { const [r, g, b] = rgb(v); assert.ok(!(g > r && g > b), `${k} ${v}`); }
  });
});

describe("skalorna", () => {
  const med = (start) => Object.keys(MORK).filter((k) => k.startsWith(start));
  it("6 textstorlekar, 3 hörn och avstånden 4–48", () => {
    assert.equal(med("--lu-text-").filter((k) => /\d$/.test(k)).length, 6);
    assert.equal(med("--lu-horn-").length, 3);
    assert.deepEqual(med("--lu-avst-").map((k) => MORK[k]), ["4px", "8px", "12px", "16px", "24px", "32px", "48px"]);
    assert.match(MORK["--lu-typsnitt"], /^system-ui/);
  });
  for (const [fil, css] of DELAR) it(`${fil} använder bara skalorna`, () => {
    // Det enda undantaget: .lu-orord ger tillbaka body:s egen text åt elevvyer och gamla sidor.
    const regler = css.replace(/\.larare-ui \.lu-orord \{[^}]*\}/, "");
    for (const [, egenskap, v] of regler.matchAll(/[{;\s](font|font-size|border-radius|padding(?:-\w+)*|margin(?:-\w+)*|(?:column-|row-)?gap):\s*([^;}]+)/g)) {
      const rest = v.replace(/var\(--lu-(text|horn|avst)-\d+\)|var\(--lu-typsnitt\)/g, "");
      if (egenskap === "font") assert.match(v, /^\d{3} var\(--lu-text-\d\)\/1\.45 var\(--lu-typsnitt\)$/, v);
      else if (egenskap === "font-size" || egenskap === "border-radius") assert.match(rest, /^0?$/, `${egenskap}: ${v}`);
      else assert.ok(!/\d(px|rem|em|vw)/.test(rest) || v === "3px", `${egenskap}: ${v}`); // 3px = luften runt reglagets knopp
    }
    assert.doesNotMatch(regler, /var\(--(?!lu-|z-)/, "bara lärarsidans egna variabler");
  });
  it("siffror i tabeller har samma bredd", () => assert.match(DELAR[1][1], /\.lu-tabell \{[^}]*tabular-nums/));
});

describe("stilen stannar på lärarsidan", () => {
  it("varje väljare börjar med .larare-ui och slutar i en .lu-klass", () => {
    for (const [fil, css] of [["tokens.css", TOKENS], ...DELAR]) {
      const platt = css.replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, "$1");
      for (const [, valjare] of platt.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
        // dela på komman utanför parenteser
        for (const v of valjare.trim().split(/,(?![^(]*\))/).map((x) => x.trim())) {
          if (fil === "tokens.css" && v === ".teacher-dark.larare-projektor") continue; // projektorn och Förhandsvisa som elev
          assert.match(v, /^\.larare-ui\b/, `${fil}: ${v}`);
          if (fil !== "tokens.css" && v !== ".larare-ui" && v !== ".larare-ui .provv-rot") assert.match(v, /lu-/, `${fil}: ${v}`);
          assert.doesNotMatch(v, /(^|[\s>+~(])(h[1-6]|p|a|button|label|table|t[dhr]|ul|li|dl)\b/, `${fil}: ${v}`);
        }
      }
    }
  });
  it("den gamla mörka stilen runt om (.teacher-dark h2, th, input:focus …) slår inte igenom", () => {
    const css = DELAR.map((d) => d[1]).join("\n");
    const regler = (klass) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, v]) => v.split(",").some((x) => x.trim() === `.larare-ui .${klass}`)).map((m) => m[2]).join(";");
    const js = readdirSync(MAPP).filter((f) => f.endsWith(".js")).map((f) => las(`src/larare-ui/${f}`)).join("\n");
    const rubriker = [...js.matchAll(/\bh\((?:"h[1-6]"|`h\$\{\w+\}`), \{ class: "([\w-]+)/g)].map((m) => m[1]);
    assert.deepEqual([...new Set(rubriker)].sort(), ["lu-avsnitt", "lu-detaljrubrik", "lu-fallrubrik", "lu-sidrubrik", "lu-tomtrubrik"]);
    for (const klass of [...rubriker, "lu-underrubrik", "lu-tabell", "lu-cell", "lu-falt"]) assert.match(regler(klass), /(^|[;\s])color: var\(--lu-/, klass);
    assert.match(css, /:is\(\.lu-inmatning, \.lu-kryss\):focus \{[^}]*border-color: var\(--lu-kant\); box-shadow: none;/);
    assert.match(regler("lu-cell"), /border-color: var\(--lu-linje\) !important/);
  });
  it("det som ärvs får body:s värden tillbaka i .lu-orord och i provets elevvy", () => {
    const body = block(utanKommentar(las("src/styles/01-grund.css")), "\n\nbody");
    for (const d of ["font-weight: 500", "font-size: 18px", "line-height: 1.5", "color: var(--text)", "font-family: var(--font)"]) assert.ok(body.includes(d), d);
    assert.match(DELAR[0][1], /\.lu-orord \{ color-scheme: normal; color: var\(--text\); font: 500 18px\/1\.5 var\(--font\); \}/);
    assert.match(DELAR[0][1], /\.provv-rot \{ color-scheme: normal; font-weight: 500; \}/);
  });
});

describe("filerna", () => {
  const filer = (mapp) => readdirSync(mapp).flatMap((f) => { const p = join(mapp, f); return statSync(p).isDirectory() ? filer(p) : [p]; });
  const statiska = (fil) => [...readFileSync(fil, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
    .matchAll(/\b(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?["'](\.[^"']+)["']/g)].map((m) => resolve(dirname(fil), m[1]));
  it("ligger utanför bootgrafen, och ingen annan fil importerar dem statiskt (#271)", () => {
    const sedda = new Set([join(ROT, "src/app.js")]);
    for (const fil of sedda) for (const f of statiska(fil)) sedda.add(f);
    assert.ok(sedda.size > 50, "grafen hittades");
    assert.deepEqual([...sedda].filter((f) => f.startsWith(MAPP)), []);
    assert.doesNotMatch(las("index.html") + las("src/styles.css"), /larare-ui/);
  });
  it("är under 400 rader, utan confirm() och utan egna färger i koden", () => {
    for (const fil of filer(MAPP)) {
      const kod = readFileSync(fil, "utf8");
      assert.ok(kod.split("\n").length < 400, fil);
      if (fil.endsWith(".js")) assert.doesNotMatch(kod.replace(/^\s*(\/\/|\*|\/\*).*$/gm, ""), /\bconfirm\(|\.style\b|#[0-9a-f]{6}\b/i, fil);
    }
  });
});
