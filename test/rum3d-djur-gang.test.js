// Djurens promenader i 3D-rummet (#1018): runt möblerna, aldrig genom dem, och med stunder då alla vilar.
// Kör: node --test test/rum3d-djur-gang.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";

installeraFirebaseStubbe();
const { loadCollectionArt } = await import("../src/art-items.js");
await loadCollectionArt();
const { skapaDjurgang, naaliga, vagTill } = await import("../src/rum3d/djur-gang.js");
const { skapaGolv } = await import("../src/rum3d/rum-golv.js");
const { djurNyckel, golvHinder } = await import("../src/rum3d/rum-ledigt.js");

const DT = 1 / 60;
const matt = (litet) => ({ b: litet ? 4 : 8, d: 6, h: 3 });
const rummet = ({ saker = {}, djur = {}, litet = false, index = 0 } = {}) => ({ index, antalRum: 1, matt: matt(litet), saker, djur, fonster: { borta: true }, fonster2d: null });
const MOBLER = { soffa: { x: 0, z: 0, r: 0 }, bokhylla: { x: -2, z: 0.75, r: 1 }, fatolj: { x: 2.5, z: 1, r: 0 }, matbord: { x: 1, z: -1.75, r: 0 }, matta: { x: -2.5, z: -1.5, r: 0 } };
const FEM = { "hund#1": { x: -1, z: 2 }, "katt#1": { x: 1, z: 2 }, p1: { x: 3, z: -1 }, p2: { x: -3, z: 2 }, "animal_horse#1": { x: -3, z: -1 } };

