// ============================================================================
// Rummet i 3D (#1016): former till säsongerna, mysterysakerna, pokalerna och äggen. Ren data, byggd av delarna i
// delar.js och former-hem.js.
//
//   ...band(profil, farg, val)                ett band över en rund kropp genom punkterna [radie, y], från sida till sida
//   pa(klot, a, h, ut?)                       { pos, vrid } på ytan av klot = { mitt, r: [x, y, z] }: a = varvet runt, h = höjden
//   ...prick(klot, a, h, radie, farg, val)    platt prick på den ytan. val: form = [bredd, höjd], kant, glod, tjock, snurr
//   ...ogon(klot, a, h, radie)                två svarta ögon med glimt
//   ...mun(klot, a, h, radie, val)            glad mun
//   ...ljus([x, y, z], hojd)                  stearinljus med låga
//   ...paket([x, y, z], [b, h, d], farg, band)
//   ...friKant(del, kant)                    en platt del som syns från båda håll: konturen är en tunnare platta mitt i
//   ...krans(profilRadie, y, radie, farg)     rör runt en rund kropp
//   varv(delar, a), luta(delar, v, pos)       delar som är byggda framifrån: runt lodlinjen, eller bakåt
//   bakfram(delar)                            samma delar på baksidan
//   glimt(storlek, farg, pos)                 fyruddig glittrande stjärna, som i 2D
// ============================================================================

import { GUL, INK, KRAM, cyl, kula, lada } from "./delar.js";
import { bojtRor, lutad, remsa } from "./former-hem.js";

export const TUNN = 0.018; // konturen på en liten sak

/** Vrider delar ett stycke runt lodlinjen. Vridningen är som i three: X, sedan Y, sedan Z. */
export const varv = (delar, a) => delar.map((d) => {
  const [x, y, z] = d.pos, [vx = 0, vy = 0, vz = 0] = d.vrid ?? [], [s, c] = [Math.sin(a), Math.cos(a)];
  const [sx, cx, sy, cy, sz, cz] = [vx, vy, vz].flatMap((v) => [Math.sin(v), Math.cos(v)]);
  // Rad 1 och 3 vrids, rad 2 är kvar.
  const rad1 = [cy * cz, -cy * sz, sy], rad2 = [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy], rad3 = [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy];
  const [m11, m12, m13] = rad1.map((v, i) => v * c + rad3[i] * s), m33 = rad3[2] * c - rad1[2] * s, m32 = rad3[1] * c - rad1[1] * s;
  const rakt = Math.abs(m13) > 0.9999999;
  return {
    ...d, pos: [x * c + z * s, y, z * c - x * s],
    vrid: [rakt ? Math.atan2(m32, rad2[1]) : Math.atan2(-rad2[2], m33), Math.asin(Math.max(-1, Math.min(1, m13))), rakt ? 0 : Math.atan2(-m12, m11)],
  };
});

/** Samma delar på baksidan. */
export const bakfram = (delar) => varv(delar, Math.PI);

/** Lutar delar runt den vågräta axeln genom origo och flyttar dem till `pos`. */
export const luta = (delar, v, [px, py, pz]) => delar.map((d) => {
  const [x, y, z] = d.pos, [vx = 0, vy = 0, vz = 0] = d.vrid ?? [], [s, c] = [Math.sin(v), Math.cos(v)];
  return { ...d, pos: [px + x, py + y * c - z * s, pz + z * c + y * s], vrid: [vx + v, vy, vz] };
});

export function band(profil, farg, { ut = 0.004, bredd = 0.05, ...val } = {}) {
  const sida = profil.map(([r, y]) => [r + ut, y + ut]);
  return remsa([...sida, ...[...sida].reverse().map(([r, y]) => [-r, y])], 0.012, bredd, farg, { kant: 0, ...val });
}

export function pa({ mitt: [x, y, z], r: [rx, ry, rz] }, a, h, ut = 0) {
  const p = [Math.sin(a) * Math.cos(h) * rx, Math.sin(h) * ry, Math.cos(a) * Math.cos(h) * rz];
  const n = [p[0] / rx ** 2, p[1] / ry ** 2, p[2] / rz ** 2], l = Math.hypot(...n), [nx, ny, nz] = n.map((v) => v / l);
  return { pos: [x + p[0] + nx * ut, y + p[1] + ny * ut, z + p[2] + nz * ut], vrid: lutad(Math.atan2(nx, nz), Math.acos(ny)) };
}

