// ============================================================================
// Mätningen av grafikkortet, dukens storlek och de två scenerna som använder dem (#980).
// Vad skärpan gör med svaret: test/tre-direkt-980.test.js.
// ============================================================================

import { test, before } from "node:test";
import assert from "node:assert/strict";
import { vidVarjeTest } from "./helpers/skarpa-rig.js";
import { bilder, renderare } from "./helpers/tre-rig.js";
import { skapaTreScen as skapaGruvan } from "../src/adventure/tre/scen-tre.js";
import { BIOM } from "../src/hopp/biom/index.js";
import { skapaTreScen as skapaHopp } from "../src/hopp/hopp-scen-tre.js";
import { satDuk } from "../src/tre/duk.js";
import { skapaKostnad } from "../src/tre/kostnad.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

let T;
before(async () => { T = await laddaThree(); });
vidVarjeTest();

test("kostnaden: väntar på kortet efter varje bild, och räknar inte den första i en ny storlek", () => {
  const forr = performance.now;
  let nu = 0, vantar = 0, faktor = 0.5;
  performance.now = () => nu;
  try {
    const kostar = skapaKostnad({
      gl: () => ({ readPixels() { nu += vantar; vantar = 0; } }),
      faktor: () => faktor,
      stall(f) { faktor = f; vantar += 40; }, // minnet
      rita() { vantar += 8 * faktor; }, // ritanropet återvänder direkt, arbetet görs sedan
    });
    vantar = 30; // det som redan var på väg
    assert.equal(kostar(0.5), 4);
    assert.equal(kostar(1), 8);
    assert.equal(faktor, 1);
    assert.ok(Number.isNaN(skapaKostnad({ gl: () => ({ readPixels() {} }), faktor: () => 1, stall() {}, rita() {} })(1)), "klockan står still");
    assert.ok(Number.isNaN(skapaKostnad({ gl() { throw new Error("nej"); }, faktor: () => 1, stall() {}, rita() {} })(1)));
  } finally {
    performance.now = forr;
  }
});

test("förstorad skärm: duken blir ett helt antal bildpunkter, lika många som den tar på skärmen", () => {
  const forr = window.devicePixelRatio;
  try {
    for (const [css, dpr, hela] of [[635, 1.5, 953], [763, 1.25, 954], [829, 1.25, 1037], [1016, 1.5, 1524], [953, 1, 953], [871, 1.1, 959]]) {
      window.devicePixelRatio = dpr;
      const canvas = { style: {} };
      let punkter;
      satDuk({ setDrawingBufferSize: (b, h, f) => { punkter = [b, h].map((v) => Math.floor(v * f)); } }, canvas, css, css, dpr);
      assert.deepEqual(punkter, [hela, hela], `${css} × ${dpr}`);
      assert.ok(Math.abs((parseFloat(canvas.style.width) || css) * dpr - hela) < 0.02, `${css} × ${dpr}: ${canvas.style.width}`);
    }
  } finally {
    window.devicePixelRatio = forr;
  }
});

/** En renderare med ett kort som hinner klart direkt. Duken töms när storleken sätts. */
function provduk() {
  const r = { bilder: 0, slappt: 0, tom: false };
  const grund = renderare(r);
  return Object.assign(r, { renderare: () => ({
    ...grund,
    getContext: () => ({ readPixels() { for (const s = performance.now(); performance.now() - s < 0.01;); } }),
    setDrawingBufferSize(...a) { grund.setDrawingBufferSize(...a); r.tom = true; },
    render(...a) { grund.render(...a); r.tom = false; },
  }) });
}

test("Havshoppet och Gruvan: full skärpa inom två sekunder, och duken är aldrig tom", () => {
  const r = provduk();
  const scen = skapaHopp({ T, bilder: bilder(), biomen: BIOM, skapaRenderare: r.renderare });
  scen.storlek({ bredd: 1656, hojd: 953, topp: 120 });
  scen.start({ biom: 0, flagga: false });
  scen.nyFraga({ antal: 4, biom: 0, varv: 1 });
  for (let i = 1; i <= 120; i++) { scen.ruta(1 / 60, (i * 1000) / 60); assert.equal(r.tom, false); }
  assert.deepEqual([r.faktor, r.yta], [1, [1656, 953]]);
  scen.stada();

  const g = provduk();
  const world = { start: { x: 100, y: 100 }, stations: [], goal: { x: 200, y: 200 }, blockedAt: () => false };
  const gruvan = skapaGruvan({ T, bilder: bilder(), world, progressIcon: "", goal: 10, skapaRenderare: g.renderare });
  Object.defineProperties(gruvan.stage, { clientWidth: { value: 1656 }, clientHeight: { value: 953 } });
  gruvan.bevaka(() => assert.fail("2D"));
  gruvan.begin();
  for (let i = 1; i <= 120; i++) { gruvan.frame(world.start, 1 / 60, { nu: (i * 1000) / 60 }); assert.equal(g.tom, false); }
  assert.deepEqual([g.faktor, g.yta], [1, [1656, 953]]);
  gruvan.teardown();
});
