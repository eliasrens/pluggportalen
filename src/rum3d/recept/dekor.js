// Recept i 3D: dekor, och värmelampan. Så skrivs ett recept: delar.js.

import { lada, cyl, kula, TRA, TRAM, GRON, GUL, ROSA, BLA, KRAM, ROD, LILA, INK } from "./delar.js";
import { bojtRor, medKant, plus, remsa, ror, skiva, stjarna } from "./former-hem.js";

/** Mörk platta mot väggen, bakom en ram. Den vanliga konturen hamnar i väggen på den sida som är närmast. */
const vid = (b, h) => lada([b, h, 0.03], INK, [0, 0, 0.016], { runda: 0.014, kant: 0 });
const STAL = "#a8bad1";
const GULD = "#f2a93b";
const NALLE = "#c9996b", NALLEL = "#f2ddc2"; // pälsen, och magen, nosen och tassarna
const TUNN = 0.018; // konturen på en liten sak

/** En rund böj i xy-planet runt [x, y], från vinkeln `fran` till `till`. */
const bojd = (x, y, r, fran, till, antal = 6) => Array.from({ length: antal }, (_, i) => {
  const v = fran + ((till - fran) * i) / (antal - 1);
  return [x + Math.cos(v) * r, y + Math.sin(v) * r, 0];
});

/** Halvcirkeln i regnbågen, och snöret som vimplarna hänger i. */
const bage = (r) => Array.from({ length: 15 }, (_, i) => [-Math.cos((i * Math.PI) / 14) * r, -0.28 + Math.sin((i * Math.PI) / 14) * r]);
const snore = (x) => 0.045 + 0.16 * x * x;

/** Discokulans speglar: rader av små plattor runt klotet. */
const speglar = (r, [x, y, z]) => [-0.96, -0.48, 0, 0.48, 0.96].flatMap((hojd, rad) => {
  const antal = Math.round(12 * Math.cos(hojd)), ut = r * 0.985;
  return Array.from({ length: antal }, (_, i) => {
    const a = (i * 2 * Math.PI) / antal, [s, c, sh, ch] = [Math.sin(a), Math.cos(a), Math.sin(hojd), Math.cos(hojd)];
    return lada([0.068, 0.068, 0.02], (i + rad) % 3 ? "#c9eefb" : "#ffffff", [x + s * ch * ut, y + sh * ut, z + c * ch * ut],
      { runda: 0, kant: 0, glod: true, vrid: [Math.atan2(-sh, c * ch), Math.asin(s * ch), Math.atan2(s * sh, c)] });
  });
});

