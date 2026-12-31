// Recept i 3D: vinsterna ur mysterylådan. Så skrivs ett recept: delar.js. Förlagan är src/art-mystery.js.

import { cyl, kula, lada, BLA, GRON, GUL, INK, LILA, ROD, TRA } from "./delar.js";
import { bojtRor, medKant, ror, skiva, stjarna } from "./former-hem.js";
import { TUNN, bakfram, prick } from "./former-sasong.js";

const VIT = "#ffffff", SKEN = "#fde9a8", STAL = "#46557a", TRAM = "#8a6242", LJUSLILA = "#d9c6f2";
const REGNBAGE = [[0.41, ROD], [0.325, GUL], [0.24, "#6fc66f"], [0.155, BLA]];

const runt = (antal, fn, start = 0) => Array.from({ length: antal }, (_, i) => fn(start + (i * 2 * Math.PI) / antal, i)).flat();

const GLOB = { mitt: [0, 0.38, 0], r: [0.205, 0.205, 0.205] };
/** Det ljusa i mitten följer klotet, så att det inte sticker ut från sidan. */
const LJUST = [cyl([0.05, 0.11, 0.03], LJUSLILA, [0, 0.38, 0.194], { sidor: 24, vrid: [Math.PI / 2, 0, 0], kant: 0, glod: true })];
const HATT = { mitt: [0, 0.57, 0], r: [0.25, 0.185, 0.25] };

/** Ena sidan av portalen: ringarna, virveln och stjärnorna. */
const portal = [
  ...medKant(skiva(1, 0.05, LILA, [0, 1, 0.1], { sidor: 36, skala: [0.57, 1, 0.8], glod: true }), 0.022, 0.012),
  skiva(1, 0.02, BLA, [0, 1, 0.13], { sidor: 32, skala: [0.38, 1, 0.55], kant: 0, glod: true }),
  ...bojtRor([[-0.02, 1.3], [-0.12, 1.26], [-0.18, 1.12], [-0.19, 0.95], [-0.13, 0.8], [0, 0.74], [0.13, 0.8], [0.185, 0.94], [0.16, 1.1], [0.07, 1.17], [-0.01, 1.17]].map(([x, y]) => [x, y, 0.148]),
    0.032, VIT, { sidor: 8, kant: 0, glod: true }),
  ...stjarna(0.095, SKEN, [0, 0.97, 0.155], { tjock: 0.02, kant: 0.014, glod: true }),
  ...stjarna(0.07, VIT, [-0.3, 1.42, 0.14], { tjock: 0.02, kant: 0.014, glod: true }),
  ...stjarna(0.07, VIT, [0.33, 0.66, 0.14], { tjock: 0.02, kant: 0.014, glod: true }),
];

/** En sexkantig kristall som lutar `v` åt sidan. (x, z) = mitten av foten. */
const kristall = (x, z, r, h, farg, v) => {
  const upp = (d) => [x - Math.sin(v) * d, 0.02 + Math.cos(v) * d, z], vrid = [0, 0, v];
  return [
    cyl([r, r * 0.86, h], farg, upp(h / 2), { sidor: 6, vrid, kant: 0.022, glod: true }),
    cyl([0.004, r, r * 1.1], farg, upp(h + r * 0.55), { sidor: 6, vrid, kant: 0.022, glod: true }),
  ];
};
/** Kanten där kristallen övergår i spetsen, och en ljus strimma. */
const slipning = (r, y) => runt(6, (v, i) => {
  const a = [Math.sin(v) * r, y, Math.cos(v) * r], b = [Math.sin(v + Math.PI / 3) * r, y, Math.cos(v + Math.PI / 3) * r];
  return [ror(a, b, 0.008, INK, { sidor: 6, kant: 0 }), ...(i % 2 ? [] : [ror(a, [a[0] * 0.87, 0.04, a[2] * 0.87], 0.007, INK, { sidor: 6, kant: 0 })])];
});

