// ============================================================================
// Skarp figur i 3D-spelen (#978): måttet som argument med luften och verktyget i samma
// skala, standardmåttet oförändrat, och bilderna läses skarpare av grafikkortet.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { createImageWorld } from "../src/adventure/world.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { laddaScen } from "../src/adventure/tre/scen-tre.js";
import { laddaScener } from "../src/hopp/hopp-ladda.js";
import { BILD_BREDD, BILD_HOJD, skapaAvatarBilder } from "../src/tre/avatar-bild.js";
import { byggFigur } from "../src/tre/figur.js";
import { FIGUR_BREDD, LUFT, laddaFigurBilder } from "../src/tre/figur-bild.js";
import { slappAllt } from "../src/tre/geometri.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const VERKTYG = '<svg viewBox="0 0 100 100"><path d="M0 0"/></svg>';
const RAD = "texture2D( map, vMapUv )";
let T, rig, forrImage, ritade;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  ritade = [];
  forrImage = globalThis.Image;
  globalThis.Image = class {
    set src(url) { ritade.push(decodeURIComponent(url.slice(url.indexOf(",") + 1))); queueMicrotask(() => this.onload()); }
  };
});
afterEach(() => { globalThis.Image = forrImage; rig.stada(); });

const matt = (c) => [c.width, c.height];
const ladda = (o) => laddaFigurBilder({ avatarId: "fox", avatarItems: ["keps", "svard"], verktyg: VERKTYG, ...o });
const utanVerktyg = (o) => ladda({ avatarItems: ["keps"], verktyg: null, ...o });

test("standardmåttet är oförändrat: 256 × 308 med 24 px luft, verktyget 192", async () => {
  assert.deepEqual([BILD_BREDD, BILD_HOJD, LUFT], [256, 308, 24]);
  const b = await ladda();
  assert.deepEqual([matt(b.fram), matt(b.bak), matt(b.verktyg)], [[304, 356], [304, 356], [192, 192]]);
  assert.deepEqual(matt(skapaAvatarBilder({}).bild("elev")), [256, 308], "Kurragömma");
});

test("bredd: figuren, luften och verktyget växer i samma skala, åt alla håll", async () => {
  for (const bredd of [FIGUR_BREDD, 768]) {
    const s = bredd / BILD_BREDD, sida = [304 * s, 356 * s];
    ritade = [];
    const b = await ladda({ bredd });
    for (const c of [b.fram, b.bak]) assert.deepEqual(matt(c), sida);
    assert.deepEqual(matt(b.verktyg), [192 * s, 192 * s]);
    assert.ok(ritade.some((svg) => svg.includes(`width="${192 * s}" height="${192 * s}"`)), "verktyget ritas i måttet, inte förstorat");
    const figurer = ritade.filter((svg) => svg.includes("foreignObject"));
    assert.equal(figurer.length, 4, "fram och bak, med och utan saken");
    for (const svg of figurer) assert.ok(svg.includes(`font-size:${bredd}px`) && svg.includes(`margin:${24 * s}px`));
  }
});

test("silhuetten har samma mått som figuren", async () => {
  globalThis.Image = class { set src(_) { /* blir aldrig klar */ } };
  const b = await utanVerktyg({ bredd: FIGUR_BREDD, gransMs: 60 });
  assert.equal(b.fram, b.bak);
  assert.deepEqual(matt(b.fram), [608, 712]);
});

test("båda 3D-spelen ber om det större måttet", async () => {
  let fick;
  await laddaScener({ avatarId: "fox" }, { webgl: () => false, figurBilder: async (o) => { fick = o; return bilder(); } });
  assert.equal(fick.bredd, FIGUR_BREDD);

  const skapa = await laddaScen({ avatarId: "fox", avatarItems: ["keps"] });
  const world = createImageWorld(gruvanTheme);
  const scen = skapa({ world, progressIcon: "", goal: 1, skapaRenderare: () => renderare({ bilder: 0, slappt: 0 }) });
  const { sidor, verktyg } = scen.tre.figur;
  for (const m of [sidor.fram, sidor.bak]) assert.deepEqual(matt(m.material.map.image), [608, 712]);
  assert.deepEqual(matt(verktyg.material.map.image), [384, 384]);
  scen.teardown();
});

const delar = () => {
  const b = { ...bilder(), handsak: { fram: document.createElement("canvas"), bak: document.createElement("canvas") } };
  const f = byggFigur(T, { bilder: b, lugnt: true });
  return { f, skyltar: [f.sidor.fram, f.sidor.bak, f.handsak.fram, f.handsak.bak, f.verktyg] };
};
const program = (mat, kod) => { const p = { fragmentShader: kod }; mat.onBeforeCompile(p); return p.fragmentShader; };

test("fram, bak, saken i handen och verktyget läses skarpare än grafikkortet väljer själv", () => {
  assert.ok(T.ShaderChunk.map_fragment.includes(RAD), "raden finns i vår version av three");
  const { fragmentShader } = T.ShaderLib.basic;
  for (const { material } of delar().skyltar) {
    const kod = program(material, fragmentShader);
    assert.match(kod, /texture2D\( map, vMapUv, -0\.75 \)/);
    assert.ok(!kod.includes(RAD) && !kod.includes("#include <map_fragment>"));
    assert.ok(kod.includes("#include <alphatest_fragment>"), "resten av programmet är kvar");
  }
});

test("bilden laddas upp som canvasen har den, och ritas rättvänd med alfan redan inräknad", () => {
  for (const { material: m } of delar().skyltar) {
    assert.deepEqual([m.map.premultiplyAlpha, m.blending, m.blendSrc, m.blendDst], [true, T.CustomBlending, T.OneFactor, T.OneMinusSrcAlphaFactor]);
    assert.equal(m.premultipliedAlpha, false, "annars räknas alfan in två gånger");
    assert.equal(m.fog, false, "dimman läggs på före blandningen och skulle synas i det genomskinliga");
    m.map.updateMatrix();
    const uv = new T.Vector2(0.25, 1).applyMatrix3(m.map.matrix);
    assert.deepEqual([m.map.flipY, uv.x, uv.y], [false, 0.25, 0], "huvudet, bildens första rad, är överst");
  }
});

test("har three bytt namn på raden ritas figuren som vanligt", () => {
  const annan = "vec4 farg = texture( bild, uv );";
  const T2 = { ...T, ShaderChunk: { ...T.ShaderChunk, map_fragment: annan } };
  const f = byggFigur(T2, { bilder: bilder(), lugnt: true });
  assert.equal(program(f.sidor.bak.material, "a\n#include <map_fragment>\nb"), `a\n${annan}\nb`);
  assert.equal(program(f.sidor.bak.material, "helt annat program"), "helt annat program");
});

test("alla figurens texturer släpps när spelet stängs", () => {
  const { f, skyltar } = delar();
  const slappta = new Set();
  const texturer = [...skyltar, f.skugga].map((m) => m.material.map);
  texturer.forEach((t, i) => t.addEventListener("dispose", () => slappta.add(i)));
  slappAllt(f.grupp);
  assert.equal(slappta.size, 6);
});
