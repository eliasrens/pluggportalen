// Recept i 3D: julen. Så skrivs ett recept: delar.js. Förlagan är src/jul/jul-art-inne.js.

import { cyl, kula, lada, BLA, GUL, INK, KRAM, LILA, TRA } from "./delar.js";
import { bojtRor, medKant, lutad, ror, skiva, stjarna } from "./former-hem.js";
import { TUNN, friKant, krans, ljus, luta, ogon, paket, prick, varv } from "./former-sasong.js";

export const JULROD = "#d94f4f";
const RODM = "#b23a3f", GRAN = "#3f8c6b", GRANM = "#2f6b55", GRANL = "#58a77f", GULDM = "#d9a72e", SKEN = "#fde9a8";
const PEPPAR = "#c77d45", HALM = "#e8c25a", HALMM = "#c99a33", SNO = "#eef3f8", HUD = "#f6d2b8", TRAM = "#8a6242", VIT = "#ffffff";

const runt = (antal, fn, start = 0) => Array.from({ length: antal }, (_, i) => fn(start + (i * 2 * Math.PI) / antal, i)).flat();
/** Kristyr: en streckad vit linje genom punkterna [x, y], ovanpå något platt. */
const streckad = (punkter, z, farg = VIT, tjock = 0.006) => punkter.map(([x, y, v]) => lada([0.018, tjock * 1.3, 0.008], farg, [x, y, z], { runda: 0, kant: 0, vrid: [0, 0, v] }));

// Pepparkakorna är platta och byggda framifrån. De lutas sedan bakåt på fatet.
const kaka = (r, x, y, val = {}) => skiva(r, 0.02, PEPPAR, [x, y, 0], { sidor: 16, ...val });
const medKristyr = (delar) => delar.flatMap((d) => friKant(d));
const HJARTA = [
  ...medKristyr([kaka(0.034, -0.026, 0.024), kaka(0.034, 0.026, 0.024), kaka(0.062, 0, -0.008, { sidor: 3, vrid: [Math.PI / 2, 0, 0], skala: [1.02, 1, 1] })]),
  ...streckad([[-0.045, 0.02, 1.4], [-0.03, 0.045, 0.4], [0.03, 0.045, -0.4], [0.045, 0.02, -1.4], [-0.028, -0.014, -0.8], [0.028, -0.014, 0.8], [0, -0.04, 0]], 0.013),
];
const STJARNA = [...stjarna(0.062, PEPPAR, [0, 0, 0], { tjock: 0.02, kant: 0.009, fri: true }), ...medKant(skiva(0.014, 0.006, PEPPAR, [0, 0, 0.012], { sidor: 12 }), 0.006, 0.002).map((d) => (d.farg === INK ? { ...d, farg: VIT } : d))];
const GUBBE = [
  ...medKristyr([kaka(0.03, 0, 0.06), kaka(0.034, 0, 0.012, { skala: [0.9, 1, 1.1] }),
    ...[-1, 1].flatMap((s) => [lada([0.055, 0.026, 0.02], PEPPAR, [s * 0.042, 0.022, 0], { runda: 0.009, vrid: [0, 0, s * 0.35] }), lada([0.028, 0.06, 0.02], PEPPAR, [s * 0.02, -0.036, 0], { runda: 0.009, vrid: [0, 0, s * 0.25] })])]),
  ...[[-0.011, 0.066, 0.005], [0.011, 0.066, 0.005], [0, 0.02, 0.006], [0, 0, 0.006]].map(([x, y, r]) => skiva(r, 0.006, VIT, [x, y, 0.012], { sidor: 8, kant: 0 })),
  ...bojtRor([[-0.013, 0.05, 0.012], [0, 0.044, 0.012], [0.013, 0.05, 0.012]], 0.0035, VIT, { sidor: 5, kant: 0 }),
];

