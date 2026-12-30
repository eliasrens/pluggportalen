// Havshoppet (#967): blockens rörelse (src/hopp/hopp-rorelse.js).
// Ren Node: node --test test/hopp-rorelse.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { seededRng } from "../src/mult/generator.js";
import { BLOCK_BREDD, FART_TAK, GUNG, blockLagen, fart, radHalvbredd } from "../src/hopp/hopp-rorelse.js";

test("1 000 tidpunkter per biom på varv 1, 2 och 10: ingen krock, alltid inom gränserna", () => {
  const rng = seededRng(3);
  for (const biom of [0, 1, 2]) for (const varv of [1, 2, 10]) for (const antal of [2, 3, 4]) {
    for (let n = 0; n < 1000; n++) {
      const tid = rng() * 3600;
      const b = blockLagen(tid, { biom, varv, antal });
      assert.equal(b.length, antal);
      b.forEach((p, i) => {
        assert.ok(Math.abs(p.x) + BLOCK_BREDD / 2 <= radHalvbredd(antal), `utanför: ${tid}`);
        assert.ok(Math.abs(p.y) <= GUNG);
        if (i) assert.ok(p.x - b[i - 1].x > BLOCK_BREDD, `krock: biom ${biom} varv ${varv} tid ${tid}`);
      });
    }
  }
});

const utslag = (biom, varv) => {
  let max = 0;
  for (let t = 0; t < 60; t += 0.05) for (const p of blockLagen(t, { biom, varv })) max = Math.max(max, Math.abs(p.dx));
  return max;
};

test("biom 1 glider aldrig, biom 3 glider mer än biom 2, varven ökar inte utslaget", () => {
  assert.equal(utslag(0, 1), 0);
  assert.equal(utslag(0, 10), 0);
  assert.ok(utslag(1, 1) > 0);
  assert.ok(utslag(2, 1) > utslag(1, 1));
  assert.ok(Math.abs(utslag(2, 10) - utslag(2, 1)) < 0.01);
});

test("farten ökar för varje varv upp till taket", () => {
  assert.equal(fart(1), 1);
  assert.ok(fart(2) > fart(1) && fart(3) > fart(2));
  assert.equal(fart(10), FART_TAK);
  assert.equal(fart(500), FART_TAK);
});

test("stilla: ingen rörelse alls", () => {
  const val = { biom: 2, varv: 10, stilla: true };
  assert.deepEqual(blockLagen(0, val), blockLagen(12.3, val));
  assert.ok(blockLagen(5, val).every((p) => p.dx === 0 && p.y === 0));
});
