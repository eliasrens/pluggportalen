// ============================================================================
// Pluggporten – äventyret i 3D: gruvan-plan.js  (#957)
// ----------------------------------------------------------------------------
// VAR allt står i 3D-Gruvan: stenblock, räls, stöttor, lyktor och svampar. Ren
// matte i VÄRLDSPIXLAR ur samma geometri som kollisionen (gruvan-map.js), med
// seedad slump → gruvan ser likadan ut varje gång. three.js-delen är gruvan-varld.js.
// ============================================================================

import { CHAMBERS, CORRIDORS, END_ROOM, GOAL_AT, START_AT, WORLD, SPAWN_CANDIDATES, grottDjup } from "../themes/gruvan-map.js";
import { LANTERNS, MUSHROOMS, rng } from "../themes/gruvan-scen-svg.js";

const START = { x: START_AT.x * WORLD.w, y: START_AT.y * WORLD.h };
const MAL = { x: GOAL_AT.x * WORLD.w, y: GOAL_AT.y * WORLD.h };
const KRISTALLPLATSER = SPAWN_CANDIDATES.map((p) => ({ x: p.x * WORLD.w, y: p.y * WORLD.h }));

// --- Berget -----------------------------------------------------------------
export const BLOCK_MIN_UT = 38; // blockens mitt ligger minst så här långt utanför kanten
const FRAMRAD_UT = 40;
const FRAMRAD_STEG = 46;
const BAK_FRAN = 78;
const BAK_TILL = 165;
const BAK_STEG = 48;

/** Punkter längs grottans kant, `ut` px utanför och ungefär `steg` px isär. */
function langsKanten(ut, steg) {
  const pts = [];
  const lagg = (x, y) => {
    if (grottDjup(x, y) > -ut + 0.5) return; // inne i eller för nära en annan del av grottan
    if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < steg * 0.7)) return;
    pts.push({ x, y });
  };
  for (const c of CHAMBERS) {
    const n = Math.ceil((2 * Math.PI * (c.r + ut)) / steg);
    for (let i = 0; i < n; i++) {
      const v = (i / n) * 2 * Math.PI;
      lagg(c.x + Math.cos(v) * (c.r + ut), c.y + Math.sin(v) * (c.r + ut));
    }
  }
  for (const s of CORRIDORS) {
    const l = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
    const ux = (s.b.x - s.a.x) / l, uy = (s.b.y - s.a.y) / l;
    for (let t = 0; t <= l; t += steg / 3)
      for (const sida of [-1, 1])
        lagg(s.a.x + ux * t - uy * sida * (s.r + ut), s.a.y + uy * t + ux * sida * (s.r + ut));
  }
  return pts;
}

/**
 * Stenblocken {x, y, r, h, vrid, ton}: mitt och radie i px, höjd i px, vridning runt
 * lodrät axel och ljushet. Radien är aldrig större än avståndet till kanten, så
 * inget block når in över golvet hur det än vrids.
 */
export function stenblock() {
  const slump = rng(957);
  const block = [];
  const lagg = (x, y, r, h) => {
    const ut = -grottDjup(x, y);
    if (ut < BLOCK_MIN_UT) return;
    block.push({ x, y, r: Math.min(r, ut), h, vrid: slump() * Math.PI * 2, ton: 0.82 + slump() * 0.36 });
  };
  // Framraden följer kanten tätt och är lägre, så att golvet syns från kameran.
  for (const p of langsKanten(FRAMRAD_UT, FRAMRAD_STEG)) lagg(p.x, p.y, 36 + slump() * 4, 58 + slump() * 34);
  for (let x = -BAK_TILL; x < WORLD.w + BAK_TILL; x += BAK_STEG)
    for (let y = -BAK_TILL; y < WORLD.h + BAK_TILL; y += BAK_STEG) {
      const px = x + (slump() - 0.5) * 16, py = y + (slump() - 0.5) * 16;
      const ut = -grottDjup(px, py);
      if (ut >= BAK_FRAN && ut <= BAK_TILL) lagg(px, py, 36 + slump() * 12, 84 + slump() * 52);
    }
  return block;
}

// --- Rälsen -----------------------------------------------------------------
// Rälsen går genom huvudgångarna, bredvid mittlinjen: kristallerna står i mitten.
const RALS_SIDA = 46;
export const SLIPER_BREDD = 34;
const HUVUDGANGAR = CORRIDORS.slice(0, 8);

