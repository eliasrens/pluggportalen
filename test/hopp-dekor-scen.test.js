// ============================================================================
// Havshoppet (#977): sakerna i vattnet i hela spelet, i 3D och 2D. Var de står testas i
// hopp-dekor.test.js. Kör: node --test test/hopp-dekor-scen.test.js
//
// Jämför bara TAL här, aldrig three-objekt (se hopp-minne.test.js).
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { T, mount, rig, ritat, spel, starta, svara, till, vidVarjeTest } from "./helpers/hopp-rig.js";
import { seededRng } from "../src/mult/generator.js";
import { ANTAL_SAKER } from "../src/hopp/hopp-dekor.js";
import { quizFragor, tabellFragor } from "../src/hopp/hopp-kallor.js";

vidVarjeTest();

test("eleven får svara lika snart efter ett hopp där havet glider", () => {
  starta();
  till("val");
  const tider = new Set();
  let glid = 0;
  for (let i = 0; i < 60; i++) {
    if (spel.spel.raknare === 9) { svara(true); till("val"); continue; }
    svara(true);
    if (Math.abs(spel.scen.bana.dekor.glid) > 0.02) glid++;
    tider.add(Math.round(till("val") * 1000));
  }
  assert.ok(glid > 0, "minst ett glid");
  assert.ok(Math.max(...tider) - Math.min(...tider) <= 2 * rig.steg, [...tider].join());
});

const dekorn = () => {
  let ut = null;
  ritat.scen.traverse((o) => { if (o.name === "dekor") ut = o; });
  return ut;
};
/** Var sakernas fötter är i px, som three ritar dem. */
function i3d() {
  const { kamera } = spel.scen.tre, { yta } = spel.scen.bana.kam, grupp = dekorn(), mesh = grupp.children.find((o) => o.isInstancedMesh);
  ritat.scen.updateMatrixWorld(true);
  kamera.updateMatrixWorld(true);
  const m = new T.Matrix4();
  return Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, m);
    const p = new T.Vector3().setFromMatrixPosition(m).applyMatrix4(mesh.matrixWorld).project(kamera);
    return { x: ((p.x + 1) / 2) * yta.bredd, y: ((1 - p.y) / 2) * yta.hojd };
  });
}
const iPlatt = () => mount.querySelectorAll(".hopp-2d-ting").map((e) => {
  const [, x, y] = e.style.transform?.match(/translate\((-?[\d.]+)px, (-?[\d.]+)px\)/) ?? [];
  return e.style.display === "none" ? null : { x: Number(x), y: Number(y) };
});

test("samma saker på samma platser i 3D och 2D: bytet mitt i en fråga flyttar ingen", () => {
  starta();
  for (let i = 0; i < 4; i++) svara(true);
  rig.ruta(6); // mitt i en kamerarörelse
  const { dekor } = spel.scen.bana, tre = i3d();
  assert.equal(tre.length, ANTAL_SAKER);
  const synliga = dekor.saker.map((s) => dekor.iBild(s));
  mount.querySelector("canvas.hopp-duk").dispatchEvent(new Handelse("webglcontextlost"));
  const platt = iPlatt();
  assert.equal(platt.length, ANTAL_SAKER);
  assert.ok(synliga.filter(Boolean).length >= 3);
  platt.forEach((p, i) => {
    assert.equal(!!p, synliga[i], `sak ${i}`);
    if (p) assert.ok(Math.hypot(p.x - tre[i].x, p.y - tre[i].y) < 1, `sak ${i}: ${JSON.stringify([p, tre[i]])}`);
  });
});

test("i 3D följer vågmönstret sakerna: båda flyttas lika långt i varje bildruta", () => {
  starta();
  let vatten = null;
  ritat.scen.traverse((o) => { if (o.material?.map?.repeat?.x > 1) vatten = o; });
  const ruta3d = vatten.geometry.parameters.width / vatten.material.map.repeat.x; // mönstrets ruta i enheter
  const { bana } = spel.scen;
  const mesh = dekorn().children.find((o) => o.isInstancedMesh);
  const kvar = (v) => v - Math.round(v); // hela rutor syns inte
  const fore = () => ({ sak: mesh.getWorldPosition(new T.Vector3()), offset: { ...vatten.material.map.offset }, yta: { ...vatten.position } });
  let rorelse = 0;
  for (let i = 0; i < 9; i++) {
    svara(true);
    let f = fore();
    for (let j = 0; j < 40; j++) {
      rig.ruta();
      const n = fore();
      // En punkt i mönstret ligger på yta.x + u·ruta − offset·ruta.
      for (const [a, tecken, o] of [["x", -1, "x"], ["z", 1, "y"]]) {
        const sak = n.sak[a] - f.sak[a], monster = n.yta[a] - f.yta[a] + tecken * (n.offset[o] - f.offset[o]) * ruta3d;
        rorelse += Math.abs(sak - (n.yta[a] - f.yta[a]));
        assert.ok(Math.abs(kvar((sak - monster) / ruta3d)) < 1e-6, `${a}: saken ${sak}, mönstret ${monster}`);
      }
      f = n;
    }
    till("val");
  }
  assert.ok(rorelse > 10 && bana.dekor.saker.length === ANTAL_SAKER);
});

test("frågekällorna säger hur många svar det kan bli, och korridoren håller också för blandade quiz och källor utan flest", () => {
  const q = (n) => ({ question: `Fråga ${n}`, options: Array.from({ length: n }, (_, i) => `${n}-${i}`), answerIndex: 0 });
  assert.equal(tabellFragor({ tabeller: [3] }).flest, 4);
  assert.equal(tabellFragor({ tabeller: [3], division: true }).flest, 4);
  for (const [sorter, flest] of [[[2], 2], [[2, 3], 3], [[2, 3, 4], 4], [[2, 6], 4]]) {
    const kalla = quizFragor(sorter.map(q), { rng: seededRng(2) });
    assert.equal(kalla.flest, flest);
    for (let i = 0; i < 20; i++) assert.ok(kalla.next().alternativ.length <= flest);
  }
  const kalla = quizFragor([2, 3, 4, 2].map(q), { rng: seededRng(2) });
  for (const k of [kalla, { next: kalla.next, missad() {} }]) {
    starta({ kalla: k });
    for (let i = 0; i < 25; i++) svara(true);
    till("val");
    assert.equal(spel.spel.ratt, 25);
    spel.stada();
  }
});
