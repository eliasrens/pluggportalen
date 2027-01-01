// Recept i 3D: sovrummet och förvaringen (sängar, byrå, skrivbord, dator, garderob). Så skrivs ett recept: delar.js.

import { lada, cyl, kula, ben, TRA, TRAM, GUL, ROSA, BLA, KRAM, ROD, LILA, INK } from "./delar.js";
import { medKant, remsa, ror, skiva, stjarna } from "./former-hem.js";

const GRONT = "#6fc66f";
/** Hängmattans duk från sidan. */
const DUK = [-0.6, -0.48, -0.34, -0.18, 0, 0.18, 0.34, 0.48, 0.6].map((x) => [x, 0.45 + 0.9 * x * x]);

/** Sömmen på ett täcke: prickar längs tre kanter. pos = mitt på täckets ovansida. */
const prickar = (farg, b, l, [x, y, z]) => [
  ...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => [x + (s * b) / 2, z - l / 2 + (i * l) / 5])),
  ...[0, 1, 2, 3, 4].map((i) => [x - b / 2 + (i * b) / 4, z + l / 2]),
].map(([px, pz]) => cyl([0.018, 0.018, 0.008], farg, [px, y, pz], { sidor: 8, kant: 0 }));

/** Täcke med vågig kant längs sidorna och prickad söm, som i shoppens bild. */
const tacke = (farg, b, l, [x, y, z]) => [
  lada([b, 0.18, l], farg, [x, y, z], { runda: 0.08 }),
  ...[0, 1, 2, 3].map((i) => cyl([l / 8, l / 8, b - 0.03], farg, [x, y - 0.03, z - l / 2 + (l * (i + 0.5)) / 4],
    { sidor: 14, vrid: [0, 0, Math.PI / 2], skala: [0.13 / (l / 8), 1, 0.96], kant: 0.018 })),
  ...prickar(LJUS[farg], b - 0.18, l - 0.18, [x, y + 0.09, z]),
];
const LJUS = { [GRONT]: "#c9f0dc", [ROSA]: "#ffd3e2" };

