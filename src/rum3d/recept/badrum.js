// Recept i 3D: badrummet. Så skrivs ett recept: delar.js.

import { INK, ROD, GUL, ROSA, BLA, TRA, cyl, kula, lada } from "./delar.js";
import { bojtRor, medKant, ror, skiva, stjarna } from "./former-hem.js";

// Färgerna är dagens bilders (art-furniture-badrum.js).
const VIT = "#ffffff", SKUGGA = "#dce7f2", KROM = "#c6d6e8", KROMM = "#a9c2de";
const LJUSBLA = "#c9eefb", KAR = "#a6dcf2", MORK = "#46557a", GRONT = "#6fc66f";
const TRAM = "#8a6242", TRAL = "#e0b98c", LJUSROSA = "#ffb1b8";
const SMAL = 0.016; // konturen på små delar

/** Platta med rundade hörn som ligger på golvet. `r` = hörnens radie. */
const rundPlatta = (b, d, r, tjock, farg, y) => [
  lada([b - 2 * r, tjock, d], farg, [0, y, 0], { runda: 0, kant: 0 }),
  lada([b, tjock, d - 2 * r], farg, [0, y, 0], { runda: 0, kant: 0 }),
  ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => cyl([r, r, tjock], farg, [x * (b / 2 - r), y, z * (d / 2 - r)], { sidor: 20, kant: 0 })),
];

/** Oval platta eller kon. b och d är hela bredden och djupet upptill, `ner` hur stor den är nertill mot upptill. */
const oval = (b, d, h, farg, [x, y, z], { ner = 1, ...val } = {}) =>
  cyl([1, ner, h], farg, [x, y, z], { sidor: 28, skala: [b / 2, 1, d / 2], ...val });

/** Punkten vid vinkeln v på en oval. */
const pa = (b, d, y, v) => [(Math.sin(v) * b) / 2, y, (Math.cos(v) * d) / 2];
const varv = (antal, fran = 0) => Array.from({ length: antal }, (_, i) => fran + (i * 2 * Math.PI) / antal);

const droppe = (x, y, z) => cyl([0.002, 0.02, 0.055], BLA, [x, y, z], { sidor: 8, kant: 0.008 });

/** En handduk som hänger över en stång, lika på båda sidor. Raderna går runt om. */
const handduk = (b, h, farg, ljus, [x, y, z], rader) => [
  lada([b, h, 0.09], farg, [x, y, z], { runda: 0.04, kant: 0.02 }),
  lada([b - 0.01, 0.012, 0.097], INK, [x, y + rader[0], z], { runda: 0, kant: 0 }),
  lada([b - 0.09, 0.035, 0.097], ljus, [x, y + rader[1], z], { runda: 0, kant: 0 }),
];

/** Tvättmaskinens framsida och baksida. Delarna är platta och ligger på plåten. */
const FRAM = 0.45, LUCKA = [0, 0.37];