/** En strumpa som hänger med överkanten i (x, y). */
const strumpa = (x, y, z, s, farg) => [
  lada([0.15 * s, 0.26 * s, 0.09 * s], farg, [x, y - 0.13 * s, z], { runda: 0.03 * s, kant: 0.014 }),
  kula(0.085 * s, farg, [x + 0.04 * s, y - 0.27 * s, z], { skala: [1.35, 0.85, 0.72], kant: 0.014 }),
  lada([0.18 * s, 0.075 * s, 0.12 * s], VIT, [x, y - 0.005, z], { runda: 0.028 * s, kant: 0.014 }),
  ...[-0.13, -0.18].map((dy) => lada([0.07 * s, 0.016 * s, 0.012], VIT, [x, y + dy * s, z + 0.045 * s], { runda: 0, kant: 0 })),
];

/** Klotet i snögloben. Bilderna ligger på glaset, på fyra håll, för man ser inte in i det. */
const GLOB = { mitt: [0, 0.265, 0], r: [0.135, 0.135, 0.135] };
const UPP = [Math.PI / 2, Math.PI, 0]; // en trekant med spetsen uppåt
const motiv = [
  ...medKant(lada([0.066, 0.056, 0.014], JULROD, [-0.036, 0.25, 0.128], { runda: 0 }), 0.007),
  ...medKant(skiva(0.045, 0.014, JULROD, [-0.036, 0.291, 0.125], { sidor: 3, vrid: UPP, skala: [1, 1, 0.75] }), 0.007),
  lada([0.02, 0.034, 0.014], SKEN, [-0.036, 0.241, 0.132], { runda: 0, kant: 0, glod: true }),
  ...medKant(skiva(0.052, 0.014, GRAN, [0.05, 0.256, 0.122], { sidor: 3, vrid: UPP, skala: [0.72, 1, 1.15] }), 0.007),
];
const LAMPOR = [[-0.8, GUL], [-0.53, JULROD], [-0.26, BLA], [0, GUL], [0.26, "#6fc66f"], [0.53, JULROD], [0.8, LILA]];
const sladd = (x) => -0.09 + 0.27 * x * x;

/** Granens våningar: [radie nertill, höjd vid botten, höjden på våningen, färg]. */
const VANINGAR = [[0.48, 0.38, 0.68, GRAN], [0.4, 0.8, 0.64, GRANL], [0.3, 1.21, 0.72, GRAN]];
/** En punkt på granens yta i våning n, t = 0 längst ner och 1 i toppen. */
const paGran = (n, t, v, ut = 0) => {
  const [r, y, h] = VANINGAR[n], rad = r * (1 - t) + ut;
  return [Math.sin(v) * rad, y + t * h, Math.cos(v) * rad];
};
const girlang = (n, t0, t1, start) => bojtRor(Array.from({ length: 17 }, (_, i) => paGran(n, t0 + ((t1 - t0) * i) / 16, start + (i / 16) * 2 * Math.PI, 0.004)), 0.013, GUL, { sidor: 5, kant: 0 });

const TOMTE = { mitt: [-0.05, 0.345, 0], r: [0.108, 0.1, 0.1] };