/** En skiva vars axel pekar rakt ut från ytan. `kant` = en större mörk skiva under. */
export function prick(klot, a, h, radie, farg, { form = [1, 1], kant = 0, tjock = 0.016, sidor = 14, ut = 0, ...val } = {}) {
  const del = (r, f, d, v) => cyl([1, 1, tjock], f, pa(klot, a, h, d).pos, { vrid: pa(klot, a, h).vrid, skala: [form[0] * r, 1, form[1] * r], sidor, kant: 0, ...v });
  const mork = kant && { ...del(1, INK, ut - 0.004), skala: [form[0] * radie + kant, 1, form[1] * radie + kant] };
  return [...(mork ? [mork] : []), del(radie, farg, ut, val)];
}

export const ogon = (klot, a, h, r, { glans = "#ffffff", form = [1, 1], ...val } = {}) => [-a, a].flatMap((v) => [
  ...prick(klot, v, h, r, INK, { form, ...val }),
  ...prick(klot, v + (r * 0.35) / klot.r[0], h + (r * 0.4 * form[1]) / klot.r[1], r * 0.38, glans, { sidor: 8, ut: 0.004, ...val }),
]);

/** Bågen följer ytan. `djup` = hur mycket den hänger ner i mitten. */
export function mun(klot, a, h, r, { djup = 0.12, farg = INK, ut = 0.004, ...val } = {}) {
  const punkter = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((t) => pa(klot, t * a, h - djup * (1 - t * t), ut).pos);
  return bojtRor(punkter, r, farg, { sidor: 6, kant: 0, ...val });
}

export const ljus = ([x, y, z], hojd, r = 0.03) => [
  cyl([r, r, hojd], KRAM, [x, y + hojd / 2, z], { sidor: 12, kant: TUNN * 0.8 }),
  kula(r * 0.72, GUL, [x, y + hojd + r * 1.45, z], { skala: [1, 2, 1], kant: 0.011, glod: true }),
];

/** (x, y, z) = mitten av undersidan. */
export const paket = ([x, y, z], [b, h, d], farg, bandet) => [
  lada([b, h, d], farg, [x, y + h / 2, z], { runda: 0.012, kant: TUNN * 0.8 }),
  lada([b * 0.18, h + 0.008, d + 0.008], bandet, [x, y + h / 2, z], { runda: 0, kant: 0 }),
  lada([b + 0.008, h + 0.006, d * 0.18], bandet, [x, y + h / 2, z], { runda: 0, kant: 0 }),
  ...[-1, 1].map((s) => cyl([h * 0.18, h * 0.05, h * 0.36], bandet, [x + s * h * 0.17, y + h * 1.08, z], { sidor: 8, vrid: [0, 0, -s * 1.15], kant: 0.01 })),
];

export function friKant(del, kant = 0.009) {
  const { form, matt: [a, b, c], skala = [1, 1, 1], sidor } = del, mer = (kant * (sidor === 3 ? 2 : 1)) / a;
  const storre = form === "lada" ? { matt: [a + 2 * kant, b + 2 * kant, c * 0.6] } : { matt: [a, b, c * 0.6], skala: [skala[0] + mer, skala[1], skala[2] + mer] };
  return [{ ...del, ...storre, farg: INK, glod: false, kant: 0 }, { ...del, kant: 0 }];
}

export const krans = (r, y, tjock, farg, { bitar = 20, x = 0, z = 0, ...val } = {}) =>
  bojtRor(Array.from({ length: bitar + 1 }, (_, i) => {
    const v = (i * 2 * Math.PI) / bitar;
    return [x + Math.sin(v) * r, y, z + Math.cos(v) * r];
  }), tjock, farg, { sidor: 8, kant: 0, ...val });

export const glimt = (r, farg, [x, y, z], val = {}) => [0, Math.PI / 2].map((v) =>
  cyl([1, 1, 0.01], farg, [x, y, z], { sidor: 4, vrid: [Math.PI / 2, v, 0], skala: [r * 0.24, 1, r], kant: 0, ...val }));