/** Rälsens mittlinje som täta punkter {x, y, vinkel} från starten till slutkammaren. */
export function rals(steg = 14) {
  const mitt = [HUVUDGANGAR[0].a, ...HUVUDGANGAR.map((g) => g.b)];
  const rikt = HUVUDGANGAR.map((g) => {
    const l = Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y);
    return { x: (g.b.x - g.a.x) / l, y: (g.b.y - g.a.y) / l };
  });
  const ra = [];
  rikt.forEach((d, i) => {
    const l = Math.hypot(mitt[i + 1].x - mitt[i].x, mitt[i + 1].y - mitt[i].y);
    const n = { x: -d.y, y: d.x };
    const fran = i ? 70 : 0;
    ra.push({ a: punkt(mitt[i], d, n, fran), b: punkt(mitt[i], d, n, l - 70), d });
  });
  const ut = [];
  const lagg = (x, y, c) => {
    // Aldrig närmare kammarens mitt än på raksträckorna: där kan en kristall stå.
    const d = c ? Math.hypot(x - c.x, y - c.y) : RALS_SIDA;
    const k = d < RALS_SIDA ? RALS_SIDA / d : 1;
    ut.push(k > 1 ? { x: c.x + (x - c.x) * k, y: c.y + (y - c.y) * k } : { x, y });
  };
  ra.forEach((s, i) => {
    lagg(s.a.x, s.a.y);
    lagg(s.b.x, s.b.y);
    const nasta = ra[i + 1];
    if (!nasta) return;
    // Hermite-kurva mellan raksträckorna: mjuk sväng förbi kammarens mitt.
    const L = Math.hypot(nasta.a.x - s.b.x, nasta.a.y - s.b.y) * 1.15;
    for (let k = 1; k < 12; k++) {
      const t = k / 12, t2 = t * t, t3 = t2 * t;
      const h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
      lagg(
        h0 * s.b.x + h1 * L * s.d.x + h2 * nasta.a.x + h3 * L * nasta.d.x,
        h0 * s.b.y + h1 * L * s.d.y + h2 * nasta.a.y + h3 * L * nasta.d.y,
        mitt[i + 1],
      );
    }
  });
  return jamnaSteg(ut, steg);
}
function punkt(p, d, n, langs) {
  return { x: p.x + d.x * langs + n.x * RALS_SIDA, y: p.y + d.y * langs + n.y * RALS_SIDA };
}

/** Dela en bruten linje i lika långa steg {x, y, vinkel}. */
function jamnaSteg(pts, steg) {
  const ut = [];
  let kvar = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    const vinkel = Math.atan2(b.y - a.y, b.x - a.x);
    let t = kvar;
    for (; t < l; t += steg) ut.push({ x: a.x + ((b.x - a.x) * t) / l, y: a.y + ((b.y - a.y) * t) / l, vinkel });
    kvar = t - l;
  }
  return ut;
}

// --- Stöttor ----------------------------------------------------------------
/** En trästötta per gång: {x, y, vinkel, bredd}. Stolparna står i gångens kanter. */
export function stottor() {
  return CORRIDORS.map((g) => {
    const l = Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y);
    const ux = (g.b.x - g.a.x) / l, uy = (g.b.y - g.a.y) / l;
    let bast = null;
    for (let t = 0; t <= l; t += 2) {
      const x = g.a.x + ux * t, y = g.a.y + uy * t;
      // Hur långt in i grottan den stolpe som står längst in hamnar (0 = i kanten).
      const inne = Math.max(...[-1, 1].map((s) => grottDjup(x - uy * s * g.r, y + ux * s * g.r)));
      // Bjälken ska inte hänga över en kristall.
      const nara = KRISTALLPLATSER.some((k) => Math.hypot(k.x - x, k.y - y) < 36);
      const poang = Math.max(0, inne - 1) * 100 + Math.abs(t - l * 0.5) + (nara ? 50 : 0);
      if (!bast || poang < bast.poang) bast = { x, y, vinkel: Math.atan2(uy, ux), bredd: g.r * 2, inne, poang };
    }
    return bast;
  })
    .filter((s) => s.inne <= 1)
    .map(({ x, y, vinkel, bredd }) => ({ x, y, vinkel, bredd }));
}

// --- Lyktor och svampar -----------------------------------------------------
/** Flytta en punkt till djupet `djup` px från grottans kant (längs kortaste vägen). */
function tillKanten({ x, y }, djup) {
  for (let i = 0; i < 40; i++) {
    const d = grottDjup(x, y);
    if (Math.abs(d - djup) < 0.5) break;
    const gx = grottDjup(x + 1, y) - grottDjup(x - 1, y), gy = grottDjup(x, y + 1) - grottDjup(x, y - 1);
    const l = Math.hypot(gx, gy) || 1;
    x -= (gx / l) * (d - djup) * 0.8;
    y -= (gy / l) * (d - djup) * 0.8;
  }
  return { x, y };
}

/** Lyktorna: 2D-kartans, flyttade till väggen, plus en vid starten och två i slutkammaren. */
export function lyktor() {
  return [
    ...LANTERNS,
    { x: START.x, y: START.y - 120 },
    { x: END_ROOM.x - 60, y: END_ROOM.y + 190 },
    { x: 610, y: 790 },
    { x: 1800, y: 800 },
    { x: 1000, y: 70 },
    { x: 1465, y: 80 },
  ].map((p) => tillKanten(p, 8));
}

/** Svampklungor vid väggarna: {x, y, s, vrid} per svamp (s = storlek). */
export function svampar() {
  const slump = rng(224);
  const klungor = [...MUSHROOMS, { x: 400, y: 200 }, { x: 1900, y: 330 }, { x: 1530, y: 460 }, { x: 260, y: 610 }];
  return klungor.flatMap((k) => {
    const bas = tillKanten(k, 14);
    return [1, 0.7, 0.55].map((s, i) => ({
      ...tillKanten({ x: bas.x + (i - 1) * 20 + slump() * 6, y: bas.y + (slump() - 0.5) * 12 }, 9 + slump() * 8),
      s: s * (0.9 + slump() * 0.2),
      vrid: slump() * Math.PI * 2,
    }));
  });
}

export { START, MAL };
