// ============================================================================
// Skärpan (#976) i de riktiga scenerna, Havshoppet och Gruvan: faktorn stiger, och duken är
// aldrig tom när en bildruta är slut. three är den riktiga, renderaren vet bara om duken är tom.
// ============================================================================

import { test, before } from "node:test";
import assert from "node:assert/strict";
import { lagret, vidVarjeTest } from "./helpers/skarpa-rig.js";
import { bilder, renderare } from "./helpers/tre-rig.js";
import { BIOM } from "../src/hopp/biom/index.js";
import { skapaTreScen as skapaHopp } from "../src/hopp/hopp-scen-tre.js";
import { skapaTreScen as skapaGruvan } from "../src/adventure/tre/scen-tre.js";
import { NIVA_NYCKEL as HOPP_NIVA, SKARP_NYCKEL as HOPP_SKARP } from "../src/hopp/hopp-ladda.js";
import { NIVA_NYCKEL as GRUV_NIVA, SKARP_NYCKEL as GRUV_SKARP } from "../src/adventure/val.js";
import { ytfaktor } from "../src/tre/niva.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

let T;
before(async () => { T = await laddaThree(); });
vidVarjeTest();

/** En renderare som vet om duken är tom: den töms när storleken sätts och fylls när scenen ritas. */
function provduk() {
  const r = { bilder: 0, slappt: 0, tom: false, byten: 0 };
  const grund = renderare(r);
  return Object.assign(r, { renderare: () => ({
    ...grund,
    setDrawingBufferSize(...a) { grund.setDrawingBufferSize(...a); r.tom = true; r.byten++; },
    render(...a) { grund.render(...a); r.tom = false; },
  }) });
}

test("Havshoppet: faktorn stiger till 1 och duken är aldrig tom, inte heller mitt i ett hopp", () => {
  const r = provduk();
  const scen = skapaHopp({ T, bilder: bilder(), biomen: BIOM, skapaRenderare: r.renderare });
  scen.storlek({ bredd: 1366, hojd: 768, topp: 120 });
  scen.start({ biom: 0, flagga: false });
  scen.nyFraga({ antal: 4, biom: 0, varv: 1 });
  let nu = 0;
  const spela = (s) => { for (let i = 0; i < s * 60; i++) { scen.ruta(1 / 60, (nu += 1000 / 60)); assert.equal(r.tom, false); } };
  spela(5);
  const forst = r.faktor;
  assert.ok(forst > ytfaktor(1, 1, 1366, 768));
  scen.hoppa(1);
  spela(0.1);
  scen.storlek({ bredd: 1920, hojd: 1080, topp: 120 }); // observatören ropar efter bildrutan
  assert.equal(r.tom, false, "mitt i hoppet");
  assert.deepEqual(r.yta, [1920, 1080]);
  spela(30);
  assert.equal(r.faktor, 1);
  assert.equal(scen.tre.niva, 1);
  assert.equal(JSON.parse(lagret.get(HOPP_SKARP)).punkter, 1920 * 1080);
  assert.equal(lagret.get(HOPP_NIVA), undefined);
  for (let i = 0; i < 100; i++) scen.storlek({ bredd: 1000 + i, hojd: 700, topp: 120 });
  assert.equal(r.tom, false);
  scen.stada();
  assert.equal(r.slappt, 1);
});

test("Gruvan: likadant, och en fråga som är öppen när ytan ändras", () => {
  const r = provduk();
  let andrad;
  const forr = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class { constructor(fn) { andrad = fn; } observe() {} disconnect() {} };
  try {
    const world = { start: { x: 100, y: 100 }, stations: [], goal: { x: 200, y: 200 }, blockedAt: () => false };
    const scen = skapaGruvan({ T, bilder: bilder(), world, progressIcon: "", goal: 10, skapaRenderare: r.renderare });
    const storlek = (w, h) => Object.defineProperties(scen.stage, { clientWidth: { configurable: true, value: w }, clientHeight: { configurable: true, value: h } });
    storlek(1366, 768);
    scen.bevaka(() => assert.fail("2D"));
    scen.begin();
    let nu = 0;
    const spela = (s, vila = false) => { for (let i = 0; i < s * 60; i++) { scen.frame(world.start, 1 / 60, { nu: (nu += 1000 / 60), vila }); assert.equal(r.tom, false); } };
    spela(20);
    assert.equal(r.faktor, 1);
    const byten = r.byten;
    andrad();
    assert.equal(r.byten, byten, "samma storlek: duken rörs inte");
    spela(1, true);
    storlek(1920, 1080);
    andrad();
    assert.equal(r.tom, false, "med frågan öppen");
    assert.ok(r.faktor < 1);
    spela(5, true);
    spela(20);
    assert.equal(r.faktor, 1);
    assert.equal(JSON.parse(lagret.get(GRUV_SKARP)).punkter, 1920 * 1080);
    assert.equal(lagret.get(GRUV_NIVA), undefined);
    assert.equal(lagret.get(HOPP_SKARP), undefined, "spelen har var sitt minne");
    scen.teardown();
  } finally {
    globalThis.ResizeObserver = forr;
  }
});
