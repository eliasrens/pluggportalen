// ============================================================================
// Fråga klassen (#930, spec docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md §2, §7):
// ordmolnet – normaliseringen, sammanslagningen, storlekar och sortering, tom
// lista och 200 svar. Hela önskningar, aldrig enstaka ord.
// Ren Node: node --test test/fraga-ordmoln.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ORD, NIVAER, byggOrdmoln, grupperaOnskningar, molnOrdning, normOnskan,
} from "../src/fraga/ordmoln.js";

describe("normOnskan", () => {
  it("trimmar, gemener, ett mellanslag, inga skiljetecken i slutet", () => {
    for (const t of ["Film!", "film", " Film ", "FILM.", "film?!", "film …", "  fILm  "]) assert.equal(normOnskan(t), "film", t);
    assert.equal(normOnskan("Titta   på  FILM!"), "titta på film");
    assert.equal(normOnskan("Åka pulka"), "åka pulka");
    assert.equal(normOnskan("!film"), "!film", "bara i slutet");
    assert.equal(normOnskan("..."), "");
    assert.equal(normOnskan(null), "");
    assert.equal(normOnskan(42), "");
    assert.equal(normOnskan("🎬"), "🎬");
  });
});

describe("grupperaOnskningar", () => {
  it("hela önskningar – \"titta på film\" står kvar som en fras", () => {
    const g = grupperaOnskningar(["titta på film", "Film", "film!"]);
    assert.deepEqual(g.map((x) => [x.text, x.antal]), [["Film", 2], ["titta på film", 1]]);
  });
  it("vanligaste stavningen, lika vanliga i bokstavsordning", () => {
    assert.equal(grupperaOnskningar(["film", "Film", "Film"])[0].text, "Film");
    assert.equal(grupperaOnskningar(["Bad!", "bad"])[0].text, grupperaOnskningar(["bad", "Bad!"])[0].text);
  });
  it("sortering: flest först, sedan bokstavsordning (å, ä, ö sist)", () => {
    const g = grupperaOnskningar(["ö", "a", "å", "b", "b", "ä"]);
    assert.deepEqual(g.map((x) => x.text), ["b", "a", "å", "ä", "ö"]);
  });
  it("tomma och trasiga hoppas över", () => {
    assert.deepEqual(grupperaOnskningar(["", "  ", "!!", null, 3]), []);
    assert.deepEqual(grupperaOnskningar(undefined), []);
  });
});

describe("byggOrdmoln: storlekar och sortering", () => {
  it("tom lista", () => {
    assert.deepEqual(byggOrdmoln([]), { ord: [], ovriga: 0 });
    assert.deepEqual(byggOrdmoln(undefined), { ord: [], ovriga: 0 });
    assert.deepEqual(molnOrdning([]), []);
  });
  it("vanligast störst: vikt 0–1, nivå 1–5, räknat mot den vanligaste", () => {
    const { ord } = byggOrdmoln([
      { text: "rast", antal: 1 }, { text: "film", antal: 9 }, { text: "bad", antal: 5 }, { text: "bakning", antal: 3 },
    ]);
    assert.deepEqual(ord.map((o) => [o.text, o.antal, o.niva, o.vikt]), [
      ["film", 9, NIVAER, 1], ["bad", 5, 3, 0.5], ["bakning", 3, 2, 0.25], ["rast", 1, 1, 0],
    ]);
    assert.equal(ord[0].nyckel, "film");
  });
  it("alla lika vanliga (eller en enda) → alla minst; skalan går från den ovanligaste", () => {
    assert.deepEqual(byggOrdmoln([{ text: "a", antal: 6 }, { text: "b", antal: 4 }, { text: "c", antal: 2 }]).ord.map((o) => o.niva), [5, 3, 1]);
    assert.deepEqual(byggOrdmoln([{ text: "a", antal: 2 }, { text: "b", antal: 2 }]).ord.map((o) => o.niva), [1, 1]);
    assert.deepEqual(byggOrdmoln([{ text: "a", antal: 1 }]).ord.map((o) => [o.niva, o.vikt]), [[1, 0]]);
  });
  it("molnOrdning: störst i mitten, mindre utåt, samma indata samma ordning", () => {
    const ord = [5, 4, 3, 2, 1].map((n) => ({ text: String(n), antal: n }));
    assert.deepEqual(molnOrdning(ord).map((o) => o.text), ["2", "4", "5", "3", "1"]);
    assert.deepEqual(molnOrdning(ord), molnOrdning(ord));
  });
});

describe("200 svar", () => {
  const ALT = ["Film", "Bad", "Rast", "Bakning", "Pyssel", "Titta på film", "Fotboll", "Rita"];
  // 200 elevsvar med varierad stavning: 'film!', ' FILM ', 'Film' …
  const svar = Array.from({ length: 200 }, (_, i) => {
    const t = ALT[(i * 7) % ALT.length];
    return [t, `${t.toUpperCase()}!`, ` ${t.toLowerCase()} `][i % 3];
  });
  it("slås ihop till 8 önskningar, summan stämmer, storlekarna inom 1–5", () => {
    const g = grupperaOnskningar(svar);
    assert.equal(g.length, ALT.length);
    assert.equal(g.reduce((s, x) => s + x.antal, 0), 200);
    const { ord, ovriga } = byggOrdmoln(g);
    assert.equal(ovriga, 0);
    for (const o of ord) assert.ok(o.niva >= 1 && o.niva <= NIVAER && o.vikt >= 0 && o.vikt <= 1);
    for (let i = 1; i < ord.length; i++) assert.ok(ord[i - 1].antal >= ord[i].antal, "flest först");
    assert.equal(ord.find((o) => o.nyckel === "titta på film").text.toLowerCase(), "titta på film");
  });
  it("200 olika önskningar: högst MAX_ORD ritas, resten räknas i ovriga", () => {
    const olika = Array.from({ length: 200 }, (_, i) => `Önskan ${i}`);
    const { ord, ovriga } = byggOrdmoln(grupperaOnskningar(olika));
    assert.equal(ord.length, MAX_ORD);
    assert.equal(ovriga, 200 - MAX_ORD);
    assert.equal(byggOrdmoln(grupperaOnskningar(olika), { max: 10 }).ord.length, 10);
  });
});