export const SOVRUM = {
  sang: {
    yta: [1.5, 2.5], hojd: 0.96,
    sov: { hojd: 0.72, huvud: -0.8, fran: -1.08, till: 1.08, bredd: 1.38, tacke: [BLA, "#ddf0fb"] },
    delar: [
      ...ben(0.6, 1.05, 0.2, TRAM, 0.07),
      lada([1.45, 0.26, 2.35], TRA, [0, 0.3, 0]),
      lada([1.45, 0.84, 0.14], TRA, [0, 0.54, -1.15]), // går fri under fönsterbrädan, också med konturen
      lada([1.45, 0.6, 0.12], TRA, [0, 0.4, 1.15]),
      lada([1.32, 0.22, 2.12], KRAM, [0, 0.5, 0], { runda: 0.09 }),
      lada([1.36, 0.18, 1.4], BLA, [0, 0.58, 0.38], { runda: 0.08 }),
      lada([1.38, 0.12, 0.3], "#ddf0fb", [0, 0.64, -0.28], { runda: 0.05 }),
      lada([0.85, 0.2, 0.42], ROSA, [0, 0.69, -0.8], { runda: 0.09 }),
      ...[[-0.35, 0.2], [0.3, 0.45], [-0.1, 0.8]].map(([x, z]) => cyl([0.05, 0.05, 0.01], GUL, [x, 0.672, z], { kant: 0 })),
      // Hjärtat på gaveln, mellan kudden och gavelns rundade överkant.
      ...[-0.024, 0.024].map((x) => skiva(0.034, 0.02, ROSA, [x, 0.892, -1.075], { kant: 0 })),
      skiva(0.048, 0.02, ROSA, [0, 0.868, -1.075], { sidor: 4, kant: 0 }),
    ],
  },
  enkelsang: {
    yta: [1, 2], hojd: 1,
    sov: { hojd: 0.66, huvud: -0.6, fran: -0.83, till: 0.84, bredd: 0.94, tacke: [GRONT, LJUS[GRONT]] },
    delar: [
      ...ben(0.38, 0.86, 0.2, TRAM, 0.06),
      lada([0.9, 0.2, 1.84], TRA, [0, 0.28, 0]),
      lada([0.94, 0.84, 0.13], TRA, [0, 0.55, -0.9]),
      lada([0.94, 0.5, 0.12], TRA, [0, 0.4, 0.9]),
      lada([0.86, 0.2, 1.68], KRAM, [0, 0.47, 0], { runda: 0.08 }),
      ...tacke(GRONT, 0.92, 1.12, [0, 0.52, 0.27]),
      lada([0.62, 0.18, 0.36], BLA, [0, 0.63, -0.6], { runda: 0.08 }),
    ],
  },
  vaningsang: {
    // Eleven sover i den övre sängen. Den undre syns knappt under den.
    yta: [1.5, 2.5], hojd: 2.2,
    sov: { hojd: 1.8, huvud: -0.78, fran: -1.06, till: 1, bredd: 1.24, tacke: [ROSA, LJUS[ROSA]] },
    delar: [
      ...[[-0.66, -1.12], [0.66, -1.12], [-0.66, 1.06], [0.66, 1.06]].map(([x, z]) => lada([0.12, 2.16, 0.12], TRA, [x, 1.08, z], { runda: 0.04 })),
      ...[[0.5, GRONT, GUL], [1.6, ROSA, BLA]].flatMap(([y, farg, kudde]) => [
        lada([1.3, 0.12, 2.16], TRA, [0, y - 0.14, -0.03], { runda: 0.03 }),
        lada([1.22, 0.24, 2.08], KRAM, [0, y, -0.03], { runda: 0.09 }),
        ...tacke(farg, 1.3, 1.36, [0, y + 0.07, 0.3]),
        lada([0.8, 0.18, 0.38], kudde, [0, y + 0.19, -0.78], { runda: 0.08 }),
      ]),
      ...[-0.66, 0.66].map((x) => ror([x, 1.96, -1.1], [x, 1.96, 1.04], 0.035, TRAM)),
      ror([-0.66, 1.96, -1.12], [0.66, 1.96, -1.12], 0.035, TRAM),
      ...[0.06, 0.5].map((x) => ror([x, 0, 1.18], [x, 1.86, 1.18], 0.035, TRAM, { andar: true })),
      ...[0.3, 0.66, 1.02, 1.38].map((y) => ror([0.06, y, 1.18], [0.5, y, 1.18], 0.028, TRAM)),
    ],
  },
  hangmatta: {
    yta: [2, 1], hojd: 1.4,
    sov: { hojd: 0.62, huvud: -0.38, fran: -0.84, till: 0.8, bredd: 0.92, tacke: ["#f49e4c", "#fde9a8"], langs: "x", stang: [0.585, 0.82] },
    delar: [
      ...[-1, 1].flatMap((s) => [
        // Stolparna står så långt ut att en hög hatt ryms innanför dem.
        ror([s * 0.94, 0, -0.4], [s * 0.94, 1.32, 0], 0.045, TRA),
        ror([s * 0.94, 0, 0.4], [s * 0.94, 1.32, 0], 0.045, TRA),
        kula(0.07, TRA, [s * 0.94, 1.31, 0]),
        ...[-0.32, 0, 0.32].map((z) => ror([s * 0.94, 1.27, 0], [s * 0.58, 0.79, z], 0.012, INK, { sidor: 6, kant: 0 })),
        ror([s * 0.585, 0.78, -0.38], [s * 0.585, 0.78, 0.38], 0.03, TRAM, { andar: true }),
      ]),
      // En mörk list längs varje långsida: kontur utan streck i skarvarna, och duken syns underifrån.
      ...[-0.385, 0.385].flatMap((z) => remsa(DUK.map(([x, y]) => [x, y - 0.024]), 0.05, 0.03, INK, { z, kant: 0 })),
      ...remsa(DUK, 0.05, 0.74, "#f49e4c", { kant: 0 }),
      ...[-0.22, 0.22].flatMap((z) => remsa(DUK.map(([x, y]) => [x, y + 0.027]), 0.01, 0.05, "#fde9a8", { z, kant: 0 })),
      lada([0.24, 0.13, 0.46], BLA, [-0.38, 0.69, 0], { runda: 0.06, vrid: [0, 0, -0.5] }),
    ],
  },
  golvmadrass: {
    yta: [1, 2], hojd: 0.35,
    sov: { hojd: 0.3, huvud: -0.66, fran: -0.98, till: 0.92, bredd: 0.96, tacke: [ROD, "#ffb1b8"] },
    delar: [
      lada([0.9, 0.2, 1.9], KRAM, [0, 0.13, 0], { runda: 0.09 }),
      ...[-0.7, -0.4].flatMap((z) => [-0.45, 0.45].map((x) => kula(0.022, TRAM, [x, 0.13, z], { kant: 0 }))),
      ...[-0.25, 0.25].map((x) => kula(0.022, TRAM, [x, 0.13, 0.95], { kant: 0 })),
      lada([0.94, 0.17, 1.02], ROD, [0, 0.175, 0.39], { runda: 0.07 }),
      ...prickar("#ffb1b8", 0.76, 0.84, [0, 0.262, 0.39]),
      lada([0.62, 0.15, 0.36], LILA, [0, 0.265, -0.66], { runda: 0.07 }),
    ],
  },
  nattduksbord: {
    yta: [0.5, 0.5], hojd: 0.58, bord: 0.58,
    delar: [
      ...ben(0.16, 0.16, 0.18, TRAM, 0.035),
      lada([0.48, 0.4, 0.45], TRA, [0, 0.38, 0]),
      ...[0.29, 0.46].flatMap((y) => [
        ...medKant(lada([0.38, 0.12, 0.04], "#e0b98c", [0, y, 0.23], { runda: 0.02 }), 0.013, 0.02),
        skiva(0.032, 0.01, INK, [0, y, 0.248], { sidor: 14, kant: 0 }),
        kula(0.024, TRAM, [0, y, 0.262], { kant: 0 }),
      ]),
    ],
  },
  dator: {
    yta: [1, 0.5], hojd: 0.6, sort: "smasak",
    delar: [
      cyl([0.16, 0.18, 0.03], "#7e97b8", [0, 0.02, -0.06]),
      lada([0.06, 0.16, 0.05], "#7e97b8", [0, 0.1, -0.08], { runda: 0.02 }),
      lada([0.72, 0.46, 0.06], "#46557a", [0, 0.38, -0.06], { runda: 0.03 }),
      lada([0.63, 0.37, 0.01], "#9bd3ef", [0, 0.38, -0.024], { runda: 0.004, kant: 0, glod: true }),
      skiva(0.05, 0.008, GUL, [-0.18, 0.45, -0.018], { kant: 0, glod: true }),
      ...remsa([[-0.24, 0.27], [-0.1, 0.4], [0.01, 0.31], [0.12, 0.44], [0.24, 0.33]], 0.024, 0.008, "#ffffff", { z: -0.016, kant: 0, glod: true }),
      lada([0.5, 0.035, 0.15], "#a9c2de", [0, 0.02, 0.16], { runda: 0.012, kant: 0.012 }),
      lada([0.4, 0.006, 0.02], INK, [0, 0.039, 0.16], { runda: 0, kant: 0 }),
      kula(0.05, KRAM, [0.34, 0.02, 0.16], { skala: [0.8, 0.5, 1.1], kant: 0.012 }),
    ],
  },
  byra: {
    yta: [1, 0.5], hojd: 0.89, bord: 0.89,
    delar: [
      ...ben(0.36, 0.15, 0.12, TRAM),
      lada([0.95, 0.78, 0.45], TRA, [0, 0.5, 0]),
      ...[0.28, 0.51, 0.74].flatMap((y) => [
        ...medKant(lada([0.8, 0.18, 0.04], "#e0b98c", [0, y, 0.23], { runda: 0.02 }), 0.013, 0.02),
        ...[-0.16, 0.16].flatMap((x) => medKant(skiva(0.03, 0.03, TRAM, [x, y, 0.262], { sidor: 14 }), 0.009, 0.024)),
      ]),
    ],
  },
  skrivbord: {
    yta: [1.5, 1], hojd: 0.79, bord: 0.79,
    delar: [
      ...ben(0.64, 0.38, 0.72, TRAM),
      lada([1.48, 0.1, 0.96], "#c9996b", [0, 0.74, 0], { runda: 0.04 }),
      lada([0.42, 0.4, 0.76], TRA, [0.46, 0.5, 0]),
      ...[0.38, 0.5, 0.62].flatMap((y) => [
        ...medKant(lada([0.36, 0.09, 0.04], TRA, [0.46, y, 0.37], { runda: 0.02 }), 0.012, 0.006),
        lada([0.13, 0.026, 0.02], TRAM, [0.46, y, 0.395], { runda: 0.008, kant: 0 }),
      ]),
    ],
  },
  garderob: {
    yta: [1, 0.5], hojd: 2,
    delar: [
      ...ben(0.36, 0.15, 0.14, TRAM),
      lada([0.94, 1.82, 0.42], TRA, [0, 1.04, -0.035]),
      ...[[-1, ROSA], [1, BLA]].flatMap(([s, farg]) => [
        ...medKant(lada([0.41, 1.68, 0.03], "#e0b98c", [s * 0.215, 1.04, 0.18], { runda: 0.012 }), 0.012, 0.014),
        skiva(0.043, 0.01, INK, [s * 0.07, 1.02, 0.194], { sidor: 14, kant: 0 }),
        kula(0.035, TRAM, [s * 0.07, 1.02, 0.205], { kant: 0 }),
        ...stjarna(0.12, farg, [s * 0.215, 1.45, 0.198], { tjock: 0.012, kant: 0 }),
      ]),
    ],
  },
};