export const BADRUM = {
  badrumsmatta: {
    yta: [1.5, 1], hojd: 0.03, sort: "matta",
    delar: [
      ...[-0.24, 0, 0.24].flatMap((z) => [-1, 1].map((s) => lada([0.08, 0.014, 0.02], INK, [s * 0.69, 0.008, z], { runda: 0, kant: 0 }))),
      ...rundPlatta(1.36, 0.92, 0.3, 0.012, INK, 0.006),
      ...rundPlatta(1.31, 0.87, 0.275, 0.012, BLA, 0.011),
      ...rundPlatta(1.13, 0.69, 0.2, 0.006, INK, 0.017),
      ...rundPlatta(1.1, 0.66, 0.185, 0.006, KAR, 0.02),
      // Sömmen: streck längs de fyra raka kanterna.
      ...[-1, 1].flatMap((s) => [
        ...[-3, -2, -1, 0, 1, 2, 3].map((i) => lada([0.06, 0.004, 0.014], VIT, [i * 0.115, 0.024, s * 0.27], { runda: 0, kant: 0 })),
        ...[-1, 0, 1].map((i) => lada([0.014, 0.004, 0.06], VIT, [s * 0.49, 0.024, i * 0.115], { runda: 0, kant: 0 })),
      ]),
      ...[[-0.31, 0.02, 0.075], [-0.17, -0.12, 0.04], [0.26, 0.04, 0.09], [0.4, -0.13, 0.045], [0.02, 0.12, 0.036]].flatMap(([x, z, r]) => [
        cyl([r, r, 0.004], INK, [x, 0.0245, z], { sidor: 20, kant: 0 }),
        cyl([r - 0.012, r - 0.012, 0.004], VIT, [x, 0.0275, z], { sidor: 20, kant: 0 }),
        ...(r > 0.07 ? [cyl([r * 0.22, r * 0.22, 0.003], LJUSBLA, [x - r * 0.35, 0.031, z - r * 0.35], { sidor: 10, kant: 0 })] : []),
      ]),
    ],
  },
  tvattkorg: {
    yta: [0.5, 0.5], hojd: 0.7,
    delar: [
      cyl([0.215, 0.165, 0.48], TRAL, [0, 0.24, 0], { sidor: 24, kant: 0.02 }),
      ...[0.1, 0.22, 0.34].map((y) => cyl([0.171 + y * 0.104 + 0.003, 0.171 + y * 0.104, 0.028], TRA, [0, y, 0], { sidor: 24, kant: 0 })),
      ...varv(12, 0.26).map((v) => ror(pa(0.342, 0.342, 0.03, v), pa(0.434, 0.434, 0.47, v), 0.008, TRA, { sidor: 6, kant: 0 })),
      cyl([0.24, 0.24, 0.07], TRA, [0, 0.49, 0], { sidor: 24, kant: 0.02 }),
      cyl([0.2, 0.2, 0.01], TRAM, [0, 0.523, 0], { sidor: 24, kant: 0 }),
      // Den röda strumpan med ljus rand, och den gröna tröjan.
      ...bojtRor([[-0.1, 0.5, 0], [-0.11, 0.6, 0.01], [-0.045, 0.645, 0.05]], 0.062, ROD, { sidor: 14, kant: SMAL }),
      kula(0.062, ROD, [-0.045, 0.645, 0.05], { kant: SMAL }),
      ror([-0.103, 0.545, 0.004], [-0.106, 0.57, 0.006], 0.066, LJUSROSA, { sidor: 14, kant: 0 }),
      lada([0.2, 0.2, 0.22], GRONT, [0.085, 0.57, -0.05], { runda: 0.09, kant: SMAL, vrid: [0, 0.2, -0.35] }),
      ror([0.12, 0.6, 0.04], [0.16, 0.53, 0.13], [0.045, 0.055], GRONT, { sidor: 12, andar: true, kant: SMAL }),
    ],
  },
  handdukstork: {
    yta: [1, 0.5], hojd: 1.2,
    delar: [
      ...[-0.38, 0.38].flatMap((x) => [
        ror([x, 0.03, -0.19], [x, 0.03, 0.19], 0.03, TRAM, { andar: true, kant: 0.02 }),
        ror([x, 0.03, 0], [x, 1.13, 0], 0.032, TRA, { kant: 0.02 }),
        kula(0.05, TRAL, [x, 1.15, 0], { kant: SMAL }),
      ]),
      ...[1.06, 0.6].map((y) => ror([-0.38, y, 0], [0.38, y, 0], 0.024, TRAM, { kant: SMAL })),
      ...handduk(0.6, 0.44, ROSA, LJUSROSA, [0, 0.89, 0], [0.12, -0.1]),
      ...handduk(0.44, 0.42, BLA, LJUSBLA, [0, 0.43, 0], [0.11, -0.11]),
      // Fransarna.
      ...[-0.14, 0, 0.14].map((x) => lada([0.014, 0.05, 0.03], INK, [x, 0.19, 0], { runda: 0, kant: 0 })),
    ],
  },
  toalett: {
    yta: [0.5, 1], hojd: 0.9, sitt: [0.46, 0.12],
    delar: [
      lada([0.24, 0.32, 0.5], VIT, [0, 0.16, -0.1], { runda: 0.05, kant: 0.02 }),
      lada([0.27, 0.24, 0.26], VIT, [0, 0.32, -0.23], { runda: 0.04, kant: 0.02 }), // bär cisternen, och når fram till skålen
      oval(0.44, 0.62, 0.26, VIT, [0, 0.29, 0.13], { ner: 0.6, kant: 0.02 }),
      oval(0.42, 0.59, 0.03, SKUGGA, [0, 0.33, 0.13], { ner: 0.97, kant: 0 }),
      lada([0.42, 0.42, 0.2], VIT, [0, 0.62, -0.35], { runda: 0.05, kant: 0.02 }),
      lada([0.34, 0.13, 0.214], SKUGGA, [0, 0.52, -0.35], { runda: 0.02, kant: 0 }),
      lada([0.48, 0.07, 0.26], VIT, [0, 0.83, -0.35], { runda: 0.03, kant: 0.02 }),
      cyl([0.045, 0.045, 0.03], KROM, [0, 0.878, -0.35], { sidor: 14, kant: 0.012 }),
      ...medKant(lada([0.1, 0.035, 0.03], KROMM, [0.12, 0.7, -0.245], { runda: 0.014 }), 0.01, 0.006),
      ...stjarna(0.055, ROSA, [-0.12, 0.67, -0.244], { tjock: 0.012, kant: 0.01 }),
      // Den blå sitsen, med hålet ner till vattnet.
      oval(0.48, 0.66, 0.05, BLA, [0, 0.435, 0.13], { kant: 0.02 }),
      oval(0.28, 0.42, 0.006, INK, [0, 0.46, 0.15], { kant: 0 }),
      oval(0.255, 0.395, 0.006, SKUGGA, [0, 0.4635, 0.15], { kant: 0 }),
      oval(0.15, 0.22, 0.006, KAR, [0, 0.467, 0.17], { kant: 0 }),
    ],
  },
  handfat: {
    yta: [1, 0.5], hojd: 1.7,
    delar: [
      oval(0.22, 0.2, 0.66, VIT, [0, 0.33, 0], { ner: 1.7, kant: 0.022 }),
      oval(0.88, 0.44, 0.26, VIT, [0, 0.72, 0], { ner: 0.45, kant: 0.022 }),
      oval(0.8, 0.4, 0.07, SKUGGA, [0, 0.745, 0], { ner: 0.92, kant: 0 }),
      oval(0.94, 0.48, 0.08, VIT, [0, 0.88, 0], { kant: 0.022 }),
      ...medKant(oval(0.5, 0.25, 0.006, SKUGGA, [0, 0.921, 0.07]), 0.02, 0.003),
      cyl([0.022, 0.022, 0.006], KROMM, [0, 0.925, 0.07], { sidor: 12, kant: 0 }),
      // Kranen, rött för varmt och blått för kallt.
      ...bojtRor([[0, 0.92, -0.12], [0, 1.03, -0.12], [0, 1.075, -0.085], [0, 1.075, -0.01], [0, 1.04, 0.01]], 0.024, KROMM, { kant: SMAL }),
      ...[[-0.13, ROD], [0.13, BLA]].map(([x, farg]) => kula(0.04, farg, [x, 0.95, -0.12], { kant: 0.012 })),
      // Muggen med tandborsten, och tvålen.
      cyl([0.062, 0.055, 0.13], GRONT, [-0.33, 0.985, -0.02], { kant: SMAL }),
      cyl([0.05, 0.05, 0.004], INK, [-0.33, 1.05, -0.02], { kant: 0 }),
      ror([-0.32, 1, -0.02], [-0.38, 1.17, -0.02], 0.015, GUL, { andar: true, kant: 0.01 }),
      lada([0.15, 0.06, 0.09], ROSA, [0.34, 0.95, 0.01], { runda: 0.028, kant: SMAL }),
      // Spegeln på sin stång. Baksidan är trä.
      ror([0, 0.9, -0.17], [0, 1.3, -0.17], 0.026, KROMM, { kant: SMAL }),
      skiva(1, 0.05, GUL, [0, 1.42, -0.17], { sidor: 28, skala: [0.33, 1, 0.255], kant: 0.022 }),
      ...medKant(skiva(1, 0.012, LJUSBLA, [0, 1.42, -0.143], { sidor: 28, skala: [0.25, 1, 0.18] }), 0.012, 0.004),
      skiva(1, 0.01, INK, [0, 1.42, -0.194], { sidor: 28, skala: [0.24, 1, 0.182], kant: 0 }),
      skiva(1, 0.012, TRA, [0, 1.42, -0.196], { sidor: 28, skala: [0.23, 1, 0.172], kant: 0 }),
      ...[[-0.1, 1.4, 0.2], [-0.02, 1.4, 0.24]].map(([x, y, l]) => lada([0.022, l, 0.004], VIT, [x, y + 0.02, -0.134], { runda: 0, kant: 0, vrid: [0, 0, -0.7] })),
    ],
  },
  dusch: {
    yta: [1, 1], hojd: 2.1,
    delar: [
      lada([0.96, 0.14, 0.96], VIT, [0, 0.07, 0], { runda: 0.05, kant: 0.02 }),
      lada([0.8, 0.01, 0.78], SKUGGA, [0, 0.139, 0.02], { runda: 0, kant: 0 }),
      cyl([0.05, 0.05, 0.006], KROMM, [0.08, 0.147, 0.02], { sidor: 14, kant: 0 }),
      // Kakelväggen. Baksidan är vit med två räls.
      lada([0.94, 1.95, 0.07], LJUSBLA, [0, 1.1, -0.42], { runda: 0.02, kant: 0.022 }),
      ...[0.5, 0.86, 1.22, 1.58, 1.94].map((y) => lada([0.93, 0.02, 0.006], KAR, [0, y, -0.384], { runda: 0, kant: 0 })),
      ...[-0.16, 0.16].map((x) => lada([0.02, 1.92, 0.006], KAR, [x, 1.1, -0.3835], { runda: 0, kant: 0 })),
      lada([0.93, 1.92, 0.01], SKUGGA, [0, 1.1, -0.453], { runda: 0, kant: 0 }),
      ...[0.72, 1.45].map((y) => lada([0.86, 0.022, 0.006], KROMM, [0, y, -0.459], { runda: 0, kant: 0 })),
      // Röret, vredet och munstycket med vattnet.
      ...bojtRor([[-0.27, 0.14, -0.33], [-0.27, 1.72, -0.33], [-0.22, 1.86, -0.3], [-0.1, 1.9, -0.2], [0.04, 1.9, -0.08], [0.06, 1.84, -0.06]], 0.026, KROMM, { kant: SMAL }),
      ...medKant(skiva(0.055, 0.03, GUL, [-0.27, 0.86, -0.3], { sidor: 16 }), 0.012, 0.01),
      cyl([0.05, 0.16, 0.13], KROM, [0.06, 1.76, -0.06], { kant: 0.02 }),
      ...[[-0.05, 1.6, 0], [0.07, 1.54, 0.03], [0.16, 1.62, -0.08], [0, 1.36, -0.1], [0.13, 1.3, 0], [0.05, 1.08, -0.04], [-0.04, 0.82, 0.02], [0.14, 0.72, -0.08]].map((p) => droppe(...p)),
      // Glasdörren: en ram. Glaset syns som två blänk som går från kant till kant.
      ...[0, 0.42].map((x) => ror([x, 0.14, 0.42], [x, 2.05, 0.42], 0.022, "#e8f6fc", { kant: SMAL })),
      ...[0.16, 2.05].map((y) => ror([-0.01, y, 0.42], [0.43, y, 0.42], 0.022, "#e8f6fc", { andar: true, kant: SMAL })),
      ...[[0.95, 1.6], [0.72, 1.37]].map(([a, b]) => ror([0.01, a, 0.42], [0.41, b, 0.42], 0.013, VIT, { sidor: 6, kant: 0 })),
      ror([0.44, 2.05, 0.42], [0.44, 2.05, -0.42], 0.018, "#e8f6fc", { kant: SMAL }),
      ...medKant(lada([0.04, 0.24, 0.04], KROMM, [0.04, 1.02, 0.45], { runda: 0.018 }), 0.012, 0.006),
    ],
  },
  badkar: {
    yta: [2, 1], hojd: 0.95,
    delar: [
      // Fyra lejontassar.
      ...[[-0.6, -0.24], [-0.6, 0.24], [0.6, -0.24], [0.6, 0.24]].flatMap(([x, z]) => [
        cyl([0.09, 0.06, 0.2], GUL, [x, 0.12, z], { sidor: 12, kant: 0.02 }),
        lada([0.15, 0.06, 0.16], GUL, [x, 0.03, z + Math.sign(z) * 0.03], { runda: 0.03, kant: 0.018 }),
        ...[-0.03, 0.03].map((dx) => lada([0.01, 0.045, 0.012], INK, [x + dx, 0.03, z + Math.sign(z) * 0.108], { runda: 0, kant: 0 })),
      ]),
      oval(1.78, 0.84, 0.42, KAR, [0, 0.37, 0], { ner: 0.74, kant: 0.024 }),
      oval(1.555, 0.734, 0.14, BLA, [0, 0.245, 0], { ner: 0.92, kant: 0 }),
      ...varv(26).map((v) => ror(pa(1.61, 0.76, 0.45, v), pa(1.655, 0.782, 0.45, v), 0.014, VIT, { sidor: 6, kant: 0 })),
      oval(1.9, 0.94, 0.08, VIT, [0, 0.6, 0], { kant: 0.024 }),
      ...medKant(oval(1.7, 0.76, 0.008, KAR, [0, 0.641, 0]), 0.015, 0.004),
      ...[[-0.56, 0.04, 0.14], [-0.32, -0.08, 0.17], [-0.06, 0.07, 0.16], [0.21, -0.07, 0.18], [0.47, 0.06, 0.13]].map(([x, z, r]) =>
        kula(r, VIT, [x, 0.65 + r * 0.45, z], { kant: SMAL })),
      // Kranen i högra änden, med gult vred och en droppe.
      ...bojtRor([[0.87, 0.6, 0], [0.87, 0.86, 0], [0.82, 0.92, 0], [0.7, 0.92, 0], [0.67, 0.88, 0]], 0.032, KROMM, { kant: SMAL }),
      ror([0.87, 0.77, 0], [0.94, 0.77, 0], 0.016, KROMM, { kant: 0.01 }),
      kula(0.045, GUL, [0.95, 0.77, 0], { kant: 0.014 }),
      droppe(0.67, 0.82, 0),
    ],
  },
  tvattmaskin: {
    yta: [1, 1], hojd: 0.9, bord: 0.9,
    delar: [
      ...[[-0.33, -0.33], [-0.33, 0.33], [0.33, -0.33], [0.33, 0.33]].map(([x, z]) => cyl([0.05, 0.05, 0.05], KROMM, [x, 0.025, z], { sidor: 10, kant: SMAL })),
      lada([0.92, 0.86, 0.9], VIT, [0, 0.47, 0], { runda: 0.05, kant: 0.024 }),
      lada([0.925, 0.014, 0.905], INK, [0, 0.69, 0], { runda: 0, kant: 0 }), // linjen under panelen går runt om
      lada([0.8, 0.12, 0.006], SKUGGA, [0, 0.13, FRAM], { runda: 0, kant: 0 }),
      // Panelen: lampor, ruta och vred.
      ...[[-0.33, GRONT], [-0.22, GUL]].map(([x, farg]) => skiva(0.035, 0.012, farg, [x, 0.785, FRAM], { sidor: 14, kant: 0 })),
      ...medKant(lada([0.2, 0.1, 0.016], MORK, [-0.01, 0.785, FRAM + 0.002], { runda: 0.006 }), 0.012, 0.005),
      lada([0.1, 0.018, 0.004], LJUSBLA, [-0.01, 0.785, FRAM + 0.012], { runda: 0, kant: 0 }),
      ...medKant(skiva(0.06, 0.04, KROMM, [0.27, 0.785, FRAM + 0.01], { sidor: 18 }), 0.012, 0.012),
      ror([0.27, 0.785, FRAM + 0.031], [0.297, 0.825, FRAM + 0.031], 0.007, INK, { sidor: 6, kant: 0 }),
      // Luckan med tvätt, vatten och bubblor.
      ...medKant(skiva(0.27, 0.05, KROM, [...LUCKA, FRAM + 0.01], { sidor: 28 }), 0.02, 0.012),
      ...medKant(skiva(0.185, 0.012, BLA, [...LUCKA, FRAM + 0.036], { sidor: 28 }), 0.014, 0.004),
      ...[-0.09, 0, 0.09].map((x, i) => skiva(0.075, 0.004, "#5aaed8", [x, LUCKA[1] - 0.06 - (i % 2) * 0.025, FRAM + 0.044 + i * 0.0015], { sidor: 16, kant: 0 })),
      skiva(0.047, 0.004, ROSA, [-0.07, LUCKA[1] - 0.1, FRAM + 0.0505], { sidor: 16, kant: 0 }),
      skiva(0.038, 0.004, GUL, [0.075, LUCKA[1] - 0.115, FRAM + 0.0505], { sidor: 16, kant: 0 }),
      ...[[0.055, 0.075, 0.032], [-0.055, 0.045, 0.024]].flatMap(([x, dy, r]) => medKant(skiva(r, 0.006, VIT, [x, LUCKA[1] + dy, FRAM + 0.047], { sidor: 14 }), 0.008, 0.002)),
      ...bojtRor([[-0.125, LUCKA[1] + 0.06, FRAM + 0.044], [-0.095, LUCKA[1] + 0.105, FRAM + 0.044], [-0.04, LUCKA[1] + 0.135, FRAM + 0.044]], 0.01, VIT, { sidor: 6, kant: 0 }),
      ...medKant(lada([0.045, 0.13, 0.03], KROMM, [0.23, LUCKA[1], FRAM + 0.046], { runda: 0.014 }), 0.01, 0.006),
      // Sidorna, och baksidan med lucka och slangar.
      lada([0.926, 0.52, 0.66], SKUGGA, [0, 0.36, 0], { runda: 0, kant: 0 }),
      ...[0.42, 0.48, 0.54].map((y) => lada([0.932, 0.014, 0.4], KROMM, [0, y, 0], { runda: 0, kant: 0 })),
      lada([0.53, 0.45, 0.006], INK, [0, 0.36, -FRAM], { runda: 0, kant: 0 }),
      lada([0.505, 0.425, 0.006], SKUGGA, [0, 0.36, -FRAM - 0.003], { runda: 0, kant: 0 }),
      ...[[MORK, -1], [BLA, 1]].flatMap(([farg, s]) => bojtRor([[s * 0.17, 0.79, -FRAM], [s * 0.31, 0.77, -FRAM - 0.015], [s * 0.34, 0.6, -FRAM - 0.015], [s * 0.34, 0.08, -FRAM - 0.015]], 0.02, farg, { sidor: 8, kant: 0.01 })),
    ],
  },
};
