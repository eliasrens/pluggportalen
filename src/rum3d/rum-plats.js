// ============================================================================
// Rummet i 3D (#1010): var något står i rummet. Ren geometri, inga importer utom talen.
//
//   fonsterLage(rum)  → { borta, plats | null, fran2d | null }
//   fonsterPlats(rum) → { vagg, u, y } | null: platsen på väggen, också när den kommer från 2D
//   platsIRum(saker, nyckel)            → { x, z, r } i rummet, även för en sak på en möbel
//   platsPaMobel(mobel, { x, z, r })    → { pa-läget: x, z, r } räknat från möbeln
//   vaggLage(matt, { vagg, u, y })      → { x, y, z, ry }
//   vaggSyns(matt, vagg, oga)           → syns väggens insida från punkten oga = { x, z }?
//
// Väggarna: 0 bakre, 1 vänster, 2 främre, 3 höger. u räknas från väggens mitt.
// ============================================================================

import { RUM_MATT, VAGG_STEG } from "./rum-tal.js";

/** Fönstret i ett inläst rum. `fran2d` = läget i 2D-scenen (procent), när 3D inte har ett eget. */
export function fonsterLage({ fonster, fonster2d }) {
  if (fonster) return { borta: !!fonster.borta, plats: fonster.borta ? null : fonster, fran2d: null };
  const borta = !!fonster2d?.removed;
  const har = !borta && Number.isFinite(fonster2d?.x) && Number.isFinite(fonster2d?.y);
  return { borta, plats: null, fran2d: har ? { x: fonster2d.x, y: fonster2d.y } : null };
}

// Kvartsvarv runt y-axeln (samma håll som three: rotation.y = r · 90°).
const varv = (x, z, r) => [[x, z], [z, -x], [-x, -z], [-z, x]][r];

export function platsIRum(saker, nyckel) {
  const s = saker[nyckel];
  if (!s?.pa) return s || null;
  const m = saker[s.pa];
  const [x, z] = varv(s.x, s.z, m.r);
  return { x: m.x + x, z: m.z + z, r: (m.r + s.r) % 4 };
}

export function platsPaMobel(mobel, { x, z, r = 0 }) {
  const bak = (4 - mobel.r) % 4;
  const [dx, dz] = varv(x - mobel.x, z - mobel.z, bak);
  return { x: dx, z: dz, r: (r + bak) % 4 };
}

/** Varje vägg: vridningen, axeln den står tvärs över och vilken sida. */
const VAGGAR = [[0, "z", -1], [Math.PI / 2, "x", -1], [Math.PI, "z", 1], [-Math.PI / 2, "x", 1]];

export const vaggLangd = (matt, vagg) => (vagg % 2 ? matt.d : matt.b);

export function vaggLage(matt, { vagg, u, y }) {
  const [ry, axel, sida] = VAGGAR[vagg];
  return axel === "z"
    ? { x: u * Math.cos(ry), y, z: (sida * matt.d) / 2, ry }
    : { x: (sida * matt.b) / 2, y, z: -u * Math.sin(ry), ry };
}

export function vaggSyns(matt, vagg, oga) {
  const [, axel, sida] = VAGGAR[vagg];
  return oga[axel] * sida < (axel === "z" ? matt.d : matt.b) / 2;
}

// 2D-scenen är lika bred som ett normalt rum, och ett litet rum är mitten av den. Mitt på 2D-väggen sitter
// fönstret i skissens höjd.
const FONSTER = { halv: 0.75, y: 1.75, lagst: 1, hogst: 2.25, mitt2d: 49.6, meterPerProcent: 0.04 };
const steg = (v, lagst, hogst) => Math.max(lagst, Math.min(hogst, Math.round(v / VAGG_STEG) * VAGG_STEG));

export function fonsterPlats(rum) {
  const { borta, plats, fran2d } = fonsterLage(rum);
  if (borta || plats) return plats;
  const { x, y } = fran2d ?? { x: 50, y: FONSTER.mitt2d };
  const kant = rum.matt.b / 2 - FONSTER.halv;
  return {
    vagg: 0,
    u: steg(((x - 50) / 100) * RUM_MATT.normal.b, -kant, kant),
    y: steg(FONSTER.y + (FONSTER.mitt2d - y) * FONSTER.meterPerProcent, FONSTER.lagst, FONSTER.hogst),
  };
}