export const JUL = {
  "jul-adventsljusstake": {
    yta: [1, 0.5], hojd: 0.5, sort: "smasak", lyser: 0.46,
    delar: [
      cyl([0.43, 0.31, 0.17], JULROD, [0, 0.087, 0], { sidor: 28, skala: [1, 1, 0.36], kant: TUNN }),
      cyl([0.409, 0.401, 0.012], RODM, [0, 0.133, 0], { sidor: 28, skala: [1, 1, 0.364], kant: 0 }),
      // Riset och lingonen.
      ...[-0.33, -0.165, 0, 0.165, 0.33].map((x) => kula(0.095, GRAN, [x, 0.175, 0], { skala: [1.05, 0.5, 1.6 - Math.abs(x) * 1.6], kant: x ? 0.012 : 0 })),
      ...[-0.19, 0, 0.19].flatMap((x) => [-1, 1].map((s) => cyl([0.014, 0.024, 0.03], JULROD, [x, 0.212, s * 0.085], { sidor: 10, kant: 0 }))),
      ...[-0.28, -0.095, 0.095, 0.28].flatMap((x) => ljus([x, 0.19, 0], 0.19, 0.032)),
    ],
  },
  "jul-julstjarna": {
    yta: [0.5, 0], hojd: 0.75, sort: "vagg", lyser: 0.02,
    delar: [
      ror([0, 0.2, 0.03], [0, 0.36, 0.03], 0.008, INK, { sidor: 6, kant: 0 }),
      skiva(0.018, 0.03, TRAM, [0, 0.355, 0.02], { sidor: 10, kant: 0 }),
      ...stjarna(0.255, JULROD, [0, -0.02, 0.045], { tjock: 0.05, glod: true }),
      ...stjarna(0.155, "#f07c6e", [0, -0.02, 0.075], { tjock: 0.02, kant: 0.012, glod: true }),
      ...medKant(skiva(0.05, 0.02, SKEN, [0, -0.02, 0.092], { sidor: 16, glod: true }), 0.01),
      ...runt(5, (v) => skiva(0.015, 0.012, SKEN, [Math.sin(v) * 0.19, -0.02 + Math.cos(v) * 0.19, 0.07], { sidor: 8, kant: 0, glod: true })),
      ...bojtRor([[-0.055, -0.33, 0.03], [0, -0.265, 0.03], [0.055, -0.33, 0.03]], 0.011, GULDM, { sidor: 6, kant: 0 }),
    ],
  },
  "jul-pepparkaksfat": {
    yta: [0.5, 0.5], hojd: 0.2, sort: "smasak",
    delar: [
      // Konturen är en egen platta: runt en så låg och utfälld kant syns den vanliga inte uppifrån.
      cyl([0.253, 0.24, 0.014], INK, [0, 0.018, 0], { sidor: 28, kant: 0 }),
      cyl([0.235, 0.235, 0.02], VIT, [0, 0.026, 0], { sidor: 28, kant: 0 }),
      cyl([0.19, 0.17, 0.012], VIT, [0, 0.006, 0], { sidor: 28, kant: 0 }),
      ...runt(18, (v) => lada([0.034, 0.006, 0.01], "#e48a8a", [Math.sin(v) * 0.2, 0.036, Math.cos(v) * 0.2], { runda: 0, kant: 0, vrid: [0, v, 0] })),
      // Kakorna lutar mot varandra, och en till ligger bakom så att fatet inte är tomt bakifrån.
      ...luta(GUBBE, -0.55, [0, 0.108, -0.045]),
      ...luta(HJARTA, -0.95, [-0.11, 0.085, 0.035]),
      ...luta(STJARNA, -0.95, [0.11, 0.08, 0.035]),
      ...[-0.09, 0.09].flatMap((x) => medKant(cyl([0.045, 0.045, 0.018], PEPPAR, [x, 0.046, -0.12], { sidor: 14 }), 0.009, 0.004)),
    ],
  },
  "jul-julbock": {
    yta: [0.5, 0.5], hojd: 0.5, sort: "smasak",
    delar: [
      ...[-0.115, 0.085].flatMap((x) => [-0.045, 0.045].map((z) => ror([x * 1.12, 0.012, z * 1.25], [x, 0.17, z], 0.021, HALM, { andar: true, kant: 0.015 }))),
      ror([-0.15, 0.2, 0], [0.12, 0.2, 0], 0.068, HALM, { andar: true, sidor: 14, kant: TUNN }),
      ...[-0.075, 0.045].map((x) => ror([x - 0.016, 0.2, 0], [x + 0.016, 0.2, 0], 0.074, JULROD, { andar: true, sidor: 14, kant: 0.009 })),
      ...[-0.7, 0, 0.7].flatMap((v) => [-1, 1].map((s) => ror([-0.12, 0.2 + Math.sin(v) * 0.069, s * Math.cos(v) * 0.069], [0.1, 0.2 + Math.sin(v) * 0.069, s * Math.cos(v) * 0.069], 0.005, HALMM, { sidor: 5, kant: 0 }))),
      ...bojtRor([[-0.15, 0.23, 0], [-0.195, 0.27, 0], [-0.2, 0.33, 0]], 0.014, HALMM, { kant: 0.01 }),
      ror([0.095, 0.21, 0], [0.145, 0.33, 0], 0.034, HALM, { kant: 0.016 }),
      ror([0.114, 0.27, 0], [0.126, 0.297, 0], 0.044, JULROD, { andar: true, sidor: 14, kant: 0.009 }),
      kula(0.052, HALM, [0.165, 0.35, 0], { skala: [1.45, 1, 0.95], vrid: [0, 0, -0.15], kant: TUNN }),
      ...[-1, 1].map((s) => skiva(0.012, 0.012, INK, [0.18, 0.363, s * 0.046], { sidor: 10, kant: 0 })),
      ...[-1, 1].flatMap((s) => bojtRor([[0.14, 0.385, s * 0.02], [0.125, 0.45, s * 0.032], [0.075, 0.49, s * 0.045], [0.015, 0.485, s * 0.055], [-0.02, 0.45, s * 0.06]], 0.014, HALMM, { sidor: 8, kant: 0.01 })),
      kula(0.018, HALMM, [0.17, 0.29, 0], { skala: [0.8, 1.5, 0.8], kant: 0 }),
    ],
  },
  "jul-tomtefigur": {
    yta: [0.5, 0.5], hojd: 0.6, sort: "smasak",
    delar: [
      cyl([0.095, 0.17, 0.27], JULROD, [-0.05, 0.15, 0], { sidor: 22, kant: TUNN }),
      cyl([0.172, 0.178, 0.04], SNO, [-0.05, 0.026, 0], { sidor: 22, kant: 0.01 }),
      kula(0.105, HUD, TOMTE.mitt, { kant: 0.014 }),
      // Skägget.
      kula(0.105, VIT, [-0.05, 0.255, 0.06], { skala: [0.98, 1.1, 0.72], kant: 0.014 }),
      kula(0.024, "#f2a08f", [-0.05, 0.345, 0.115], { kant: 0.009 }),
      ...ogon(TOMTE, 0.42, 0.2, 0.015),
      // Luvan.
      cyl([0.122, 0.122, 0.05], VIT, [-0.05, 0.43, 0], { sidor: 20, kant: 0.014 }),
      cyl([0.062, 0.108, 0.1], JULROD, [-0.045, 0.48, 0], { sidor: 18, kant: 0.014 }),
      ror([-0.04, 0.52, 0], [0.06, 0.565, 0], [0.03, 0.062], JULROD, { sidor: 14, kant: 0.014 }),
      kula(0.036, VIT, [0.08, 0.555, 0], { kant: 0.012 }),
      ...paket([0.17, 0.005, 0.06], [0.11, 0.1, 0.11], GRAN, GUL),
    ],
  },
  "jul-julstrumpa": {
    yta: [0.5, 0], hojd: 0.75, sort: "vagg",
    delar: [
      ...medKant(skiva(0.03, 0.03, TRAM, [-0.1, 0.33, 0.018], { sidor: 12 }), 0.012, 0.01),
      ror([-0.1, 0.33, 0.02], [-0.1, 0.24, 0.06], 0.012, TRAM, { sidor: 8, kant: 0 }),
      // Polkagrisen.
      ...bojtRor([[0.03, 0.2, 0.07], [0.03, 0.29, 0.07], [0.045, 0.325, 0.07], [0.08, 0.335, 0.07], [0.105, 0.31, 0.07]], 0.022, VIT, { kant: 0.013 }),
      ...[[0.03, 0.262, 0], [0.036, 0.305, 0.4], [0.064, 0.331, 1.2], [0.095, 0.322, 2.2]].map(([x, y, v]) => cyl([0.0235, 0.0235, 0.018], JULROD, [x, y, 0.07], { sidor: 10, vrid: [0, 0, -v], kant: 0 })),
      lada([0.23, 0.36, 0.12], JULROD, [-0.05, 0.02, 0.075], { runda: 0.05, kant: 0.02 }),
      kula(0.12, JULROD, [-0.04, -0.2, 0.075], { skala: [1.05, 1.05, 0.55], kant: 0.02 }),
      kula(0.1, JULROD, [0.08, -0.235, 0.075], { skala: [1.25, 0.85, 0.62], kant: 0.02 }),
      lada([0.29, 0.11, 0.15], VIT, [-0.05, 0.19, 0.08], { runda: 0.045, kant: 0.02 }),
      ...[0.07, -0.01].map((y) => lada([0.12, 0.022, 0.012], VIT, [-0.05, y, 0.136], { runda: 0, kant: 0 })),
      skiva(0.018, 0.012, VIT, [-0.06, -0.16, 0.139], { sidor: 10, kant: 0 }), skiva(0.018, 0.012, VIT, [0.06, -0.22, 0.137], { sidor: 10, kant: 0 }),
    ],
  },
  "jul-snoglob": {
    yta: [0.5, 0.5], hojd: 0.4, sort: "smasak",
    delar: [
      cyl([0.095, 0.14, 0.14], TRA, [0, 0.071, 0], { sidor: 24, kant: TUNN }),
      ...krans(0.123, 0.06, 0.008, TRAM, { bitar: 24, sidor: 5 }),
      kula(0.135, "#bfe1f7", GLOB.mitt, { kant: 0.02 }),
      // Snön är ett lika stort klot lite längre ner: det sticker ut bara där det ska ligga snö.
      kula(0.1285, SNO, [0, 0.235, 0], { kant: 0 }),
      ...runt(4, (v) => varv(motiv, v)),
      ...runt(3, (v) => [...prick(GLOB, v - 0.5, 0.85, 0.028, VIT, { form: [1.6, 0.5] }),
        ...[[0.35, 0.62], [-0.1, 0.72], [1, 0.3], [-0.95, 0.35]].flatMap(([a, h]) => prick(GLOB, v + a, h, 0.009, VIT, { sidor: 6 }))]),
    ],
  },
  "jul-ljusslinga": {
    yta: [2, 0], hojd: 0.5, sort: "vagg", lyser: 0.03,
    delar: [
      ...bojtRor([-0.97, -0.8, -0.53, -0.26, 0, 0.26, 0.53, 0.8, 0.97].map((x) => [x, sladd(x), 0.04]), 0.014, GRANM, { sidor: 8, kant: 0.006 }),
      ...LAMPOR.flatMap(([x, farg]) => [
        cyl([0.034, 0.034, 0.05], GRANM, [x, sladd(x) - 0.02, 0.055], { sidor: 10, kant: 0.011 }),
        kula(0.06, farg, [x, sladd(x) - 0.108, 0.065], { skala: [0.95, 1.35, 0.95], kant: 0.012, glod: true }),
      ]),
    ],
  },
  "jul-mistel": {
    yta: [0.5, 0], hojd: 0.5, sort: "vagg",
    delar: [
      skiva(0.018, 0.03, TRAM, [0, 0.235, 0.02], { sidor: 10, kant: 0 }),
      lada([0.024, 0.12, 0.012], JULROD, [0, 0.175, 0.045], { runda: 0, kant: 0.006 }),
      ...[[-0.06, -0.15], [0, -0.18], [0.06, -0.15]].map(([x, y]) => ror([0, 0.1, 0.05], [x, y, 0.055], 0.012, GRANM, { sidor: 6, kant: 0 })),
      ...[[-0.115, -0.03, 0.35], [0.115, -0.03, -0.35], [-0.145, -0.115, -0.25], [0.145, -0.115, 0.25], [-0.06, 0.02, 0.6], [0.06, 0.02, -0.6], [0, -0.18, 1.57]].map(([x, y, v]) =>
        medKant(cyl([1, 1, 0.022], GRANL, [x, y, 0.06 - Math.abs(v) * 0.012], { sidor: 8, vrid: [Math.PI / 2, -v, 0], skala: [0.08, 1, 0.034] }), 0.012, 0.008)).flat(),
      ...[[0, -0.145, 0.085], [-0.045, -0.105, 0.08], [0.045, -0.105, 0.08], [0, -0.07, 0.085]].map(([x, y, z]) => kula(0.03, VIT, [x, y, z], { kant: 0.01 })),
      // Rosetten.
      ...[-1, 1].flatMap((s) => [
        cyl([0.055, 0.016, 0.1], JULROD, [s * 0.062, 0.125, 0.07], { sidor: 10, vrid: [0, 0, -s * 1.35], skala: [1, 1, 0.5], kant: 0.012 }),
        ror([s * 0.01, 0.1, 0.075], [s * 0.055, 0.02, 0.09], [0.024, 0.012], JULROD, { sidor: 8, andar: true, kant: 0.01 }),
      ]),
      kula(0.027, RODM, [0, 0.12, 0.085], { kant: 0.01 }),
    ],
  },
  "jul-julmatta": {
    yta: [2.5, 2], hojd: 0.03, sort: "matta",
    delar: [
      cyl([1.2, 1.2, 0.03], JULROD, [0, 0.02, 0], { sidor: 40, skala: [1, 1, 0.8], kant: 0.02 }),
      ...runt(30, (v) => lada([0.12, 0.012, 0.045], VIT, [Math.sin(v) * 1.04, 0.032, Math.cos(v) * 0.82], { runda: 0, kant: 0, vrid: [0, Math.atan2(Math.sin(v) * 0.82, Math.cos(v) * 1.04), 0] })),
      ...medKant(cyl([0.76, 0.76, 0.03], RODM, [0, 0.028, 0], { sidor: 40, skala: [1, 1, 0.78] }), 0.018),
      cyl([0.6, 0.6, 0.03], GRAN, [0, 0.034, 0], { sidor: 36, skala: [1, 1, 0.78], kant: 0 }),
      cyl([0.51, 0.51, 0.03], RODM, [0, 0.04, 0], { sidor: 36, skala: [1, 1, 0.76], kant: 0 }),
      ...stjarna(0.2, GUL, [0, 0.055, 0], { tjock: 0.012, kant: 0, ligger: true }),
      ...[[-0.88, -0.08, 0.075, VIT], [0.88, 0.08, 0.075, VIT], [-0.5, 0.52, 0.06, SKEN], [0.5, -0.52, 0.06, SKEN]].flatMap(([x, z, r, farg]) =>
        [[0.24, 1], [1, 0.24]].map(([a, b]) => cyl([1, 1, 0.01], farg, [x, 0.041, z], { sidor: 4, skala: [r * a, 1, r * b], kant: 0 }))),
    ],
  },
  "jul-oppen-spis": {
    yta: [1.5, 0.5], hojd: 1.3, bord: 1.3, lyser: 0.4,
    delar: [
      // Muren runt eldstaden.
      ...[-1, 1].map((s) => lada([0.32, 1.17, 0.36], "#c9675a", [s * 0.52, 0.595, -0.01], { runda: 0.02 })),
      lada([1.3, 0.5, 0.4], "#c9675a", [0, 0.93, -0.03], { runda: 0.02, kant: 0 }),
      lada([1.38, 1.18, 0.08], "#c9675a", [0, 0.595, -0.19], { runda: 0.02 }),
      lada([0.8, 0.72, 0.02], "#3e3445", [0, 0.37, -0.145], { runda: 0, kant: 0 }),
      lada([0.8, 0.03, 0.32], "#3e3445", [0, 0.02, 0], { runda: 0, kant: 0 }),
      ...[-1, 1].flatMap((s) => [
        lada([0.02, 0.68, 0.34], "#3e3445", [s * 0.36, 0.34, -0.01], { runda: 0, kant: 0.008 }),
        lada([0.2, 0.07, 0.385], "#c9675a", [s * 0.29, 0.655, -0.03], { runda: 0, vrid: [0, 0, -s * 0.75], kant: 0.012 }),
      ]),
      // Fogarna.
      ...[[-0.52, 0.27, 0.32], [-0.52, 0.49, 0.32], [0.52, 0.27, 0.32], [0.52, 0.49, 0.32], [0, 0.93, 1.3]].map(([x, y, b]) => lada([b - 0.03, 0.022, 0.012], "#a4473f", [x, y, 0.17], { runda: 0, kant: 0 })),
      ...[[-0.52, 0.38], [0.52, 0.38], [-0.45, 0.15], [0.59, 0.15], [-0.3, 1.03], [0.12, 1.03], [-0.12, 0.82], [0.3, 0.82], [-0.6, 0.6], [0.45, 0.6]].map(([x, y]) => lada([0.022, 0.2, 0.012], "#a4473f", [x, y, 0.169], { runda: 0, kant: 0 })),
      // Elden och veden.
      ...[[0, 0.17, 0.42, "#f49e4c", 0], [-0.1, 0.11, 0.28, "#f49e4c", 0.03], [0.11, 0.11, 0.32, "#f49e4c", 0.02], [0, 0.1, 0.24, GUL, 0.09]].map(([x, r, h, farg, z]) =>
        cyl([0.004, r, h], farg, [x, 0.08 + h / 2, z], { sidor: 10, skala: [1, 1, 0.55], kant: 0.015, glod: true })),
      ror([-0.22, 0.06, 0.08], [0.22, 0.09, 0.1], 0.036, TRAM, { andar: true, kant: 0.015 }),
      ror([-0.2, 0.1, 0.11], [0.22, 0.055, 0.06], 0.034, TRAM, { andar: true, kant: 0.015 }),
      // Hyllan, med riset på framkanten så att det går att ställa saker på den.
      lada([1.48, 0.1, 0.48], TRA, [0, 1.25, 0], { runda: 0.02 }),
      ...bojtRor([-0.38, -0.25, -0.12, 0, 0.12, 0.25, 0.38].map((x) => [x, 1.215 + 0.25 * x * x, 0.24]), 0.03, GRAN, { kant: 0.012 }),
      ...[-0.18, 0.18].flatMap((x) => medKant(skiva(0.024, 0.03, JULROD, [x, 1.225, 0.263], { sidor: 12 }), 0.009)),
      ...[-1, 1].flatMap((s) => ljus([s * 0.69, 1.3, -0.19], 0.1, 0.028)),
      ...strumpa(-0.54, 1.17, 0.215, 1, JULROD), ...strumpa(0, 1.15, 0.21, 0.8, GRAN), ...strumpa(0.5, 1.17, 0.215, 1, BLA),
    ],
  },
  "jul-julgran": {
    yta: [1, 1], hojd: 2.2, lyser: 1.3,
    delar: [
      cyl([0.19, 0.14, 0.26], JULROD, [0, 0.135, 0], { sidor: 16 }),
      cyl([0.06, 0.06, 0.2], TRAM, [0, 0.34, 0], { sidor: 10, kant: 0 }),
      ...VANINGAR.map(([r, y, h, farg]) => cyl([0.004, r, h], farg, [0, y + h / 2, 0], { sidor: 20 })),
      ...girlang(0, 0.14, 0.36, 0.4), ...girlang(1, 0.14, 0.36, 2), ...girlang(2, 0.16, 0.42, 3.4),
      // Kulorna sitter runt om, i ett varv per våning.
      ...[[0, 0.06, 5, 0.3], [1, 0.07, 4, 0.75], [2, 0.09, 3, 0.1]].flatMap(([n, t, antal, start]) => runt(antal, (v, i) => {
        const farg = [JULROD, GUL, BLA, LILA][(i + n) % 4], plats = paGran(n, t, v, 0.012);
        const bakom = paGran(n, t, v, -0.004);
        return [skiva(0.066, 0.02, INK, bakom, { sidor: 14, vrid: lutad(v, 1.1), kant: 0 }), kula(0.054, farg, plats, { kant: 0, glod: true })];
      }, start)),
      ...stjarna(0.16, GUL, [0, 1.98, 0], { tjock: 0.05, fri: true, glod: true }),
      ...paket([-0.33, 0.005, 0.32], [0.24, 0.17, 0.2], BLA, JULROD), ...paket([0.33, 0.005, 0.34], [0.26, 0.14, 0.2], GUL, JULROD),
    ],
  },
};
