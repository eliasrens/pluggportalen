// ============================================================================
// 3D-Gruvans värld (#957): omräkningen, grottDjup, var allt står, att man alltid
// kommer fram till de 18 kristallplatserna och målet. Ren matte, inget three.
// Scenen testas i adventure-tre-scen.test.js.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAMBERS, CORRIDORS, SPAWN_CANDIDATES, WORLD, grottDjup, insideCave } from "../src/adventure/themes/gruvan-map.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { createImageWorld } from "../src/adventure/world.js";
import { moveStep } from "../src/adventure/movement.js";
import { PX_PER_ENHET, enheter, till3d, tillVarld } from "../src/adventure/tre/skala.js";
import { BLOCK_MIN_UT, SLIPER_BREDD, lyktor, rals, stenblock, stottor, svampar } from "../src/adventure/tre/gruvan-plan.js";
import { JATTE_RADIE, KRISTALL_RADIE, VAGG_MARGINAL, skapaHinder } from "../src/adventure/tre/hinder.js";

const PLATSER = SPAWN_CANDIDATES.map((p) => ({ x: p.x * WORLD.w, y: p.y * WORLD.h }));
const rymd = createImageWorld(gruvanTheme);

// --- Omräkningen och grottDjup ---------------------------------------------------

test("40 px = 1 enhet, x → x och y → z, fram och tillbaka", () => {
  assert.equal(PX_PER_ENHET, 40);
  assert.equal(enheter(60), 1.5);
  assert.deepEqual(till3d({ x: 2400, y: 1000 }), { x: 60, z: 25 });
  assert.deepEqual(tillVarld(till3d({ x: 175, y: 500 })), { x: 175, y: 500 });
});

/** insideCave så som den såg ut före #957. */
function foreAndringen(x, y) {
  if (CHAMBERS.some((c) => (x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) <= c.r * c.r)) return true;
  return CORRIDORS.some(({ a, b, r }) => {
    const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
    const ex = x - (a.x + t * dx), ey = y - (a.y + t * dy);
    return ex * ex + ey * ey <= r * r;
  });
}

test("insideCave ger samma svar som före ändringen, och grottDjup har samma kant", () => {
  let inne = 0;
  for (let x = -100; x <= WORLD.w + 100; x += 5)
    for (let y = -100; y <= WORLD.h + 100; y += 5) {
      const svar = insideCave(x, y);
      assert.equal(svar, foreAndringen(x, y), `${x},${y}`);
      const d = grottDjup(x, y);
      if (Math.abs(d) > 1e-6) assert.equal(d > 0, svar, `${x},${y}: djup ${d}`);
      if (svar) inne++;
    }
  assert.ok(inne > 10000);
});

test("grottDjup är avståndet i px: radien i mitten, 0 i kanten, negativt i berget", () => {
  assert.equal(grottDjup(160, 500), 150);
  assert.ok(Math.abs(grottDjup(2160, 285)) < 1e-9);
  assert.ok(Math.abs(grottDjup(2160, 245) + 40) < 1e-9);
});

// --- Berget -----------------------------------------------------------------------

test("inget block sticker in över golvet, och mitten är minst 38 px utanför kanten", () => {
  const block = stenblock();
  assert.ok(block.length > 300);
  for (const b of block) {
    assert.ok(-grottDjup(b.x, b.y) >= BLOCK_MIN_UT && BLOCK_MIN_UT >= 38);
    for (let i = 0; i < 24; i++) {
      const v = (i / 24) * Math.PI * 2;
      const d = grottDjup(b.x + Math.cos(v) * b.r, b.y + Math.sin(v) * b.r);
      assert.ok(d <= 1e-6, `block ${b.x | 0},${b.y | 0} når ${d.toFixed(1)} px in`);
    }
  }
});

// Den största luckan är en trång kil där två gångar möts (~33 px, och figuren är 50 px bred).
test("berget är tätt: från varje punkt på kanten är det nära till ett block", () => {
  const block = stenblock();
  for (let x = 0; x <= WORLD.w; x += 6)
    for (let y = 0; y <= WORLD.h; y += 6) {
      const d = grottDjup(x, y);
      if (d > 0 || d < -6) continue;
      const lucka = Math.min(...block.map((b) => Math.hypot(b.x - x, b.y - y) - b.r));
      assert.ok(lucka < 36, `lucka på ${lucka.toFixed(0)} px vid ${x},${y}`);
    }
});

test("gruvan ser likadan ut varje gång", () => {
  for (const f of [stenblock, rals, stottor, lyktor, svampar]) assert.deepEqual(f(), f());
});