/** En slump med frö, 0–1. */
function fro(n) {
  let a = n;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const inuti = ({ x, z }, [x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1;

test("fem djur i tio minuter: aldrig i en möbel eller utanför golvet, alla går, och ingen hoppar", () => {
  for (const [n, rum] of [rummet({ saker: MOBLER, djur: FEM }), rummet({ litet: true, saker: { soffa: { x: 0, z: 0, r: 0 } }, djur: { a: { x: 1, z: 2 }, b: { x: -1, z: 2 }, c: { x: 1, z: -2 } } })].entries()) {
    const gang = skapaDjurgang({ slump: fro(n + 1) }), hinder = golvHinder(rum).map((h) => h.yta);
    let forra = gang.platser(rum);
    const gatt = {};
    for (let i = 0; i < 600 / DT; i++) {
      gang.stega(DT);
      const nu = gang.platser(rum);
      for (const id in nu) {
        const { x, z } = nu[id], steg = Math.hypot(x - forra[id].x, z - forra[id].z);
        assert.ok(steg <= 0.5 * DT + 1e-9, `${id} hoppade ${steg}`);
        assert.ok(Math.abs(x) <= rum.matt.b / 2 - 0.29 && Math.abs(z) <= 2.71, `${id} utanför golvet: ${x}, ${z}`);
        assert.ok(!hinder.some((h) => inuti(nu[id], h)), `${id} i en möbel: ${x}, ${z}`);
        gatt[id] = (gatt[id] ?? 0) + steg;
      }
      forra = nu;
    }
    for (const id in gatt) assert.ok(gatt[id] > 5, `${id} gick bara ${gatt[id].toFixed(1)} m`);
  }
});

test("rummet får vila: minst en tredjedel av tiden rör sig inget djur, och på Låg minst två tredjedelar", () => {
  const rum = rummet({ saker: MOBLER, djur: FEM });
  for (const [niva, minst] of [[2, 0.33], [1, 0.33], [0, 0.66]]) {
    const gang = skapaDjurgang({ slump: fro(7) });
    gang.platser(rum);
    let stilla = 0, langst = 0, nu = 0, mest = 0;
    const antal = 1200 / DT;
    for (let i = 0; i < antal; i++) {
      if (gang.stega(DT, { niva })) nu = 0;
      else {
        stilla++;
        langst = Math.max(langst, ++nu);
      }
      mest = Math.max(mest, Object.keys(FEM).filter((id) => gang.gar(djurNyckel(id))).length);
    }
    assert.ok(stilla / antal > minst, `nivå ${niva}: stilla ${(100 * stilla / antal).toFixed(0)} %`);
    assert.ok(langst * DT > 8, `nivå ${niva}: längsta vilan ${(langst * DT).toFixed(1)} s`);
    assert.ok(mest <= (niva ? 2 : 1), `nivå ${niva}: ${mest} går samtidigt`);
  }
});

test("minskad rörelse: djuren står still, men blir inte utan mat", () => {
  const gang = skapaDjurgang({ lugnt: true, slump: fro(3) }), rum = rummet({ djur: FEM });
  const fore = JSON.stringify(gang.platser(rum)), atit = [];
  for (let i = 0; i < 120 / DT; i++) assert.equal(gang.stega(DT), false);
  gang.stega(DT, { mat: [{ id: "a1", x: 0, z: 0 }], hungrig: (n) => n === "djur:p1", framme: (...a) => atit.push(a) });
  assert.deepEqual(atit, [["djur:p1", "a1"]]);
  assert.equal(JSON.stringify(gang.platser(rum)), fore);
});

test("ägg och draken står still, och de andra går runt dem", () => {
  const stilla = new Set(["djur:agg", "djur:brakdraken"]);
  const gang = skapaDjurgang({ slump: fro(5), matten: (n) => (stilla.has(n) ? { bredd: n === "djur:agg" ? 0.5 : 2, gar: false } : { bredd: 0.75, gar: true }) });
  const rum = rummet({ djur: { agg: { x: 1.5, z: 1 }, brakdraken: { x: -1.5, z: -1 }, a: { x: 3, z: 2 }, b: { x: -3, z: 2 } } });
  for (let i = 0; i < 600 / DT; i++) {
    gang.stega(DT);
    const p = gang.platser(rum);
    assert.deepEqual([p.agg, p.brakdraken], [{ x: 1.5, z: 1 }, { x: -1.5, z: -1 }]);
    for (const id of ["a", "b"]) {
      assert.ok(!inuti(p[id], [1.2, 0.7, 1.8, 1.3]), `${id} gick genom ägget`);
      assert.ok(!inuti(p[id], [-2.3, -1.8, -0.7, -0.2]), `${id} gick genom draken`);
    }
  }
});

test("en möbel som ställs på djuret: det går undan, och går inte tillbaka", () => {
  const gang = skapaDjurgang({ slump: fro(2) });
  assert.deepEqual(gang.platser(rummet({ djur: { a: { x: 0, z: 0 } } })), { a: { x: 0, z: 0 } });
  const rum = rummet({ saker: { soffa: { x: 0, z: 0, r: 0 } }, djur: { a: { x: 0, z: 0 } } });
  const { a } = gang.platser(rum), [soffa] = golvHinder(rum);
  assert.ok(!inuti(a, soffa.yta) && Math.hypot(a.x, a.z) < 1.2, JSON.stringify(a));
  assert.equal(gang.platser(rum).a, a);
  assert.equal(gang.platser({ ...rum }).a, a, "ny läsning av samma rum flyttar inte djuret");
});

test("fem djur på samma sparade plats ställer sig bredvid varandra", () => {
  const p = Object.values(skapaDjurgang().platser(rummet({ djur: Object.fromEntries(["a", "b", "c", "d", "e"].map((id) => [id, { x: 0, z: 0 }])) })));
  for (const a of p) for (const b of p) assert.ok(a === b || Math.hypot(a.x - b.x, a.z - b.z) >= 0.59, `${JSON.stringify(a)} ${JSON.stringify(b)}`);
});

test("eleven ställer djuret: det börjar där, också om det är samma plats som förut", () => {
  const gang = skapaDjurgang({ slump: fro(4) }), rum = rummet({ djur: { a: { x: 1, z: 1 } } });
  gang.platser(rum);
  for (let i = 0; i < 60 / DT; i++) gang.stega(DT);
  assert.notDeepEqual(gang.platser(rum).a, { x: 1, z: 1 });
  gang.stall("djur:a", 0, { x: 1, z: 1 });
  assert.deepEqual(gang.platser(rum).a, { x: 1, z: 1 });
  gang.stall("soffa", 0, { x: 1, z: 1 }); // en möbel är inget djur
  assert.deepEqual(gang.platser(rummet({ djur: { a: { x: 2, z: 2 } } })).a, { x: 2, z: 2 }, "ångrat: där det nu är sparat");
});

test("två rum: djuret är kvar där det gick när eleven kommer tillbaka", () => {
  const gang = skapaDjurgang({ slump: fro(6) }), ett = rummet({ djur: { a: { x: 1, z: 1 } } }), tva = rummet({ index: 1, djur: { b: { x: 0, z: 0 } } });
  gang.platser(ett);
  for (let i = 0; i < 60 / DT; i++) gang.stega(DT);
  const { a } = gang.platser(ett);
  assert.deepEqual(Object.keys(gang.platser(tva)), ["b"]);
  assert.equal(gang.plats("djur:a"), null);
  assert.deepEqual(gang.platser(ett).a, a);
});

test("hungriga djur går till maten, ett per bit, runt möblerna. De andra bryr sig inte", () => {
  const rum = rummet({ saker: { soffa: { x: 0, z: 0, r: 0 } }, djur: { p1: { x: 0, z: -1.5 }, p2: { x: 3, z: -2 }, hund: { x: 0, z: 2 } } });
  const gang = skapaDjurgang({ slump: fro(8) });
  let mat = [{ id: "a1", x: 0, z: 1.25 }, { id: "a2", x: 3, z: 2 }];
  const atit = [];
  gang.platser(rum);
  for (let i = 0; i < 30 / DT; i++) {
    gang.stega(DT, { mat, hungrig: (n) => /p\d/.test(n), framme(n, id) {
      const p = gang.plats(n), b = mat.find((m) => m.id === id);
      assert.ok(Math.hypot(p.x - b.x, p.z - b.z) < 0.5, "står vid maten");
      atit.push([n, id]);
      mat = mat.filter((m) => m.id !== id);
    } });
  }
  assert.deepEqual(atit.sort(), [["djur:p1", "a1"], ["djur:p2", "a2"]]);
});

test("mat som inte gick att äta: djuret försöker igen efter en stund, inte i varje bild", () => {
  const gang = skapaDjurgang({ slump: fro(8) }), mat = [{ id: "a1", x: 1, z: 1 }];
  let antal = 0;
  gang.platser(rummet({ djur: { p1: { x: 0, z: 0 } } }));
  for (let i = 0; i < 20 / DT; i++) gang.stega(DT, { mat, hungrig: () => true, framme(n, id) { antal++; gang.slappMat(id); } });
  assert.ok(antal >= 2 && antal <= 5, `${antal} försök`);
});

test("inmurad mat går inte att nå: djuret går inte genom möblerna", () => {
  const saker = { soffa: { x: 0, z: 1.5, r: 0 }, "soffa#2": { x: 0, z: -1.5, r: 0 }, "soffa#3": { x: -1.5, z: 0, r: 1 }, "soffa#4": { x: 1.5, z: 0, r: 1 } };
  const rum = rummet({ saker, djur: { p1: { x: 3, z: 2 } } }), gang = skapaDjurgang({ slump: fro(8) });
  gang.platser(rum);
  for (let i = 0; i < 30 / DT; i++) gang.stega(DT, { mat: [{ id: "a1", x: 0, z: 0 }], hungrig: () => true, framme: () => assert.fail("nådde maten") });
});

test("eleven står bredvid: djuret går inte in i figuren, och väntar när hen är nära", () => {
  const gang = skapaDjurgang({ slump: fro(9) }), figur = { x: 0, z: 0 };
  gang.platser(rummet({ djur: { a: { x: 0.6, z: 0 }, b: { x: 3, z: 2 }, c: { x: -3, z: -2 } } }));
  for (let i = 0; i < 300 / DT; i++) {
    gang.stega(DT, { figur });
    assert.deepEqual(gang.plats("djur:a"), { x: 0.6, z: 0 });
    for (const n of ["djur:b", "djur:c"]) assert.ok(Math.hypot(gang.plats(n).x, gang.plats(n).z) > 0.85);
  }
});

test("vägen går runt hörnet med få raka sträckor, och varje sträcka är fri", () => {
  const golv = skapaGolv(rummet({ saker: { soffa: { x: 0, z: 0, r: 0 } } }), { luft: 0.3, vagg: 0.4 });
  const fran = { x: 0, z: -1.5 }, nas = naaliga(golv, fran), mal = nas.find((r) => r.x === 0 && r.z === 1.5), vag = vagTill(golv, fran, mal);
  assert.ok(vag.length >= 2 && vag.length <= 5, `${vag.length} sträckor`);
  assert.deepEqual(vag.at(-1), { x: 0, z: 1.5 });
  [fran, ...vag].forEach((b, i, v) => { if (i) for (let t = 0; t <= 1; t += 0.02) assert.ok(golv.fri(v[i - 1].x + (b.x - v[i - 1].x) * t, v[i - 1].z + (b.z - v[i - 1].z) * t)); });
});
