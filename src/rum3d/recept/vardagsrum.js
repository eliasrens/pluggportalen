// Recept i 3D: vardagsrummet (soffa, TV, bokhylla …). Så skrivs ett recept: delar.js.

import { lada, cyl, kula, ben, TRA, TRAM, GRON, GRONM, GRONL, GUL, ROSA, BLA, KRAM, ROD, LILA, INK } from "./delar.js";
import { bojtRor, medKant, ror, skiva, stjarna } from "./former-hem.js";

export const VARDAGSRUM = {
  lampa: {
    yta: [0.5, 0.5], hojd: 1.8, lyser: 1.55,
    delar: [
      cyl([0.2, 0.23, 0.07], TRA, [0, 0.035, 0]),
      cyl([0.13, 0.13, 0.01], "#e0b98c", [0, 0.074, 0], { kant: 0 }),
      cyl([0.03, 0.03, 1.45], TRA, [0, 0.78, 0], { sidor: 8 }),
      cyl([0.16, 0.3, 0.38], GUL, [0, 1.6, 0], { glod: true }),
      ...[0.4, 1.45, 2.5, 3.55, 4.6, 5.65].map((v) => ror([Math.sin(v) * 0.302, 1.42, Math.cos(v) * 0.302], [Math.sin(v) * 0.164, 1.785, Math.cos(v) * 0.164], 0.01, "#f2a93b", { sidor: 6, kant: 0, glod: true })),
      kula(0.05, TRAM, [0, 1.82, 0]),
    ],
  },
  tv: {
    yta: [1.5, 0.5], hojd: 1.4,
    delar: [
      ...ben(0.6, 0.14, 0.18, TRAM),
      lada([1.45, 0.28, 0.45], TRA, [0, 0.32, 0]),
      lada([0.5, 0.05, 0.22], "#46405c", [0, 0.49, 0], { runda: 0.02 }),
      lada([1.35, 0.85, 0.12], "#46405c", [0, 0.95, 0], { runda: 0.06 }),
      lada([1.18, 0.68, 0.02], BLA, [0, 0.95, 0.065], { runda: 0.01, kant: 0, glod: true }),
      kula(0.1, GUL, [0.35, 1.1, 0.075], { skala: [1, 1, 0.1], kant: 0, glod: true }),
      skiva(0.13, 0.01, "#ffffff", [-0.32, 1.17, 0.076], { skala: [1, 1, 0.43], kant: 0, glod: true }),
      lada([1.16, 0.1, 0.01], "#6fc66f", [0, 0.665, 0.078], { runda: 0.004, kant: 0, glod: true }),
      ...[-0.29, 0.29].map((x) => skiva(0.29, 0.01, "#6fc66f", [x, 0.715, 0.079], { skala: [1, 1, 0.3], kant: 0, glod: true })),
    ],
  },
  matta: {
    yta: [2.5, 2], hojd: 0.03, sort: "matta",
    delar: [
      cyl([1.2, 1.2, 0.03], ROSA, [0, 0.02, 0], { sidor: 40, skala: [1, 1, 0.8], kant: 0.02 }),
      ...medKant(cyl([1.02, 1.02, 0.03], KRAM, [0, 0.028, 0], { sidor: 40, skala: [1, 1, 0.8] }), 0.018),
      ...medKant(cyl([0.72, 0.72, 0.03], BLA, [0, 0.036, 0], { sidor: 40, skala: [1, 1, 0.8] }), 0.018),
      ...medKant(cyl([0.32, 0.32, 0.03], GUL, [0, 0.044, 0], { sidor: 40, skala: [1, 1, 0.8] }), 0.018),
      ...[[-0.8, -0.2], [0.8, 0.2]].flatMap(([x, z]) => stjarna(0.11, ROSA, [x, 0.044, z], { tjock: 0.01, kant: 0, ligger: true })),
    ],
  },
  sittpuff: {
    yta: [1, 1], hojd: 0.6, sitt: [0.58, 0.12],
    delar: [
      kula(0.48, GRON, [0, 0.3, 0], { skala: [1, 0.68, 1] }),
      kula(0.3, "#7fd6bf", [0, 0.52, 0.02], { skala: [1, 0.3, 1], kant: 0 }),
      kula(0.05, GRONL, [0, 0.61, 0.02], { skala: [1, 0.5, 1], kant: 0.014 }),
      // Sömmarna, från knappen och ner.
      ...[0, 1, 2, 3, 4, 5].flatMap((i) => bojtRor([1.45, 1.15, 0.8, 0.45, 0.1, -0.25].map((v) => {
        const ut = 0.482 * Math.cos(v), a = (i * Math.PI) / 3;
        return [Math.sin(a) * ut, 0.3 + 0.328 * Math.sin(v), Math.cos(a) * ut];
      }), 0.008, INK, { sidor: 5, kant: 0 })),
    ],
  },
  fatolj: {
    yta: [1, 1], hojd: 1.2, sitt: [0.62, 0.14],
    delar: [
      ...ben(0.33, 0.32, 0.2, TRAM),
      lada([0.95, 0.3, 0.9], "#9c7ed0", [0, 0.33, 0], { runda: 0.12 }),
      lada([0.95, 0.85, 0.28], LILA, [0, 0.75, -0.3], { runda: 0.14 }),
      lada([0.22, 0.42, 0.85], "#9c7ed0", [-0.37, 0.58, 0.02], { runda: 0.1 }),
      lada([0.22, 0.42, 0.85], "#9c7ed0", [0.37, 0.58, 0.02], { runda: 0.1 }),
      lada([0.5, 0.16, 0.6], "#c9b3ec", [0, 0.53, 0.1], { runda: 0.07 }),
      lada([0.2, 0.175, 0.62], ROD, [0.1, 0.53, 0.1], { runda: 0.07, kant: 0.012 }), // filten
      ...stjarna(0.09, GUL, [-0.18, 0.95, -0.15], { tjock: 0.02, kant: 0 }),
    ],
  },
  soffa: {
    yta: [2.5, 1], hojd: 1.1, sitt: [0.64, 0.14],
    delar: [
      ...ben(1.05, 0.32, 0.2, TRAM),
      lada([2.4, 0.3, 0.95], GRONM, [0, 0.33, 0], { runda: 0.12 }),
      lada([2.4, 0.75, 0.3], GRON, [0, 0.72, -0.33], { runda: 0.14 }),
      lada([0.32, 0.5, 0.95], "#46b396", [-1.08, 0.6, 0], { runda: 0.14 }),
      lada([0.32, 0.5, 0.95], "#46b396", [1.08, 0.6, 0], { runda: 0.14 }),
      lada([0.9, 0.2, 0.62], GRONL, [-0.46, 0.54, 0.12], { runda: 0.09 }),
      lada([0.9, 0.2, 0.62], GRONL, [0.46, 0.54, 0.12], { runda: 0.09 }),
      lada([0.42, 0.42, 0.16], GUL, [-0.62, 0.83, -0.08], { runda: 0.08, vrid: [-0.25, 0, 0.15] }),
      ...stjarna(0.09, "#ffffff", [-0.62, 0.84, 0.005], { tjock: 0.04, kant: 0 }),
    ],
  },
  gungstol: {
    yta: [1, 1], hojd: 1.2, sitt: [0.63, 0.06],
    delar: [
      // Medar, ben och armstöd, lika på båda sidor.
      ...[-0.33, 0.33].flatMap((x) => [
        ...bojtRor([[-0.45, 0.15], [-0.3, 0.075], [-0.1, 0.04], [0.1, 0.04], [0.3, 0.075], [0.45, 0.15]].map(([z, y]) => [x, y, z]), 0.035, TRAM),
        ror([x, 0.06, 0.25], [x, 0.76, 0.27], 0.035, TRA),
        ror([x, 0.06, -0.25], [x, 0.5, -0.22], 0.035, TRA),
        lada([0.1, 0.06, 0.58], TRA, [x, 0.78, 0.04], { runda: 0.025 }),
      ]),
      lada([0.74, 0.12, 0.62], TRA, [0, 0.45, 0.02], { runda: 0.05 }),
      lada([0.7, 0.72, 0.09], TRA, [0, 0.8, -0.32], { runda: 0.045, vrid: [-0.14, 0, 0] }),
      ...[-0.2, 0, 0.2].map((x) => lada([0.06, 0.52, 0.02], "#e0b98c", [x, 0.82, -0.272], { runda: 0.008, kant: 0, vrid: [-0.14, 0, 0] })),
      lada([0.56, 0.14, 0.5], ROD, [0, 0.56, 0.05], { runda: 0.065 }),
    ],
  },
  bokhylla: {
    yta: [1.5, 0.5], hojd: 1.86, bord: 1.84,
    delar: [
      lada([1.45, 1.8, 0.06], "#e0b98c", [0, 0.93, -0.19]),
      lada([0.08, 1.82, 0.45], TRA, [-0.7, 0.93, 0], { runda: 0.03 }),
      lada([0.08, 1.82, 0.45], TRA, [0.7, 0.93, 0], { runda: 0.03 }),
      lada([1.45, 0.08, 0.45], TRA, [0, 0.06, 0], { runda: 0.03 }),
      lada([1.45, 0.08, 0.45], TRA, [0, 0.64, 0], { runda: 0.03 }),
      lada([1.45, 0.08, 0.45], TRA, [0, 1.22, 0], { runda: 0.03 }),
      lada([1.45, 0.08, 0.45], TRA, [0, 1.8, 0], { runda: 0.03 }),
      // Som i shoppen: en låda och en växt längst ner, och en liten jordglob bland böckerna.
      lada([0.5, 0.4, 0.3], "#ead9c0", [-0.36, 0.31, 0.02], { runda: 0.03, kant: 0.014 }),
      kula(0.025, TRAM, [-0.36, 0.31, 0.175], { kant: 0 }),
      cyl([0.12, 0.09, 0.14], "#f49e4c", [0.3, 0.175, 0.02], { kant: 0.014 }),
      ...[-1, 1].map((s) => kula(0.1, "#6fc66f", [0.3 + s * 0.075, 0.37, 0.02], { skala: [0.6, 1.3, 0.5], vrid: [0, 0, -s * 0.5], kant: 0.014 })),
      cyl([0.03, 0.07, 0.07], TRAM, [-0.01, 0.715, 0.02], { kant: 0.014 }),
      kula(0.11, GUL, [-0.01, 0.85, 0.02], { kant: 0.014 }),
      lada([0.12, 0.39, 0.28], GUL, [-0.55, 0.875, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.36, 0.28], BLA, [-0.24, 0.86, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.39, 0.28], GRON, [0.225, 0.875, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.3, 0.28], KRAM, [0.38, 0.83, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.36, 0.28], GUL, [0.535, 0.86, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.33, 0.28], LILA, [-0.55, 1.425, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.39, 0.28], ROD, [-0.395, 1.455, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.3, 0.28], GRON, [-0.24, 1.41, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.42, 0.28], GUL, [0.07, 1.47, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.33, 0.28], ROSA, [0.225, 1.425, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.39, 0.28], BLA, [0.38, 1.455, 0.02], { runda: 0.015, kant: 0.014 }),
      lada([0.12, 0.3, 0.28], LILA, [0.535, 1.41, 0.02], { runda: 0.015, kant: 0.014 }),
    ],
  },
};
