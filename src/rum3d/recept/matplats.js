// Recept i 3D: matplatsen. Så skrivs ett recept: delar.js.

import { lada, cyl, kula, ben, TRA, TRAM, GUL, ROSA, BLA, KRAM, ROD, LILA } from "./delar.js";
import { stjarna } from "./kok-delar.js";

const VIT = "#ffffff";
const BLAD = "#6fc66f";
const MASSING = "#f2a93b";
const STAL = "#5a6c96";
const KROM = "#c6d6e8";
const RUTA = "#fab9b7"; // rutorna på duken

/** Fyra ben som spretar: `ut` är hur mycket längre ut foten står än fästet. */
const spretben = (x, z, hojd, ut, farg, radie) => {
  const lut = Math.atan(ut / hojd);
  return [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) =>
    cyl([radie, radie * 0.85, hojd], farg, [sx * (x + ut / 2), hojd / 2, sz * (z + ut / 2)], { sidor: 8, kant: 0.018, vrid: [-sz * lut, 0, sx * lut] }));
};

/** Ett ljus i mässingsstake med foten på y. */
const ljus = (x, y, h = 0.13) => [
  cyl([0.035, 0.042, 0.05], MASSING, [x, y + 0.025, 0], { sidor: 12, kant: 0.012 }),
  cyl([0.02, 0.02, h], VIT, [x, y + 0.045 + h / 2, 0], { sidor: 10, kant: 0.01 }),
  kula(0.024, GUL, [x, y + h + 0.075, 0], { skala: [0.8, 1.5, 0.8], kant: 0.008, glod: true }),
];

// Ljusen och vaserna på ett bord är smala och står där fyra rutor möts. Där är det fritt vad som än ställs på bordet.

