// Provet med figurerna i 3D (#1030): recepten och rörelserna som rena tal. Ingen WebGL och inget three.
import test from "node:test";
import assert from "node:assert/strict";
import { KATT } from "../preview/figurer-3d/katt.js";
import { KLADER } from "../preview/figurer-3d/klader.js";
import { PINGVIN } from "../preview/figurer-3d/pingvin.js";
import { RAV } from "../preview/figurer-3d/rav.js";
import { RORELSER, blanda, stallning } from "../preview/figurer-3d/rorelser.js";

const FIGURER = { RAV, KATT, PINGVIN };
const alltTal = (v) => (typeof v === "number" ? Number.isFinite(v) : Object.values(v).every(alltTal));
const trianglar = (delar) => delar.reduce((s, d) => s + d.nat.tri.length * (d.kant ? 2 : 1), 0);

for (const [namn, { matt, delar }] of Object.entries(FIGURER)) {
  test(`${namn}: varje del har riktiga hörn och en led som finns`, () => {
    for (const d of [...delar, ...Object.values(KLADER).flatMap((k) => k(matt).delar)]) {
      assert.ok(d.nat.pos.every(alltTal), "hörn som inte är tal");
      const antal = d.nat.pos.length;
      assert.ok(d.nat.tri.every((t) => t.every((i) => i >= 0 && i < antal)), "triangel utan hörn");
      const leder = typeof d.led === "function" ? d.led(60).map(([l]) => l) : [d.led];
      for (const led of leder) assert.ok(led in matt.leder, `leden ${led} saknas`);
    }
  });

  test(`${namn}: högst 13 000 trianglar utan kläder och 20 000 med`, () => {
    const klader = Object.values(KLADER).reduce((s, k) => s + trianglar(k(matt).delar), 0);
    assert.ok(trianglar(delar) <= 13000, `${trianglar(delar)}`);
    assert.ok(trianglar(delar) + klader <= 20000, `${trianglar(delar) + klader}`);
  });

  test(`${namn}: alla sex rörelser ger riktiga ställningar`, () => {
    assert.equal(Object.keys(RORELSER).length, 6);
    for (const rorelse of Object.keys(RORELSER)) for (let t = 0; t < 6; t += 0.13) {
      const p = stallning(rorelse, t, matt.vila);
      assert.ok(alltTal(p), `${rorelse} vid ${t}`);
      assert.ok(p.lyft >= 0, `${rorelse} går genom golvet vid ${t}`);
    }
  });
}

test("övergången börjar i den gamla ställningen och slutar i den nya", () => {
  const a = stallning("sta", 1, RAV.matt.vila), b = stallning("sova", 1, RAV.matt.vila);
  assert.equal(blanda(a, b, 0).lyft, a.lyft);
  assert.equal(blanda(a, b, 1).lut, b.lut);
});
