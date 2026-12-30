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
import { skapaKostnad, starktNamn } from "../src/tre/kostnad.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

let T;
before(async () => { T = await laddaThree(); });
vidVarjeTest();

const RTX = "ANGLE (NVIDIA, NVIDIA GeForce RTX 4050 Laptop GPU (0x000028A1) Direct3D11 vs_5_0 ps_5_0, D3D11)";
const INTEL = "ANGLE (Intel, Intel(R) UHD Graphics (0x000046A3) Direct3D11 vs_5_0 ps_5_0, D3D11)";
/** Det kostnad.js frågar WebGL om. dolt = webbläsaren visar inte det riktiga namnet. */
const kortet = (namn, { dolt = false } = {}) => ({
  RENDERER: 1,
  getExtension: () => (dolt ? null : { UNMASKED_RENDERER_WEBGL: 2 }),
  getParameter: (vad) => (vad === 2 ? namn : dolt ? namn : "WebKit WebGL"),
});

test("vilka grafikkort som mäts: bara kända, starka och egna", () => {
  for (const namn of [
    RTX,
    "ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 4050 Laptop GPU/PCIe/SSE2, OpenGL ES 3.2)",
    "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "ANGLE (NVIDIA, NVIDIA Quadro P620 Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "ANGLE (NVIDIA, NVIDIA RTX A2000 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "NVIDIA GeForce GTX 980, or similar",
    "ANGLE (AMD, AMD Radeon RX 6600 (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "AMD Radeon(TM) RX 6500M",
    "Radeon RX Vega 56",
  ]) assert.equal(starktNamn(namn), true, namn);
  for (const namn of [
    INTEL,
    "ANGLE (Intel, Mesa Intel(R) Graphics (ADL GT2), OpenGL ES 3.2)",
    "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "AMD Radeon Graphics",
    "AMD Radeon(TM) Vega 8 Graphics",
    "AMD Radeon(TM) RX Vega 10 Graphics",
    "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
    "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)",
    "llvmpipe (LLVM 17.0.6, 256 bits)",
    "Apple GPU", "Mali-G57", "WebKit WebGL", "", null, undefined,
  ]) assert.equal(starktNamn(namn), false, String(namn));
  const mats = (gl) => !!skapaKostnad({ gl, vill: () => 1 }).ms;
  assert.deepEqual([mats(() => kortet(RTX)), mats(() => kortet(INTEL)), mats(() => kortet(RTX, { dolt: true })), mats(() => kortet("WebKit WebGL", { dolt: true }))], [true, false, true, false]);
  for (const trasig of [() => null, () => ({}), () => { throw new Error("nej"); }]) assert.equal(mats(trasig), false);
});

test("kostnaden: tiden för spelets egen bild, inget ritas extra", () => {
  const forr = performance.now;
  let nu = 0, vantar = 30, ritade = 0, vill = 1, trasig = false; // 30 ms var redan på väg till kortet
  performance.now = () => nu;
  try {
    const kostnad = skapaKostnad({
      gl: () => ({ ...kortet(RTX), readPixels() { if (trasig) throw new Error("nej"); nu += vantar; vantar = 0; } }),
      vill: () => vill,
    });
    const rita = () => { ritade++; vantar += 8; }; // ritanropet återvänder direkt, arbetet görs sedan
    kostnad.rita(rita);
    assert.deepEqual([kostnad.ms(), ritade], [8, 1]);
    vill = 3;
    kostnad.rita(rita);
    assert.deepEqual([kostnad.ms(), ritade], [24, 4], "ett prov på en större bild");
    vill = 0;
    kostnad.rita(rita);
    assert.deepEqual([kostnad.ms(), ritade], [NaN, 5], "ingen väntan när inget mäts");
    vill = 1;
    trasig = true;
    kostnad.rita(rita);
    assert.deepEqual([kostnad.ms(), ritade], [NaN, 6], "bilden ritas ändå");
    trasig = false;
    kostnad.rita(rita);
    vantar = 0;
    kostnad.rita(() => {});
    assert.ok(Number.isNaN(kostnad.ms()), "klockan står still");
    assert.throws(() => kostnad.rita(() => { throw new Error("scenen"); }), /scenen/, "fel i spelet göms inte");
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
function provduk(namn = RTX) {
  const r = { bilder: 0, slappt: 0, tom: false, last: 0 };
  const grund = renderare(r);
  return Object.assign(r, { renderare: () => ({
    ...grund,
    getContext: () => ({ ...kortet(namn), readPixels() { r.last++; for (const s = performance.now(); performance.now() - s < 0.01;); } }),
    setDrawingBufferSize(...a) { grund.setDrawingBufferSize(...a); r.tom = true; },
    render(...a) { grund.render(...a); r.tom = false; },
  }) });
}

/** De två spelen på ett visst kort. spela(s) kör dem i 60 bilder/s. */
function spelen(namn) {
  const h = provduk(namn), g = provduk(namn);
  const scen = skapaHopp({ T, bilder: bilder(), biomen: BIOM, skapaRenderare: h.renderare });
  scen.storlek({ bredd: 1656, hojd: 953, topp: 120 });
  scen.start({ biom: 0, flagga: false });
  scen.nyFraga({ antal: 4, biom: 0, varv: 1 });
  const world = { start: { x: 100, y: 100 }, stations: [], goal: { x: 200, y: 200 }, blockedAt: () => false };
  const gruvan = skapaGruvan({ T, bilder: bilder(), world, progressIcon: "", goal: 10, skapaRenderare: g.renderare });
  Object.defineProperties(gruvan.stage, { clientWidth: { value: 1656 }, clientHeight: { value: 953 } });
  gruvan.bevaka(() => assert.fail("2D"));
  gruvan.begin();
  let i = 0;
  return {
    h, g,
    spela(s) {
      for (const slut = i + s * 60; i < slut;) {
        const nu = (++i * 1000) / 60;
        scen.ruta(1 / 60, nu);
        gruvan.frame(world.start, 1 / 60, { nu });
        assert.deepEqual([h.tom, g.tom], [false, false]);
      }
    },
    stada() { scen.stada(); gruvan.teardown(); },
  };
}

test("Havshoppet och Gruvan på ett starkt kort: full skärpa inom två sekunder, och duken är aldrig tom", () => {
  const { h, g, spela, stada } = spelen(RTX);
  spela(2);
  assert.deepEqual([h.faktor, h.yta, g.faktor, g.yta], [1, [1656, 953], 1, [1656, 953]]);
  stada();
});

test("Havshoppet och Gruvan på ett okänt kort: inget mäts, inget ritas extra, och stegen når full skärpa", () => {
  const { h, g, spela, stada } = spelen(INTEL);
  const forr = [h.bilder, g.bilder];
  spela(3);
  assert.ok(h.faktor < 0.6 && g.faktor < 0.6, "inget hopp");
  assert.deepEqual([h.bilder - forr[0], g.bilder - forr[1]], [180, 180]);
  spela(17);
  assert.deepEqual([h.faktor, g.faktor, h.last, g.last], [1, 1, 0, 0]);
  stada();
});
