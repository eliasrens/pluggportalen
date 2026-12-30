// Havshoppet (#967): spelets regler (src/hopp/hopp-logik.js).
// Ren Node: node --test test/hopp-logik.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { seededRng } from "../src/mult/generator.js";
import { biomNr, lasRekord, nyttSpel, sparaRekord, stracka, svara, varv } from "../src/hopp/hopp-logik.js";

const ratt = (s, n) => {
  let ut;
  for (let i = 0; i < n; i++) ut = svara(s, true);
  return ut;
};

test("plask vid 0–4 ger 0, vid 5–9 ger 5, i samma biom – i alla biom och på varv 2", () => {
  for (let klarade = 0; klarade < 5; klarade++) {
    for (let n = 0; n < 10; n++) {
      const s = nyttSpel();
      ratt(s, klarade * 10 + n);
      const fore = [biomNr(s), varv(s)];
      assert.equal(svara(s, false).plask, true);
      assert.equal(s.raknare, n < 5 ? 0 : 5, `plask vid ${n}`);
      assert.deepEqual([biomNr(s), varv(s)], fore);
      assert.equal(stracka(s), klarade * 10 + s.raknare);
    }
  }
});

test("upprepade plask på det säkra flaket stannar på 5", () => {
  const s = nyttSpel();
  ratt(s, 7);
  svara(s, false);
  svara(s, false);
  assert.equal(s.raknare, 5);
});

test("tio rätt byter biom, efter biom 3 kommer varv 2", () => {
  const s = nyttSpel();
  assert.deepEqual([biomNr(s), varv(s)], [0, 1]);
  assert.equal(ratt(s, 9).nyttBiom, false);
  const sett = [];
  for (let i = 0; i < 6; i++) {
    const r = ratt(s, i ? 10 : 1);
    assert.equal(r.nyttBiom, true);
    assert.equal(s.raknare, 0);
    sett.push([biomNr(s), varv(s), r.nyttVarv]);
  }
  assert.deepEqual(sett, [[1, 1, false], [2, 1, false], [0, 2, true], [1, 2, false], [2, 2, false], [0, 3, true]]);
});

test("svar som görs om efter ett plask höjer inte rekordet", () => {
  const s = nyttSpel();
  ratt(s, 18);
  svara(s, false);
  assert.deepEqual([stracka(s), s.rekord], [15, 18]);
  for (let i = 0; i < 3; i++) assert.equal(svara(s, true).nyttRekord, false);
  assert.equal(s.rekord, 18);
  assert.equal(svara(s, true).nyttRekord, true);
  assert.deepEqual([s.rekord, s.langst, s.ratt], [19, 19, 22]);
});

test("ett sparat rekord ligger kvar tills sträckan passerar det", () => {
  const s = nyttSpel({ rekord: 12 });
  assert.equal(ratt(s, 12).nyttRekord, false);
  assert.deepEqual([s.rekord, s.langst], [12, 12]);
  assert.equal(svara(s, true).nyttRekord, true);
  assert.equal(s.rekord, 13);
});

test("rekordet sjunker aldrig och är alltid högsta sträckan", () => {
  const rng = seededRng(7);
  const s = nyttSpel();
  let hogst = 0;
  for (let i = 0; i < 5000; i++) {
    svara(s, rng() < 0.9);
    hogst = Math.max(hogst, stracka(s));
    assert.equal(s.rekord, hogst);
  }
  assert.ok(hogst > 30);
});

test("rekordet sparas per elev och skrivs aldrig ned", () => {
  const m = new Map();
  const lager = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(lasRekord(lager, "a"), 0);
  sparaRekord(lager, "a", 17);
  sparaRekord(lager, "a", 9);
  assert.deepEqual([lasRekord(lager, "a"), lasRekord(lager, "b")], [17, 0]);
  const trasigt = { getItem() { throw new Error("spärrad"); }, setItem() { throw new Error("spärrad"); } };
  sparaRekord(trasigt, "a", 3);
  assert.equal(lasRekord(trasigt, "a"), 0);
});