// --- Pyntet -------------------------------------------------------------------------

test("rälsen går hela vägen på golvet och aldrig genom en kristall", () => {
  const r = rals();
  for (const p of r) {
    assert.ok(grottDjup(p.x, p.y) > SLIPER_BREDD / 2);
    for (const k of PLATSER) assert.ok(Math.hypot(p.x - k.x, p.y - k.y) > SLIPER_BREDD / 2 + 22);
  }
  for (let i = 1; i < r.length; i++) assert.ok(Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y) < 15, "inget hopp");
  assert.ok(grottDjup(r[0].x, r[0].y) > 90 && r.at(-1).x > 2050);
});

test("stolpar, lyktor och svampar står i kanten, inte i vägen", () => {
  const s = stottor();
  assert.ok(s.length >= 10);
  for (const { x, y, vinkel, bredd } of s)
    for (const sida of [-1, 1]) {
      const d = grottDjup(x - Math.sin(vinkel) * sida * (bredd / 2), y + Math.cos(vinkel) * sida * (bredd / 2));
      assert.ok(d <= 1.01, `stolpe ${d.toFixed(1)} px in`);
    }
  for (const p of [...lyktor(), ...svampar()]) {
    const d = grottDjup(p.x, p.y);
    assert.ok(d > 0 && d < 22);
  }
});

// --- Framkomligheten ------------------------------------------------------------------

/** Rutor (4 px) man når från starten med ALLA hinder på plats och `marginal` px till väggen. */
function nabart(hinder, marginal) {
  const R = 4, nyckel = (i, j) => i * 1000 + j;
  const fri = (i, j) => grottDjup(i * R, j * R) >= marginal && hinder.every((h) => Math.hypot(i * R - h.x, j * R - h.y) >= h.r);
  const start = [Math.round(rymd.start.x / R), Math.round(rymd.start.y / R)];
  assert.ok(fri(...start), "starten är fri");
  const sedda = new Map([[nyckel(...start), start]]);
  for (const [i, j] of sedda.values())
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]])
      if (!sedda.has(nyckel(a, b)) && fri(a, b)) sedda.set(nyckel(a, b), [a, b]);
  return [...sedda.values()].map(([i, j]) => ({ x: i * R, y: j * R }));
}

test("alla 18 platser och målet går att nå fast alla 18 kristaller står i vägen", () => {
  const hinder = [...PLATSER.map((p) => ({ ...p, r: KRISTALL_RADIE })), { ...rymd.goal, r: JATTE_RADIE }];
  // Samma marginal till väggen som scenens kollision: figuren har bredd.
  const punkter = nabart(hinder, VAGG_MARGINAL);
  for (const m of [...PLATSER, rymd.goal]) {
    const d = Math.min(...punkter.map((p) => rymd.reach(p, m)));
    assert.ok(d <= rymd.interactRadius, `${m.x | 0},${m.y | 0}: närmast ${d.toFixed(0)} px`);
  }
});

test("man stoppas av en kristall men fastnar aldrig, vare sig bredvid den eller vid starten", () => {
  const hinder = PLATSER.map((p) => ({ ...p, r: KRISTALL_RADIE }));
  let pos = null;
  const blockedAt = skapaHinder({ blockedAt: rymd.blockedAt, pos: () => pos, hinder: () => hinder });
  const steg = (dir) => moveStep(pos, dir, { speed: rymd.speed, dt: 0.02, blockedAt, margin: rymd.margin, maxX: rymd.maxX, maxY: rymd.maxY });
  const hall = Array.from({ length: 8 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 4), y: Math.sin((i * Math.PI) / 4) }));

  for (const k of PLATSER) {
    pos = { x: k.x - 60, y: k.y };
    for (let i = 0; i < 200; i++) pos = steg({ x: 1, y: 0 });
    assert.ok(Math.hypot(pos.x - k.x, pos.y - k.y) >= KRISTALL_RADIE - 1e-9, "inte rakt igenom");
    for (let r = 4; r <= KRISTALL_RADIE + 6; r += 6)
      for (let v = 0; v < 6.28; v += 0.4) {
        pos = { x: k.x + Math.cos(v) * r, y: k.y + Math.sin(v) * r };
        assert.ok(hall.some((h) => steg(h).moving), `fast vid ${pos.x | 0},${pos.y | 0}`);
      }
  }
  pos = rymd.start;
  for (const h of hall) assert.ok(steg(h).moving, "fri åt alla håll från starten");
});
