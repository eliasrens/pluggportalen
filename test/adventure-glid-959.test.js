// ============================================================================
// Figuren glider längs sneda väggar i 3D (#959, fynd 1): glidSteg i movement.js mot
// Gruvans riktiga geometri och kristaller, och genom motorn på de två platser där
// testaren fastnade. 2D går fortfarande med moveStep, även efter ett byte från 3D.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { glidSteg, moveStep } from "../src/adventure/movement.js";
import { createImageWorld } from "../src/adventure/world.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { SPAWN_CANDIDATES, WORLD, grottDjup } from "../src/adventure/themes/gruvan-map.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { KRISTALL_RADIE, VAGG_MARGINAL, skapaHinder } from "../src/adventure/tre/hinder.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { tillVarld } from "../src/adventure/tre/skala.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const rymd = createImageWorld(gruvanTheme);
const GRAD = Math.PI / 180;
const KRISTALLER = SPAWN_CANDIDATES.map((p) => ({ x: p.x * WORLD.w, y: p.y * WORLD.h, r: KRISTALL_RADIE }));
const ivag = (x, y) => rymd.blockedAt(x, y) || grottDjup(x, y) < VAGG_MARGINAL;

/** Håll riktningen v från p i `sek` sekunder, med 3D-scenens kollision och alla 18 kristaller. */
function ga(steg, p, v, { sek = 1.4, fps = 60 } = {}) {
  let pos = { ...p };
  const blockedAt = skapaHinder({ blockedAt: ivag, pos: () => pos, hinder: () => KRISTALLER });
  const dir = { x: Math.cos(v), y: Math.sin(v) };
  const ut = { vag: 0, sidbyten: 0, bakat: 0, sparrad: 0 };
  let sida = 0;
  for (let i = 0; i < sek * fps; i++) {
    const s = steg(pos, dir, { speed: rymd.speed, dt: 1 / fps, blockedAt, margin: rymd.margin, maxX: rymd.maxX, maxY: rymd.maxY });
    const dx = s.x - pos.x, dy = s.y - pos.y, at = dir.x * dy - dir.y * dx;
    if (s.moving && blockedAt(s.x, s.y)) ut.sparrad++;
    if (dx * dir.x + dy * dir.y < -1e-9) ut.bakat++;
    if (Math.abs(at) > 0.1) {
      if (sida && Math.sign(at) !== sida) ut.sidbyten++;
      sida = Math.sign(at);
    }
    ut.vag += Math.hypot(dx, dy);
    pos = { x: s.x, y: s.y };
  }
  return ut;
}

/** 600 fasta platser intill väggen, med hållet rakt in i berget. */
const PLATSER = (() => {
  const slump = rng(959), ut = [];
  while (ut.length < 600) {
    const x = slump() * WORLD.w, y = slump() * WORLD.h, d = grottDjup(x, y);
    if (d < VAGG_MARGINAL || d > VAGG_MARGINAL + 2 || KRISTALLER.some((k) => Math.hypot(x - k.x, y - k.y) < k.r)) continue;
    const lut = (dx, dy) => grottDjup(x - dx, y - dy) - grottDjup(x + dx, y + dy);
    ut.push({ x, y, in: Math.atan2(lut(0, 0.5), lut(0.5, 0)) });
  }
  return ut;
})();
/** Hållet `grader` in mot väggen, varannan gång åt vardera hållet. */
const snett = (p, i, grader) => p.in + (i % 2 ? 1 : -1) * (90 - grader) * GRAD;
const tvarstopp = (steg, grader, fps) => PLATSER.filter((p, i) => ga(steg, p, snett(p, i, grader), { sek: 0.4, fps }).vag < 5).length / PLATSER.length;

test("snett mot väggen, 15 och 45 grader: aldrig tvärstopp, i någon bildtakt", (t) => {
  for (const fps of [60, 30, 20]) for (const grader of [15, 45]) {
    const fore = tvarstopp(moveStep, grader, fps), efter = tvarstopp(glidSteg, grader, fps);
    t.diagnostic(`${fps} bilder/s, ${grader} grader: tvärstopp ${(fore * 100).toFixed(1)} % → ${(efter * 100).toFixed(1)} %`);
    assert.equal(efter, 0);
  }
  assert.ok(tvarstopp(moveStep, 45, 60) > 0.3, "testet har tänder");
});

test("rakt in i väggen stannar figuren", () => {
  assert.ok(tvarstopp(glidSteg, 90, 60) > 0.9);
});