export const MATPLATS = {
  stol: {
    yta: [0.5, 0.5], hojd: 0.5, sitt: [0.5, 0.1],
    delar: [
      ...ben(0.15, 0.15, 0.4, TRAM, 0.035),
      cyl([0.24, 0.24, 0.045], TRA, [0, 0.4075, 0]),
      cyl([0.24, 0.24, 0.045], ROSA, [0, 0.4525, 0]),
    ],
  },
  matbord: {
    yta: [2, 1.5], hojd: 0.8, bord: 0.79, rundSkiva: true,
    delar: [
      ...spretben(0.5, 0.32, 0.7, 0.08, TRAM, 0.05),
      ...[-0.36, 0.36].map((z) => lada([1.06, 0.05, 0.05], TRAM, [0, 0.33, z], { runda: 0.02, kant: 0.018 })),
      cyl([0.9, 0.86, 0.1], TRA, [0, 0.74, 0], { sidor: 32, skala: [1, 1, 0.78] }),
      cyl([0.042, 0.034, 0.12], BLA, [0, 0.85, -0.25], { sidor: 12, kant: 0.012 }), // vasen
      cyl([0.009, 0.009, 0.1], BLAD, [0, 0.95, -0.25], { sidor: 6, kant: 0.006 }),
      kula(0.05, ROSA, [0, 1.03, -0.25], { kant: 0.012 }),
      kula(0.024, GUL, [0, 1.04, -0.214], { kant: 0 }),
    ],
  },
  bordslopare: {
    yta: [1, 0.5], hojd: 0.3, sort: "smasak", lyser: 0.26,
    delar: [
      lada([0.84, 0.018, 0.36], ROD, [0, 0.009, 0], { runda: 0, kant: 0.012 }),
      ...[-0.1, 0, 0.1].map((z) => lada([0.842, 0.02, 0.035], RUTA, [0, 0.01, z], { runda: 0, kant: 0 })),
      ...[-0.3, 0.3].map((x) => lada([0.035, 0.021, 0.362], VIT, [x, 0.0105, 0], { runda: 0, kant: 0 })),
      ...[-1, 1].flatMap((s) => [-0.14, -0.07, 0, 0.07, 0.14].map((z) => lada([0.05, 0.012, 0.018], ROD, [s * 0.445, 0.006, z], { runda: 0, kant: 0.006 }))),
      ...ljus(0, 0.02, 0.165),
    ],
  },
  barstol: {
    yta: [0.5, 0.5], hojd: 0.8, sitt: [0.8, 0.06],
    delar: [
      ...spretben(0.11, 0.11, 0.68, 0.07, STAL, 0.024),
      ...[-0.155, 0.155].flatMap((v) => [
        lada([0.33, 0.035, 0.035], KROM, [0, 0.24, v], { runda: 0.015, kant: 0.014 }),
        lada([0.035, 0.035, 0.33], KROM, [v, 0.24, 0], { runda: 0.015, kant: 0.014 }),
      ]),
      cyl([0.21, 0.2, 0.07], TRA, [0, 0.69, 0], { sidor: 24, kant: 0.02 }),
      cyl([0.19, 0.2, 0.06], GUL, [0, 0.755, 0], { sidor: 24, kant: 0.02 }),
      kula(0.18, GUL, [0, 0.78, 0], { skala: [1, 0.12, 1], kant: 0 }),
    ],
  },
  koksstol: {
    yta: [0.5, 0.5], hojd: 0.95, sitt: [0.5, 0.08, 0],
    delar: [
      ...ben(0.18, 0.17, 0.38, TRA, 0.028),
      lada([0.36, 0.03, 0.03], TRAM, [0, 0.18, 0.17], { runda: 0.012, kant: 0.014 }),
      lada([0.44, 0.06, 0.42], TRA, [0, 0.39, 0], { runda: 0.025, kant: 0.022 }),
      lada([0.38, 0.07, 0.35], ROD, [0, 0.45, 0.025], { runda: 0.03, kant: 0.02 }),
      ...[-0.18, 0.18].map((x) => cyl([0.026, 0.028, 0.5], TRAM, [x, 0.64, -0.185], { sidor: 8, kant: 0.02 })),
      ...[-0.085, 0, 0.085].map((x) => cyl([0.017, 0.017, 0.45], TRA, [x, 0.62, -0.185], { sidor: 8, kant: 0.014 })),
      lada([0.44, 0.11, 0.05], TRA, [0, 0.88, -0.185], { runda: 0.024, kant: 0.022 }),
    ],
  },
  barnstol: {
    yta: [0.5, 0.5], hojd: 1, sitt: [0.57, 0.12, -0.02],
    delar: [
      ...spretben(0.13, 0.12, 0.5, 0.07, TRA, 0.026),
      lada([0.36, 0.035, 0.035], TRA, [0, 0.2, 0.165], { runda: 0.015, kant: 0.014 }),
      lada([0.36, 0.08, 0.34], MASSING, [0, 0.53, -0.02], { runda: 0.03, kant: 0.02 }),
      lada([0.33, 0.46, 0.07], GUL, [0, 0.77, -0.18], { runda: 0.034, kant: 0.02 }),
      ...stjarna(0.075, VIT, [0, 0.88, -0.14]),
      ...[-0.18, 0.18].map((x) => lada([0.035, 0.04, 0.32], MASSING, [x, 0.655, -0.03], { runda: 0.015, kant: 0.014 })),
      // Skålen står så långt in att den göms i magen på alla som sitter här, också med mantel.
      lada([0.46, 0.05, 0.26], ROSA, [0, 0.69, 0.1], { runda: 0.024, kant: 0.02 }),
      cyl([0.075, 0.045, 0.06], BLA, [0, 0.745, 0.05], { kant: 0.014 }),
      cyl([0.062, 0.062, 0.006], KRAM, [0, 0.774, 0.05], { kant: 0 }),
      cyl([0.009, 0.009, 0.14], KROM, [0.07, 0.81, 0.05], { sidor: 6, kant: 0.008, vrid: [0, 0, -0.7] }),
    ],
  },
  matbank: {
    yta: [1.5, 0.5], hojd: 0.9, sitt: [0.5, 0.08, -0.02],
    delar: [
      ...ben(0.66, 0.17, 0.38, TRA, 0.032),
      cyl([0.03, 0.026, 0.38], TRA, [0, 0.19, 0.17], { sidor: 8 }),
      lada([1.32, 0.03, 0.03], TRAM, [0, 0.17, 0.16], { runda: 0.012, kant: 0.014 }),
      lada([1.44, 0.06, 0.42], TRA, [0, 0.39, 0], { runda: 0.025, kant: 0.022 }),
      ...[-0.355, 0.355].map((x) => lada([0.66, 0.07, 0.35], BLA, [x, 0.45, 0.025], { runda: 0.03, kant: 0.02 })),
      ...[-0.62, 0.62].map((x) => cyl([0.028, 0.03, 0.46], TRAM, [x, 0.64, -0.2], { sidor: 8, kant: 0.02 })),
      ...[0.64, 0.83].map((y) => lada([1.42, 0.13, 0.045], TRA, [0, y, -0.18], { runda: 0.022, kant: 0.022 })),
    ],
  },
  cafebord: {
    yta: [1, 1], hojd: 0.8, bord: 0.8,
    delar: [
      ...ben(0.36, 0.36, 0.6, TRA, 0.04),
      lada([0.92, 0.24, 0.92], VIT, [0, 0.678, 0], { runda: 0.02 }), // duken
      ...[-0.36, -0.18, 0, 0.18, 0.36].flatMap((v) => [
        lada([0.05, 0.242, 0.926], RUTA, [v, 0.678, 0], { runda: 0, kant: 0 }),
        lada([0.926, 0.242, 0.05], RUTA, [0, 0.678, v], { runda: 0, kant: 0 }),
      ]),
      lada([0.926, 0.05, 0.926], RUTA, [0, 0.67, 0], { runda: 0, kant: 0 }),
      cyl([0.034, 0.045, 0.1], LILA, [0, 0.85, 0], { sidor: 12, kant: 0.012 }), // vasen
      cyl([0.009, 0.009, 0.1], BLAD, [0, 0.94, 0], { sidor: 6, kant: 0.006 }),
      kula(0.05, ROSA, [0, 1.02, 0], { kant: 0.012 }),
      kula(0.024, GUL, [0, 1.03, 0.036], { kant: 0 }),
    ],
  },
  rundbord: {
    yta: [1.5, 1.5], hojd: 0.8, bord: 0.8, rundSkiva: true,
    delar: [
      cyl([0.08, 0.11, 0.66], TRAM, [0, 0.4, 0]),
      ...[0, 1, 2].map((i) => {
        const v = (i * 2 * Math.PI) / 3;
        return lada([0.1, 0.09, 0.46], TRAM, [Math.sin(v) * 0.23, 0.075, Math.cos(v) * 0.23], { runda: 0.03, vrid: [0, v, 0] });
      }),
      cyl([0.72, 0.68, 0.09], TRA, [0, 0.745, 0], { sidor: 40 }),
      cyl([0.69, 0.69, 0.012], "#e0b98c", [0, 0.793, 0], { sidor: 40, kant: 0 }),
      cyl([0.5, 0.5, 0.012], TRA, [0, 0.7945, 0], { sidor: 40, kant: 0 }),
      cyl([0.48, 0.48, 0.012], "#e0b98c", [0, 0.796, 0], { sidor: 40, kant: 0 }),
    ],
  },
  langbord: {
    yta: [2.5, 1], hojd: 0.8, bord: 0.8,
    delar: [
      ...ben(1.1, 0.34, 0.7, TRA, 0.055),
      lada([2.2, 0.1, 0.72], TRAM, [0, 0.67, 0], { runda: 0.02 }),
      lada([2.44, 0.09, 0.92], TRA, [0, 0.753, 0], { runda: 0.03 }),
      ...[-0.4, 0.4].map((x) => lada([0.014, 0.092, 0.922], TRAM, [x, 0.754, 0], { runda: 0, kant: 0 })), // skarvarna
      ...ljus(-0.75, 0.8), ...ljus(0.75, 0.8),
      cyl([0.04, 0.034, 0.1], BLA, [0.25, 0.85, 0], { sidor: 12, kant: 0.012 }), // tulpanerna
      ...[[-0.5, ROD, 0.98], [0, GUL, 1.02], [0.5, ROSA, 0.98]].flatMap(([lut, farg, y]) => [
        cyl([0.008, 0.008, 0.12], BLAD, [0.25 + lut * 0.07, y - 0.07, 0], { sidor: 6, kant: 0.005, vrid: [0, 0, -lut] }),
        kula(0.03, farg, [0.25 + lut * 0.13, y, 0], { skala: [0.9, 1.25, 0.9], kant: 0.01 }),
      ]),
    ],
  },
};