export const DEKOR = {
  varmelampa: {
    yta: [0.5, 0.5], hojd: 0.8, sort: "smasak", lyser: 0.45,
    delar: [
      cyl([0.12, 0.14, 0.04], STAL, [-0.08, 0.02, 0], { kant: TUNN }),
      ...bojtRor([[-0.15, 0.03, 0], ...bojd(-0.04, 0.58, 0.11, Math.PI, Math.PI / 2, 5), [0.08, 0.69, 0]], 0.022, STAL, { kant: TUNN }),
      cyl([0.135, 0.09, 0.22], ROD, [0.08, 0.64, 0], { kant: TUNN }),
      kula(0.085, "#fde9a8", [0.08, 0.52, 0], { skala: [1, 0.75, 1], kant: 0.018, glod: true }),
      ...[-0.06, 0, 0.06].flatMap((x) => bojtRor([[0.08 + x, 0.42, 0], [0.08 + x * 1.3, 0.35, 0], [0.08 + x, 0.28, 0], [0.08 + x * 1.3, 0.21, 0]],
        0.009, GUL, { sidor: 6, kant: 0, glod: true })),
    ],
  },
  krukvaxt: {
    yta: [0.5, 0.5], hojd: 1.1,
    delar: [
      cyl([0.2, 0.14, 0.32], "#f49e4c", [0, 0.17, 0]),
      cyl([0.22, 0.22, 0.07], "#f08a3c", [0, 0.305, 0], { kant: 0.02 }),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4).map((v) => ror([Math.sin(v) * 0.15, 0.05, Math.cos(v) * 0.15], [Math.sin(v) * 0.186, 0.25, Math.cos(v) * 0.186], 0.014, "#ffe9cc", { sidor: 6, kant: 0 })),
      ror([0, 0.33, 0], [0, 0.8, 0], 0.03, "#4e9b5e"),
      cyl([0.17, 0.17, 0.02], "#6b4a35", [0, 0.34, 0], { kant: 0 }),
      kula(0.17, "#6fc66f", [0, 0.6, 0.15], { vrid: [0.45, 0, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, GRON, [0.1175, 0.73, 0.0932], { vrid: [0.45, 0.9, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#6fc66f", [0.1461, 0.86, -0.0341], { vrid: [0.45, 1.8, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, GRON, [0.0641, 0.99, -0.1356], { vrid: [0.45, 2.7, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#6fc66f", [-0.0664, 0.6, -0.1345], { vrid: [0.45, 3.6, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, GRON, [-0.1466, 0.73, -0.0316], { vrid: [0.45, 4.5, 0], skala: [0.6, 1.25, 0.35] }),
      kula(0.17, "#6fc66f", [-0.1159, 0.86, 0.0952], { vrid: [0.45, 5.4, 0], skala: [0.6, 1.25, 0.35] }),
    ],
  },
  "poster-varld": {
    yta: [1.5, 0], hojd: 1, sort: "vagg",
    delar: [
      ...medKant(lada([1.36, 0.7, 0.03], "#c9eefb", [0, -0.09, 0.03], { runda: 0.01 }), 0.02, 0.008),
      ...[0.09, -0.27].map((y) => lada([1.34, 0.012, 0.004], "#8fd0ea", [0, y, 0.047], { runda: 0, kant: 0 })),
      lada([0.012, 0.68, 0.004], "#8fd0ea", [0, -0.09, 0.047], { runda: 0, kant: 0 }),
      ...[["#6fc66f", 0.18, -0.4, 0.06, 0.85], ["#6fc66f", 0.11, -0.31, -0.22, 1.4], ["#6fc66f", 0.12, 0.04, 0.09, 0.8], ["#58c6a9", 0.14, 0.08, -0.16, 1.1],
        ["#6fc66f", 0.24, 0.4, 0.06, 0.65], ["#58c6a9", 0.09, 0.48, -0.27, 0.8]].map(([farg, r, x, y, h]) => kula(r, farg, [x, y, 0.048], { skala: [1, h, 0.06], kant: 0 })),
      ...stjarna(0.07, ROD, [0.5, 0.1, 0.066], { tjock: 0.012, kant: 0 }),
      // Trästängerna, och snöret upp till spiken.
      ...[0.27, -0.45].map((y) => lada([1.44, 0.08, 0.06], TRA, [0, y, 0.055], { runda: 0.03, kant: 0.02 })),
      ...[-1, 1].map((s) => ror([s * 0.62, 0.3, 0.03], [0, 0.46, 0.03], 0.012, INK, { sidor: 6, kant: 0 })),
      skiva(0.025, 0.05, TRAM, [0, 0.462, 0.027], { sidor: 10, kant: 0 }),
    ],
  },
  tavla: {
    yta: [1, 0], hojd: 1, sort: "vagg",
    delar: [
      vid(0.956, 0.806),
      lada([0.9, 0.75, 0.07], GUL, [0, 0, 0.04], { runda: 0.03 }),
      lada([0.7, 0.56, 0.012], KRAM, [0, 0, 0.076], { runda: 0, kant: 0 }),
      ...medKant(lada([0.6, 0.46, 0.012], BLA, [0, 0, 0.083], { runda: 0 })),
      ...medKant(skiva(0.075, 0.008, "#fde9a8", [0.16, 0.1, 0.092])),
      skiva(0.08, 0.008, "#ffffff", [-0.13, 0.12, 0.092], { skala: [1, 1, 0.45], kant: 0 }),
      lada([0.6, 0.1, 0.008], "#6fc66f", [0, -0.18, 0.092], { runda: 0, kant: 0 }),
      skiva(0.15, 0.008, "#6fc66f", [-0.14, -0.13, 0.093], { skala: [1, 1, 0.65], kant: 0 }),
      skiva(0.15, 0.008, "#6fc66f", [0.14, -0.13, 0.093], { skala: [1, 1, 0.65], kant: 0 }),
    ],
  },
  stjarnor: {
    yta: [1.5, 0], hojd: 1, sort: "vagg", lyser: 0.05,
    delar: [
      ...stjarna(0.4, GUL, [-0.26, 0.04, 0.04], { tjock: 0.05, glod: true }),
      ...stjarna(0.22, ROSA, [0.4, 0.22, 0.04], { tjock: 0.05, glod: true }),
      ...stjarna(0.21, BLA, [0.36, -0.24, 0.04], { tjock: 0.05, glod: true }),
      skiva(0.05, 0.01, "#fff9e8", [-0.32, 0.12, 0.068], { sidor: 14, kant: 0, glod: true }),
      ...plus(0.15, GUL, [-0.56, -0.36, 0.02]),
    ],
  },
  regnbage: {
    yta: [1.5, 0], hojd: 1, sort: "vagg",
    delar: [
      ...remsa(bage(0.4), 0.58, 0.052, INK, { z: 0.026, kant: 0 }),
      ...[ROD, "#f49e4c", GUL, "#6fc66f", BLA].flatMap((farg, i) => remsa(bage(0.616 - i * 0.108), 0.108, 0.05, farg, { z: 0.045 - i * 0.003, kant: 0 })),
      ...[-0.52, 0.52].flatMap((x) => [[-0.12, -0.02, 0.11], [0.02, 0.06, 0.14], [0.12, -0.02, 0.1]].map(([dx, dy, r]) =>
        kula(r, "#ffffff", [x + dx, -0.3 + dy, 0.08], { skala: [1, 0.9, 0.5], kant: 0.02 }))),
    ],
  },
  akvarium: {
    yta: [1, 0.5], hojd: 0.5, sort: "smasak",
    delar: [
      lada([0.85, 0.06, 0.4], TRA, [0, 0.03, 0], { runda: 0.02 }),
      lada([0.8, 0.42, 0.36], "#9bd3ef", [0, 0.27, 0], { runda: 0.03, glod: true }),
      lada([0.78, 0.05, 0.02], "#ead9c0", [0, 0.09, 0.185], { runda: 0.008, kant: 0, glod: true }),
      ...bojtRor([[-0.29, 0.1, 0.185], [-0.31, 0.2, 0.185], [-0.28, 0.31, 0.185]], 0.016, "#6fc66f", { sidor: 6, kant: 0, glod: true }),
      ...bojtRor([[-0.23, 0.1, 0.185], [-0.21, 0.18, 0.185], [-0.23, 0.27, 0.185]], 0.014, GRON, { sidor: 6, kant: 0, glod: true }),
      ...[["#f49e4c", -0.03, 0.31, 0.065], [ROSA, 0.2, 0.19, 0.045]].flatMap(([farg, x, y, r]) => [
        ...medKant(cyl([r * 0.75, r * 0.75, 0.012], farg, [x + r * 1.6, y, 0.186], { sidor: 3, vrid: [Math.PI / 2, -Math.PI / 2, 0], glod: true }), 0.008),
        skiva(1, 0.01, INK, [x, y, 0.184], { skala: [r * 1.3 + 0.008, 1, r * 0.85 + 0.008], kant: 0 }),
        kula(r, farg, [x, y, 0.19], { skala: [1.3, 0.85, 0.3], kant: 0, glod: true }),
        skiva(r * 0.18, 0.01, INK, [x - r * 0.6, y + r * 0.15, 0.206], { sidor: 8, kant: 0 }),
      ]),
      ...[[0.13, 0.39, 0.022], [0.18, 0.44, 0.016]].flatMap(([x, y, r]) => medKant(skiva(r, 0.01, "#c9eefb", [x, y, 0.184], { sidor: 12, glod: true }), 0.007)),
      lada([0.85, 0.05, 0.4], "#c9eefb", [0, 0.5, 0], { runda: 0.02 }),
    ],
  },
  girlang: {
    yta: [2, 0], hojd: 0.5, sort: "vagg",
    delar: [
      ...bojtRor([-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((x) => [x, snore(x), 0.045]), 0.014, INK, { sidor: 6, kant: 0 }),
      ...[[ROD, "#ffb1b8"], [GUL, "#fde9a8"], ["#6fc66f", "#c9f0dc"], [BLA, "#c9eefb"]].flatMap(([farg, ljus], i) => {
        const x = -0.57 + i * 0.38, y = snore(x) - 0.1;
        return [
          cyl([0.2, 0.2, 0.03], farg, [x, y, 0.045], { sidor: 3, vrid: [Math.PI / 2, 0, 0], kant: 0.018 }),
          skiva(0.035, 0.01, ljus, [x, y + 0.02, 0.063], { sidor: 12, kant: 0 }),
        ];
      }),
      ...[-0.9, 0.9].flatMap((x) => [-1, 1].map((s) =>
        cyl([0.07, 0.07, 0.03], LILA, [x + s * 0.045, snore(x), 0.05], { sidor: 3, vrid: [Math.PI / 2, (-s * Math.PI) / 2, 0], kant: 0.014 }))),
    ],
  },
  ballonger: {
    yta: [1, 1], hojd: 1.6,
    delar: [
      ...[[ROD, -0.2, 1.24, -0.08, 0.25], [BLA, 0.21, 1.28, -0.1, 0.25], [GUL, 0.01, 0.96, 0.16, 0.23]].flatMap(([farg, x, y, z, r]) => [
        kula(r, farg, [x, y, z], { skala: [1, 1.16, 1] }),
        cyl([0.012, 0.045, 0.06], farg, [x, y - r * 1.16 - 0.02, z], { sidor: 10, kant: 0.012 }),
        kula(0.055, "#ffffff", [x - r * 0.42, y + r * 0.55, z + r * 0.74], { skala: [0.8, 1.2, 0.4], kant: 0, vrid: [-0.5, -0.4, 0] }),
        ror([x, y - r * 1.16 - 0.04, z], [0, 0.12, 0], 0.009, INK, { sidor: 6, kant: 0 }),
      ]),
      cyl([0.05, 0.11, 0.12], ROSA, [0, 0.06, 0]),
      kula(0.06, ROSA, [-0.08, 0.14, 0], { skala: [1.2, 0.8, 0.7], kant: 0.018 }),
      kula(0.06, ROSA, [0.08, 0.14, 0], { skala: [1.2, 0.8, 0.7], kant: 0.018 }),
    ],
  },
  kaktus: {
    yta: [0.5, 0.5], hojd: 0.6, sort: "smasak",
    delar: [
      cyl([0.1, 0.12, 0.15], "#f49e4c", [0, 0.075, 0], { kant: TUNN }),
      ...[-0.5, 0, 0.5].map((v) => ror([Math.sin(v) * 0.121, 0.03, Math.cos(v) * 0.121], [Math.sin(v) * 0.108, 0.12, Math.cos(v) * 0.108], 0.01, "#ffe9cc", { kant: 0, sidor: 6 })),
      cyl([0.13, 0.13, 0.06], "#f08a3c", [0, 0.17, 0], { kant: TUNN }),
      kula(0.1, "#6fc66f", [0, 0.34, 0], { skala: [1, 1.75, 1], kant: TUNN }),
      ...[[-1, 0.27], [1, 0.31]].flatMap(([s, y]) => [
        ror([s * 0.07, y, 0], [s * 0.17, y + 0.02, 0], 0.035, "#6fc66f", { kant: TUNN }),
        kula(0.047, "#6fc66f", [s * 0.17, y + 0.075, 0], { skala: [1, 1.7, 1], kant: TUNN }),
      ]),
      ...[[0, 0.42], [-0.045, 0.34], [0.045, 0.34], [0, 0.27]].map(([x, y]) => lada([0.008, 0.035, 0.01], INK, [x, y, 0.094], { runda: 0, kant: 0 })),
      ...stjarna(0.07, ROSA, [0, 0.505, 0.03], { tjock: 0.03, kant: 0.012 }),
      skiva(0.018, 0.01, "#fde9a8", [0, 0.505, 0.048], { sidor: 10, kant: 0 }),
    ],
  },
  vaggklocka: {
    yta: [0.5, 0], hojd: 0.5, sort: "vagg",
    delar: [
      skiva(0.268, 0.03, INK, [0, 0, 0.016], { kant: 0 }), // konturen på den sida där den vanliga hamnar i väggen
      skiva(0.24, 0.07, TRA, [0, 0, 0.04]),
      ...medKant(skiva(0.19, 0.02, KRAM, [0, 0, 0.075]), 0.01, 0.005),
      ...[[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, y]) => lada([x ? 0.035 : 0.015, y ? 0.035 : 0.015, 0.01], INK, [x * 0.155, y * 0.155, 0.088], { runda: 0, kant: 0 })),
      lada([0.025, 0.12, 0.01], INK, [0, 0.055, 0.092], { runda: 0.004, kant: 0 }),
      lada([0.1, 0.025, 0.01], INK, [0.04, -0.018, 0.092], { runda: 0.004, kant: 0, vrid: [0, 0, -0.42] }),
      skiva(0.022, 0.01, ROD, [0, 0, 0.097], { sidor: 12, kant: 0 }),
    ],
  },
  nallebjorn: {
    yta: [0.5, 0.5], hojd: 0.6, sort: "smasak",
    delar: [
      kula(0.17, NALLE, [0, 0.17, 0], { skala: [1, 1.05, 0.9] }),
      kula(0.11, NALLEL, [0, 0.16, 0.075], { skala: [0.9, 0.95, 0.8], kant: 0 }),
      kula(0.14, NALLE, [0, 0.42, 0.02]),
      kula(0.07, NALLEL, [0, 0.39, 0.13], { skala: [1, 0.8, 0.7], kant: 0.01 }),
      skiva(0.024, 0.02, INK, [0, 0.41, 0.178], { sidor: 3, kant: 0 }),
      ...[-1, 1].flatMap((s) => [
        kula(0.05, NALLE, [s * 0.11, 0.53, 0], { kant: 0.018 }),
        skiva(0.026, 0.02, NALLEL, [s * 0.112, 0.535, 0.045], { sidor: 12, kant: 0 }),
        skiva(0.019, 0.02, INK, [s * 0.055, 0.46, 0.146], { sidor: 10, kant: 0 }),
        kula(0.065, NALLE, [s * 0.17, 0.22, 0.06], { kant: 0.018 }),
        kula(0.075, NALLE, [s * 0.1, 0.06, 0.14], { kant: 0.018 }),
        skiva(0.034, 0.02, NALLEL, [s * 0.1, 0.06, 0.208], { sidor: 12, kant: 0 }),
        cyl([0.045, 0.045, 0.03], ROD, [s * 0.03, 0.295, 0.15], { sidor: 3, vrid: [Math.PI / 2, (-s * Math.PI) / 2, 0], kant: 0.01 }),
      ]),
    ],
  },
  lavalampa: {
    yta: [0.5, 0.5], hojd: 0.5, sort: "smasak", lyser: 0.35,
    delar: [
      cyl([0.08, 0.12, 0.14], TRAM, [0, 0.07, 0]),
      cyl([0.07, 0.1, 0.34], "#fde9a8", [0, 0.31, 0], { glod: true }),
      // Bubblorna sticker ut runt om, så att de syns från alla håll.
      ...[[0, 0.22, 0.066, 0.045], [2.1, 0.26, 0.064, 0.04], [4.2, 0.23, 0.066, 0.043], [0.35, 0.32, 0.06, 0.036], [3, 0.38, 0.056, 0.034], [5.4, 0.36, 0.058, 0.034], [-0.2, 0.42, 0.056, 0.028]]
        .map(([v, y, ut, r]) => kula(r, ROSA, [Math.sin(v) * ut, y, Math.cos(v) * ut], { kant: 0, glod: true })),
      cyl([0.03, 0.07, 0.1], TRAM, [0, 0.53, 0]),
    ],
  },
  discokula: {
    yta: [0.5, 0], hojd: 0.5, sort: "vagg", lyser: 0.05,
    delar: [
      ...medKant(skiva(0.05, 0.03, TRAM, [0, 0.18, 0.018]), 0.015, 0.012),
      ror([0, 0.18, 0.02], [0, 0.18, 0.22], 0.014, TRAM, { kant: 0.012 }),
      cyl([0.035, 0.04, 0.06], TRAM, [0, 0.14, 0.22], { kant: 0.015 }),
      kula(0.175, "#8fd0ea", [0, -0.05, 0.22], { kant: 0.022 }),
      ...speglar(0.175, [0, -0.05, 0.22]),
      ...plus(0.08, GUL, [-0.2, 0.12, 0.02]),
      ...plus(0.08, ROSA, [0.2, -0.17, 0.02]),
    ],
  },
  spegel: {
    yta: [1, 0.5], hojd: 1.8,
    delar: [
      ...[-0.22, 0.22].flatMap((x) => [ror([x * 1.35, 0, 0.17], [x, 0.36, 0], 0.03, TRAM), ror([x * 1.35, 0, -0.2], [x, 0.5, -0.02], 0.03, TRAM)]),
      skiva(1, 0.09, TRA, [0, 0.95, 0], { sidor: 36, skala: [0.44, 1, 0.77] }),
      ...medKant(skiva(1, 0.02, "#c9eefb", [0, 0.95, 0.045], { sidor: 36, skala: [0.33, 1, 0.65] }), 0.014, 0.005),
      ...remsa([[-0.17, 1.35], [-0.215, 1.18], [-0.23, 1], [-0.215, 0.8]], 0.045, 0.01, "#ffffff", { z: 0.057, kant: 0 }),
      ...remsa([[-0.06, 1.47], [0.02, 1.49], [0.09, 1.46]], 0.035, 0.01, "#ffffff", { z: 0.057, kant: 0 }),
      kula(0.05, TRAM, [0, 1.74, 0], { kant: 0.018 }),
    ],
  },
  pokal: {
    yta: [0.5, 0.5], hojd: 0.5, sort: "smasak",
    delar: [
      lada([0.27, 0.09, 0.2], TRA, [0, 0.05, 0], { runda: 0.025, kant: TUNN }),
      lada([0.16, 0.035, 0.01], KRAM, [0, 0.05, 0.102], { runda: 0, kant: 0 }),
      cyl([0.035, 0.05, 0.1], GULD, [0, 0.14, 0], { kant: TUNN }),
      cyl([0.12, 0.05, 0.1], GUL, [0, 0.23, 0], { kant: TUNN }),
      cyl([0.14, 0.12, 0.2], GUL, [0, 0.375, 0], { kant: TUNN }),
      cyl([0.12, 0.12, 0.01], GULD, [0, 0.473, 0], { kant: 0 }),
      ...[-1, 1].flatMap((s) => bojtRor(bojd(0.13, 0.365, 0.08, Math.PI / 2, -Math.PI / 2, 7).map(([x, y]) => [s * x, y, 0]),
        0.017, GULD, { sidor: 8, kant: 0.014 })),
      ...stjarna(0.065, KRAM, [0, 0.375, 0.14], { tjock: 0.02, kant: 0.01 }),
    ],
  },
  teleskop: {
    yta: [1, 1], hojd: 1.5,
    delar: [
      ...[[-0.4, 0.22, TRAM], [0.4, 0.22, TRAM], [0, -0.42, TRA]].map(([x, z, farg]) => ror([x, 0, z], [x * 0.1, 1, z * 0.1], 0.03, farg)),
      cyl([0.07, 0.08, 0.12], TRAM, [0, 1, 0]),
      ror([-0.28, 0.86, 0], [0.3, 1.4, 0], [0.13, 0.1], BLA, { andar: true, sidor: 18 }),
      ror([-0.38, 0.767, 0], [-0.28, 0.86, 0], 0.055, TRAM, { andar: true, sidor: 14 }),
      ror([0.17, 1.279, 0], [0.23, 1.335, 0], 0.142, GUL, { andar: true, sidor: 18, kant: 0.016 }),
      ror([0.3, 1.4, 0], [0.306, 1.4056, 0], 0.105, "#c9eefb", { sidor: 18, kant: 0 }),
      ...stjarna(0.08, GUL, [-0.03, 1.093, 0.118], { tjock: 0.02, kant: 0.012 }),
    ],
  },
};