test("aldrig på en spärrad plats, aldrig bakåt och ingen skakning, vid väggar och kristaller", () => {
  const slump = rng(1);
  const fall = PLATSER.flatMap((p, i) => [15, 45, 70, 85].map((g) => [p, snett(p, i, g)]));
  for (let i = 0; i < 1800; i++) { // mot kristallerna, från alla håll
    const k = KRISTALLER[i % 18], a = slump() * 2 * Math.PI;
    const p = { x: k.x + Math.cos(a) * 50, y: k.y + Math.sin(a) * 50 };
    if (!ivag(p.x, p.y)) fall.push([p, a + Math.PI + (slump() - 0.5) * 2]);
  }
  for (const fps of [60, 20]) for (const [p, v] of fall) {
    const r = ga(glidSteg, p, v, { fps });
    const var_ = `${p.x | 0},${p.y | 0} riktning ${v.toFixed(2)}, ${fps} bilder/s`;
    assert.equal(r.sparrad, 0, var_);
    assert.equal(r.bakat, 0, var_);
    assert.ok(r.sidbyten <= 2, `${var_}: ${r.sidbyten} sidbyten`);
  }
});

test("på fri mark är steget exakt samma som moveStep", () => {
  const o = { speed: 200, dt: 0.02, blockedAt: () => false, margin: 5, maxX: 400, maxY: 300 };
  for (const pos of [{ x: 200, y: 150 }, { x: 6, y: 294 }]) for (const dir of [{ x: 1, y: 0 }, { x: -3, y: 4 }, { x: 0, y: 0 }]) {
    const a = glidSteg(pos, dir, o), b = moveStep(pos, dir, o);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9);
    assert.deepEqual([a.moving, a.facingLeft], [b.moving, b.facingLeft]);
  }
});

// --- Genom motorn ---------------------------------------------------------------------

let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => { rig = await skapaRigg(); duk(rig.doc); });
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

/** Gruvan med starten på p. Kristallerna står i slutkammaren, ur vägen. */
function starta(p, { tre = true } = {}) {
  let scen = null;
  const theme = Object.create(gruvanTheme, {
    startAt: { value: { x: p.x / WORLD.w, y: p.y / WORLD.h } },
    stationsAt: { value: Array.from({ length: 10 }, () => ({ x: 2300 / WORLD.w, y: 0.5 })) },
  });
  const createScene = tre ? (o) => (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), ...o })) : undefined;
  rig.starta({ theme, createScene });
  rig.tryckStarta();
  return scen;
}
const i2d = () => { const s = rig.mount.querySelector(".adventure-player").style; return { x: parseFloat(s.left), y: parseFloat(s.top) }; };

test("de två platserna där testaren fastnade: pil upp går framåt och riktningen ändras inte", () => {
  for (const [x, y, riktning] of [[1495, 483, 0.18], [1036, 241, 1.52]]) {
    const scen = starta({ x, y });
    const { figur, styrning } = scen.tre;
    rig.steg = 1000 / 60;
    rig.ruta(2);
    scen.styr({ x: 1, y: 0 }, riktning / 2.4); // SVANG_FART
    const fore = styrning.riktning;
    assert.ok(Math.abs(fore - riktning) < 1e-9);
    rig.ruta(60); // kameran hinner bakom figuren
    rig.tangent("ArrowUp");
    rig.ruta(84);
    rig.tangent("ArrowUp", "keyup");
    const p = tillVarld(figur.kropp.position);
    assert.ok(Math.hypot(p.x - x, p.y - y) > 150, `${x},${y}: kom ${Math.hypot(p.x - x, p.y - y).toFixed(0)} px`);
    assert.equal(styrning.riktning, fore);
    rig.spel.destroy();
  }
});

test("2D går precis som förut vid sneda väggar, från start och efter ett byte från 3D", () => {
  const o = { speed: rymd.speed, dt: 0.04, blockedAt: rymd.blockedAt, margin: rymd.margin, maxX: rymd.maxX, maxY: rymd.maxY };
  const dir = { x: 1, y: 1 };
  // Platser där moveStep står still på diagonalen men glidSteg hade gått vidare.
  const slump = rng(2), platser = [];
  while (platser.length < 5) {
    const p = { x: Math.round(slump() * WORLD.w), y: Math.round(slump() * WORLD.h) };
    if (grottDjup(p.x, p.y) > VAGG_MARGINAL + 1 && grottDjup(p.x, p.y) < 40 && !moveStep(kor(moveStep, p, 20), dir, o).moving && avst(kor(moveStep, p, 40), kor(glidSteg, p, 40)) > 20) platser.push(p);
  }
  function kor(steg, p, n) { let q = p; for (let i = 0; i < n; i++) q = steg(q, dir, o); return q; }
  function avst(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  for (const p of platser) for (const tre of [false, true]) {
    rig.steg = 40;
    starta(p, { tre });
    rig.ruta(2);
    if (tre) rig.spel.bytTill2d();
    rig.tangent("ArrowRight");
    rig.tangent("ArrowDown");
    rig.ruta(40);
    rig.tangent("ArrowRight", "keyup");
    rig.tangent("ArrowDown", "keyup");
    assert.ok(avst(i2d(), kor(moveStep, p, 40)) < 1e-6, `${p.x},${p.y} ${tre ? "efter byte" : "från start"}`);
    rig.spel.destroy();
  }
});