export const MYSTERY = {
  "myst-lyktglob": {
    yta: [0.5, 0.5], hojd: 0.6, sort: "smasak", lyser: 0.38,
    delar: [
      lada([0.17, 0.17, 0.17], TRA, [0, 0.087, 0], { runda: 0.045, kant: TUNN }),
      kula(0.205, LILA, GLOB.mitt, { kant: 0.022, glod: true }),
      ...LJUST, ...bakfram(LJUST),
      ...runt(2, (v) => prick(GLOB, v - 0.45, 0.5, 0.034, VIT, { glod: true })),
      ...stjarna(0.07, VIT, [0, 0.38, 0.226], { tjock: 0.012, kant: 0.011, glod: true }),
      ...bakfram(stjarna(0.07, VIT, [0, 0.38, 0.226], { tjock: 0.012, kant: 0.011, glod: true })),
    ],
  },
  "myst-svamplykta": {
    yta: [0.5, 0.5], hojd: 0.8, lyser: 0.55,
    delar: [
      cyl([0.075, 0.095, 0.42], "#fff3dc", [0, 0.215, 0], { sidor: 16, kant: 0.02 }),
      ...runt(3, (v) => [[0.1, 0.22], [0.55, 0.12], [-0.45, 0.13]].map(([a, y]) =>
        kula(0.022, GUL, [Math.sin(v + a) * 0.086, y, Math.cos(v + a) * 0.086], { skala: [1, 1, 0.4], vrid: [0, v + a, 0], kant: 0, glod: true }))),
      kula(0.25, ROD, HATT.mitt, { skala: [1, 0.74, 1], kant: 0.022, glod: true }),
      cyl([0.215, 0.14, 0.05], "#fff3dc", [0, 0.44, 0], { sidor: 20, kant: 0.014 }),
      ...runt(5, (v, i) => [...prick(HATT, v, i % 2 ? 0.55 : 0.2, i % 2 ? 0.042 : 0.034, VIT, { glod: true }), ...prick(HATT, v + 0.6, 0.85, 0.034, VIT, { glod: true })]),
    ],
  },
  "myst-kristallklunga": {
    yta: [1, 0.5], hojd: 0.7, lyser: 0.35,
    delar: [
      ...kristall(0, 0, 0.13, 0.47, LILA, 0), ...slipning(0.131, 0.49),
      ...kristall(-0.2, 0.02, 0.105, 0.33, BLA, 0.28),
      ...kristall(0.2, 0.02, 0.105, 0.33, GRON, -0.28),
      ...kristall(-0.09, -0.13, 0.06, 0.2, GRON, 0.2), ...kristall(0.1, 0.14, 0.05, 0.13, BLA, -0.25),
      ...stjarna(0.06, GUL, [0, 0.655, 0], { tjock: 0.03, kant: 0.014, fri: true, glod: true }),
    ],
  },
  "myst-lyktstolpe": {
    yta: [0.5, 0.5], hojd: 2, lyser: 1.55,
    delar: [
      cyl([0.2, 0.225, 0.1], STAL, [0, 0.052, 0], { sidor: 16, kant: 0.022 }),
      cyl([0.06, 0.075, 1.22], STAL, [0, 0.7, 0], { sidor: 12, kant: 0.022 }),
      cyl([0.13, 0.07, 0.07], STAL, [0, 1.33, 0], { sidor: 12, kant: 0.02 }),
      // Lyktan har fyra rutor och en stjärna i varje.
      lada([0.36, 0.34, 0.36], SKEN, [0, 1.54, 0], { runda: 0.02, kant: 0.022, glod: true }),
      ...[[0, 0.184], [0.184, 0], [0, -0.184], [-0.184, 0]].map(([x, z]) => lada(x ? [0.012, 0.21, 0.25] : [0.25, 0.21, 0.012], GUL, [x, 1.51, z], { runda: 0, kant: 0, glod: true })),
      ...[1, -1].flatMap((s) => {
        const s5 = stjarna(0.065, VIT, [0, 1.52, 0.2], { tjock: 0.012, kant: 0.011, glod: true });
        return s > 0 ? s5 : bakfram(s5);
      }),
      cyl([0.02, 0.29, 0.22], SKEN, [0, 1.82, 0], { sidor: 4, vrid: [0, Math.PI / 4, 0], kant: 0.024, glod: true }),
      kula(0.055, STAL, [0, 1.94, 0], { kant: 0.018 }),
    ],
  },
  "myst-regnbagsfontan": {
    yta: [1, 1], hojd: 0.9,
    delar: [
      cyl([0.2, 0.3, 0.14], "#a9c2de", [0, 0.072, 0], { sidor: 22, kant: 0.022 }),
      cyl([0.45, 0.24, 0.24], "#a9c2de", [0, 0.26, 0], { sidor: 30, kant: 0.024 }),
      cyl([0.48, 0.48, 0.06], BLA, [0, 0.4, 0], { sidor: 30, kant: 0.022 }),
      cyl([0.37, 0.37, 0.02], "#c9f0dc", [0, 0.425, 0], { sidor: 28, kant: 0 }),
      ...REGNBAGE.flatMap(([r, farg], i) => bojtRor(Array.from({ length: 13 }, (_, k) => [-Math.cos((k * Math.PI) / 12) * r, 0.42 + Math.sin((k * Math.PI) / 12) * r, 0]), 0.036, farg, { sidor: 10, kant: i ? 0 : 0.012 })),
      kula(0.055, SKEN, [0, 0.45, 0], { kant: TUNN }),
      ...runt(8, (v) => cyl([0.03, 0.03, 0.012], VIT, [Math.sin(v + 0.2) * 0.3, 0.432, Math.cos(v + 0.2) * 0.3], { sidor: 10, kant: 0 })),
    ],
  },
  "myst-trollportal": {
    yta: [1.5, 0.5], hojd: 2, lyser: 1,
    delar: [
      skiva(1, 0.2, TRAM, [0, 1, 0], { sidor: 40, skala: [0.72, 1, 0.97] }),
      ...portal, ...bakfram(portal),
      // Stenar som håller portalen upprätt.
      ...[[-0.3, 0.1, 0.13], [0.3, 0.1, 0.13], [-0.12, 0.07, 0.17], [0.14, 0.06, 0.18]].map(([x, y, z]) => lada([0.22, 2 * y, 0.16], "#8a8296", [x, y, z - 0.13], { runda: 0.05, kant: 0.02 })),
    ],
  },
};
