// ============================================================================
// Fråga klassen E (#934, spec §5.5): projektorvyn – startläget (dolt vid
// "tyst"), bläddringen, texterna och färgerna (src/fraga/larare/fkp-logik.js),
// samt att vyn laddas lat, har EN svarslyssnare och aldrig läser namn.
// Ren Node: node --test test/fraga-projektor.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STANGD_TEXT, UPPMANING, bladdra, fragaNrText, harSvaratText, kanSvara, ordFarg, stapelFarg, startDold,
} from "../src/fraga/larare/fkp-logik.js";
import { CLASS_COLORS } from "../src/live/proj-scale.js";

const las = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("startläget (§5.5)", () => {
  it("dolt när visning är tyst, annars synligt", () => {
    assert.equal(startDold({ visning: "tyst" }), true);
    assert.equal(startDold({ visning: "live" }), false);
    assert.equal(startDold({}), false);
    assert.equal(startDold(null), false);
  });
  it("uppmaningen bara när frågestunden är öppen", () => {
    assert.equal(kanSvara({ status: "oppen" }), true);
    assert.equal(kanSvara({ status: "stangd" }), false);
    assert.equal(kanSvara({ status: "forberedd" }), false);
    assert.match(UPPMANING, /Pluggporten/);
    assert.match(STANGD_TEXT, /stängd/);
  });
});

describe("bläddra ←/→", () => {
  it("stannar vid första och sista frågan", () => {
    assert.equal(bladdra(0, 1, 3), 1);
    assert.equal(bladdra(2, 1, 3), 2);
    assert.equal(bladdra(0, -1, 3), 0);
    assert.equal(bladdra(2, -1, 3), 1);
  });
  it("en fråga, inga frågor och trasigt index", () => {
    assert.equal(bladdra(0, 1, 1), 0);
    assert.equal(bladdra(0, 1, 0), 0);
    assert.equal(bladdra(undefined, 1, 3), 1);
  });
  it("Fråga 2 av 3 – inget när det bara finns en", () => {
    assert.equal(fragaNrText(1, 3), "Fråga 2 av 3");
    assert.equal(fragaNrText(0, 1), "");
  });
});

describe("dolt resultat visar bara antalet", () => {
  it("17 har svarat / 1 har svarat / ingen", () => {
    assert.equal(harSvaratText(17), "17 har svarat");
    assert.equal(harSvaratText(1), "1 har svarat");
    assert.equal(harSvaratText(0), "Ingen har svarat än");
    assert.equal(harSvaratText(undefined), "Ingen har svarat än");
  });
});

describe("färgerna (Live-paletten, proj-scale.js)", () => {
  it("staplarna i palettens ordning, runt efter 8", () => {
    assert.equal(stapelFarg(0), CLASS_COLORS[0]);
    assert.equal(stapelFarg(3), CLASS_COLORS[3]);
    assert.equal(stapelFarg(CLASS_COLORS.length), CLASS_COLORS[0]);
  });
  it("samma önskan har alltid samma färg, ur paletten", () => {
    assert.equal(ordFarg("film"), ordFarg("film"));
    for (const n of ["film", "rymden", "titta på film", "", "åäö 🎬"]) assert.ok(CLASS_COLORS.includes(ordFarg(n)), n);
    assert.ok(new Set(["film", "rymden", "djur", "fotboll", "pyssel", "vikingar"].map(ordFarg)).size > 1);
  });
});

describe("vyn (#934)", () => {
  const vy = las("fraga/larare/fkp-projektor.js");
  const sida = las("fraga/larare/page-larare-fraga.js");
  it("routen laddar projektorn lat (bootgrafen orörd)", () => {
    assert.match(sida, /export async function pageFragaProjektor/);
    assert.match(sida, /await import\("\.\/fkp-projektor\.js"\)/);
    assert.doesNotMatch(sida, /from\s+["']\.\/fkp-projektor\.js["']/);
    assert.doesNotMatch(sida, /snartHar/);
  });
  it("hashen tas före den lata importen (ingen dubbel lyssnare vid fram och tillbaka)", () => {
    const fn = sida.slice(sida.indexOf("export async function pageFragaProjektor"));
    assert.ok(fn.indexOf("window.location.hash") < fn.indexOf("await import"));
    assert.match(vy, /host\.isConnected/);
  });
  it("EN svarslyssnare, stängd när man lämnar vyn", () => {
    assert.equal((vy.match(/lyssnaSvar\(/g) || []).length, 1);
    assert.doesNotMatch(vy, /onSnapshot|lyssnaFragestund/);
    assert.match(vy, /removeEventListener\("hashchange"/);
    assert.match(vy, /removeEventListener\("keydown"/);
  });
  it("inga namn: varken elevlistan eller klassen läses", () => {
    assert.doesNotMatch(vy, /getStudentsByIds|getClasses|studentIds|elevNamn/);
  });
  it("typernas projektorresultat (.fkp-) och ←/→", () => {
    assert.match(vy, /renderResultat\(f, s, \{ projektor: true \}\)/);
    assert.match(vy, /ArrowLeft/);
    assert.match(vy, /ArrowRight/);
  });
});
