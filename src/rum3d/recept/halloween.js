// Recept i 3D: Halloween. Så skrivs ett recept: delar.js. Förlagan är src/halloween/hw-art-inne.js.

import { cyl, kula, lada, GUL, INK, KRAM, LILA, ROSA, TRA } from "./delar.js";
import { bojtRor, medKant, ror, skiva, stjarna } from "./former-hem.js";
import { TUNN, glimt, krans, ljus, mun, ogon, pa, prick } from "./former-sasong.js";

export const PUMPA = "#f49e4c", PUMPAM = "#f08a3c";
const LILAM = "#7e62b8", NATT = "#4c4661", SKEN = "#fde9a8", GRON = "#6fc66f", GRONM = "#4e9b5e", SLEM = "#9be07a";
const VIT = "#ffffff", TYG = "#f4f0fb", GULM = "#d9a72e", KIND = "#ffb1b8";

const runt = (antal, fn, start = 0) => Array.from({ length: antal }, (_, i) => fn(start + (i * 2 * Math.PI) / antal, i)).flat();

/** Fladdermusen i girlangen. (x, y) = kroppens mitt. */
const fladdermus = (x, y, s) => {
  const klot = { mitt: [x, y, 0.07], r: [0.075 * s, 0.075 * s, 0.05 * s] };
  const flik = (dx, dy, r, v) => medKant(skiva(r * s, 0.014, NATT, [x + dx * s, y + dy * s, 0.05], { sidor: 3, vrid: [Math.PI / 2, v, 0] }), 0.01, 0.006);
  return [
    ...[-1, 1].flatMap((d) => [...flik(d * 0.13, 0.03, 0.075, d * 0.5), ...flik(d * 0.1, -0.012, 0.06, 0), ...flik(d * 0.17, 0, 0.055, d * 0.25),
      cyl([0.004, 0.026 * s, 0.06 * s], NATT, [x + d * 0.042 * s, y + 0.085 * s, 0.07], { sidor: 6, vrid: [0, 0, -d * 0.2], kant: 0.009 })]),
    kula(0.075 * s, NATT, klot.mitt, { skala: [1, 1, 0.67], kant: 0.01 }),
    ...[-1, 1].flatMap((d) => [...prick(klot, d * 0.42, 0.08, 0.023 * s, VIT), ...prick(klot, d * 0.42 + 0.05, 0.12, 0.011 * s, INK, { sidor: 8, ut: 0.004 })]),
    ...mun(klot, 0.25, -0.42, 0.005 * s, { farg: VIT, djup: 0.15 }),
  ];
};

/** En inslagen karamell med vridna ändar. */
const karamell = ([x, y, z], farg, v) => {
  const [s, c] = [Math.sin(v), Math.cos(v)], ut = (d) => [x + c * d, y, z + s * d];
  return [
    ror(ut(-0.028), ut(0.028), 0.032, farg, { andar: true, sidor: 10, kant: 0.011 }),
    ...[-1, 1].map((d) => ror(ut(d * 0.026), ut(d * 0.062), [0.028, 0.008], farg, { andar: true, sidor: 6, kant: 0.009 })),
    ror(ut(-0.008), ut(0.008), 0.0335, VIT, { sidor: 10, kant: 0 }),
  ];
};

/** Ekrarna och bågarna i spindelnätet, från hörnet uppe till vänster. */
const nat = () => {
  const p = (r, i) => [-0.45 + r * Math.cos((i * Math.PI) / 8), 0.45 - r * Math.sin((i * Math.PI) / 8), 0];
  const linjer = [0, 1, 2, 3, 4].map((i) => [p(0, i), p(0.86, i)]);
  for (const r of [0.23, 0.43, 0.63, 0.8]) for (let i = 0; i < 4; i++) linjer.push([p(r, i), p(r * 0.93, i + 0.22), p(r * 0.9, i + 0.5), p(r * 0.93, i + 0.78), p(r, i + 1)]);
  const lager = (radie, farg, z) => linjer.flatMap((l) => bojtRor(l.map(([x, y]) => [x * (1 + z / 10), y * (1 + z / 10), z]), radie, farg, { sidor: 6, kant: 0 }));
  return [...lager(0.019, TYG, 0.022), ...lager(0.01, "#a893d2", 0.036)];
};

const spindel = (x, y) => {
  const klot = { mitt: [x, y, 0.09], r: [0.085, 0.085, 0.07] };
  return [
    ror([x, 0.03, 0.05], [x, y + 0.06, 0.08], 0.01, "#a893d2", { sidor: 6, kant: 0 }),
    ...[-1, 1].flatMap((d) => [[0.12, 0.07], [0.145, 0.01], [0.13, -0.055], [0.095, -0.105]].map(([dx, dy]) =>
      ror([x, y, 0.07], [x + d * dx, y + dy, 0.05], 0.014, NATT, { sidor: 6, kant: 0.007 }))),
    kula(0.085, NATT, klot.mitt, { skala: [1, 1, 0.82], kant: 0.014 }),
    ...[-1, 1].flatMap((d) => [...prick(klot, d * 0.42, 0.16, 0.028, VIT), ...prick(klot, d * 0.42 + 0.05, 0.2, 0.014, INK, { sidor: 8, ut: 0.004 })]),
  ];
};

/** En gardin med vågig fåll. Bågarna ligger 2 cm bakom tygets framsida och har sneda kanter.
 *  Raka kanter tätt bakom tyget syns som prickar i det. */
const gardin = (x) => [
  lada([0.836, 1.688, 0.07], INK, [x, 0.104, 0.043], { runda: 0, kant: 0 }),
  lada([0.78, 1.66, 0.07], TYG, [x, 0.09, 0.055], { runda: 0, kant: 0 }),
  ...[-0.252, 0, 0.252].flatMap((dx) => [[[0.158, 0.168, 0.038], INK, 0.039], [[0.13, 0.138, 0.03], TYG, 0.055]].map(([matt, farg, z]) =>
    cyl(matt, farg, [x + dx, -0.74, z], { sidor: 20, vrid: [Math.PI / 2, 0, 0], kant: 0 }))),
  lada([0.78, 0.08, 0.012], INK, [x, 0.855, 0.092], { runda: 0, kant: 0 }), // stångens kontur mot tyget
];
const veck = (x, s) => bojtRor([[x, 0.8, 0.094], [x - s * 0.03, 0.2, 0.094], [x + s * 0.02, -0.5, 0.094]], 0.014, "#cfbfea", { sidor: 6, kant: 0 });
const platt = (x, y, r, farg, z = 0.096, form = [1, 1]) => skiva(1, 0.012, farg, [x, y, z], { sidor: 16, skala: [r * form[0], 1, r * form[1]], kant: 0 });
const oga = (x, y, r, z = 0.096) => [platt(x, y, r, INK, z), platt(x + r * 0.35, y + r * 0.35, r * 0.38, VIT, z + 0.004)];

const SKALLE = { mitt: [0, 0.985, 0], r: [0.25, 0.25, 0.222] };
const KULA = { mitt: [0, 0.255, 0], r: [0.135, 0.135, 0.135] };
const SPOKE = { mitt: [0, 1.52, 0], r: [0.205, 0.23, 0.205] };
const KITTEL = { mitt: [0, 0.44, 0], r: [0.42, 0.3, 0.42] };
const LYKTA = { mitt: [0, 0.185, 0.095], r: [0.125, 0.175, 0.12] };
/** Skåran mellan två klyftor i pumpan, i riktningen v. */
const skara = (v) => bojtRor([-0.86, -0.6, -0.3, 0, 0.3, 0.6, 0.86].map((t) => {
  const ut = 0.0825 + Math.sqrt(0.0123 - 0.0146 * t * t + 0.0005) * 1.0;
  return [Math.sin(v) * ut, 0.185 + t * 0.175, Math.cos(v) * ut];
}), 0.009, INK, { sidor: 6, kant: 0 });

export const HALLOWEEN = {
  "hw-pumpalykta": {
    yta: [0.5, 0.5], hojd: 0.5, sort: "smasak", lyser: 0.3,
    delar: [
      ...runt(6, (v, i) => kula(0.12, i % 2 ? PUMPAM : PUMPA, [Math.sin(v) * 0.095, 0.185, Math.cos(v) * 0.095], { skala: [1.04, 1.46, 1], vrid: [0, v, 0], kant: TUNN })),
      ...runt(6, skara, Math.PI / 6),
      ...bojtRor([[0, 0.33, 0], [0, 0.4, 0], [0.05, 0.46, 0]], 0.024, GRONM, { kant: 0.014 }),
      kula(0.07, GRON, [0.1, 0.4, 0.02], { skala: [1.2, 0.22, 0.6], vrid: [0, 0, 0.15], kant: 0.012 }),
      ...[-0.44, 0.44].flatMap((a) => prick(LYKTA, a, 0.2, 0.024, SKEN, { kant: 0.01, glod: true })),
      ...mun(LYKTA, 0.5, -0.14, 0.021, { djup: 0.3 }),
      ...mun(LYKTA, 0.42, -0.17, 0.011, { djup: 0.27, farg: SKEN, ut: 0.017, glod: true }),
    ],
  },
  "hw-spindelnat": { yta: [1, 0], hojd: 1, sort: "vagg", delar: [...nat(), ...spindel(0.12, -0.3)] },
  "hw-fladdermusgirlang": {
    yta: [2, 0], hojd: 0.5, sort: "vagg",
    delar: [
      ...bojtRor([-0.92, -0.69, -0.46, -0.23, 0, 0.23, 0.46, 0.69, 0.92].map((x) => [x, 0.08 + 0.15 * x * x, 0.04]), 0.012, INK, { sidor: 6, kant: 0 }),
      ...[-0.94, 0.94].map((x) => kula(0.04, "#8a6242", [x, 0.2, 0.04], { kant: 0.012 })),
      ...[[-0.5, -0.04], [0, -0.08], [0.5, -0.04]].flatMap(([x, y]) => [ror([x, y, 0.05], [x, y + 0.16, 0.04], 0.008, INK, { sidor: 6, kant: 0 }), ...fladdermus(x, y, 1.35)]),
      ...[[-0.79, 0.05, GUL], [0.79, 0.05, GUL], [-0.25, -0.14, LILA], [0.25, -0.14, LILA]].flatMap(([x, y, farg]) => glimt(0.055, farg, [x, y, 0.03])),
    ],
  },
  "hw-godisskal": {
    yta: [0.5, 0.5], hojd: 0.3, sort: "smasak",
    delar: [
      cyl([0.08, 0.09, 0.03], LILAM, [0, 0.017, 0], { kant: TUNN }),
      cyl([0.225, 0.11, 0.15], LILA, [0, 0.1, 0], { sidor: 24, kant: TUNN }),
      cyl([0.205, 0.205, 0.01], LILAM, [0, 0.173, 0], { sidor: 24, kant: 0 }),
      ...runt(12, (v) => lada([0.045, 0.012, 0.012], "#e6dcf6", [Math.sin(v) * 0.192, 0.12, Math.cos(v) * 0.192], { runda: 0, kant: 0, vrid: [0, v, 0] })),
      ...[[-0.13, 0.19, 0.03, PUMPA, 0.4], [0.02, 0.195, 0.12, GUL, -0.3], [0.13, 0.195, 0.05, LILA, 0.5], [-0.06, 0.2, -0.11, LILA, 1.2], [0.09, 0.195, -0.1, PUMPA, -0.8], [-0.01, 0.225, 0.0, GRON, 0.2]]
        .flatMap(([x, y, z, farg, v]) => karamell([x, y, z], farg, v)),
      ror([0.07, 0.19, -0.02], [0.115, 0.33, -0.03], 0.011, KRAM, { kant: 0.009 }),
      kula(0.045, ROSA, [0.12, 0.35, -0.03], { skala: [1, 1, 0.7], kant: 0.012 }),
      ...prick({ mitt: [0.12, 0.35, -0.03], r: [0.045, 0.045, 0.032] }, -0.2, 0.35, 0.018, VIT, { form: [1, 0.4] }),
    ],
  },
  "hw-haxkvast": {
    yta: [0.5, 0.5], hojd: 1.5,
    delar: [
      ror([-0.03, 0.42, 0], [0.19, 1.48, 0], 0.036, TRA, { andar: true, kant: 0.022 }),
      ror([-0.09, 0.045, 0], [-0.03, 0.42, 0], [0.085, 0.185], GUL, { sidor: 18, andar: true, kant: 0.022 }),
      ror([-0.044, 0.35, 0], [-0.03, 0.42, 0], [0.098, 0.116], LILAM, { sidor: 18, andar: true, kant: 0.018 }),
      ...runt(9, (v) => ror([-0.087 + Math.sin(v) * 0.183, 0.06, Math.cos(v) * 0.18], [-0.05 + Math.sin(v) * 0.126, 0.32, Math.cos(v) * 0.124], 0.009, GULM, { sidor: 5, kant: 0 })),
    ],
  },
  "hw-ljusstake": {
    yta: [0.5, 0.5], hojd: 0.6, sort: "smasak", lyser: 0.52,
    delar: [
      cyl([0.045, 0.125, 0.07], GUL, [0, 0.037, 0], { sidor: 20, kant: TUNN }),
      cyl([0.024, 0.024, 0.27], GUL, [0, 0.2, 0], { sidor: 12, kant: TUNN }),
      ...bojtRor([[-0.16, 0.28, 0], [-0.15, 0.225, 0], [-0.1, 0.185, 0], [0, 0.17, 0], [0.1, 0.185, 0], [0.15, 0.225, 0], [0.16, 0.28, 0]], 0.02, GUL, { kant: 0.015 }),
      ...[[-0.16, 0.285, 0.105], [0, 0.335, 0.13], [0.16, 0.285, 0.105]].flatMap(([x, y, h]) =>
        [cyl([0.052, 0.04, 0.03], GUL, [x, y + 0.01, 0], { sidor: 14, kant: 0.013 }), ...ljus([x, y + 0.02, 0], h, 0.027)]),
    ],
  },
  "hw-spokgardin": {
    yta: [2, 0], hojd: 2, sort: "vagg",
    delar: [
      ...gardin(-0.46), ...gardin(0.46),
      ...veck(-0.7, 1), ...veck(-0.18, -1), ...veck(0.18, 1), ...veck(0.7, -1),
      ror([-0.94, 0.9, 0.105], [0.94, 0.9, 0.105], 0.05, NATT, { sidor: 14, kant: 0.02 }),
      ...[-0.93, 0.93].map((x) => kula(0.065, LILA, [x, 0.9, 0.105], { kant: 0.02 })),
      ...oga(-0.55, 0.16, 0.06), ...oga(-0.35, 0.16, 0.06), platt(-0.45, 0, 0.05, INK, 0.096, [1, 1.25]),
      ...oga(0.36, 0.08, 0.06), ...oga(0.56, 0.08, 0.06),
      ...bojtRor([[0.38, -0.06, 0.094], [0.42, -0.095, 0.094], [0.46, -0.105, 0.094], [0.5, -0.095, 0.094], [0.54, -0.06, 0.094]], 0.012, INK, { sidor: 6, kant: 0 }),
    ],
  },
  "hw-skelettfigur": {
    yta: [0.5, 0.5], hojd: 1.4,
    delar: [
      lada([0.46, 0.12, 0.38], LILAM, [0, 0.062, 0], { runda: 0.03, kant: 0.02 }),
      ...[-1, 1].map((s) => ror([s * 0.1, 0.12, 0], [s * 0.075, 0.3, 0], 0.036, VIT, { kant: 0.02 })),
      cyl([0.135, 0.105, 0.36], VIT, [0, 0.45, 0], { kant: 0.02 }),
      ror([0, 0.62, 0], [0, 0.82, 0], 0.045, VIT, { kant: 0.02 }),
      ...[0.36, 0.44, 0.52].flatMap((y) => krans(0.113 + (y - 0.36) * 0.083, y, 0.009, "#8a8296", { bitar: 14, sidor: 5 })),
      ...bojtRor([[-0.12, 0.57, 0], [-0.19, 0.48, 0.02], [-0.205, 0.38, 0.05]], 0.03, VIT, { kant: 0.018 }),
      ...bojtRor([[0.12, 0.57, 0], [0.19, 0.64, 0.02], [0.205, 0.75, 0.05]], 0.03, VIT, { kant: 0.018 }),
      kula(0.042, VIT, [-0.205, 0.37, 0.05], { kant: 0.016 }), kula(0.042, VIT, [0.205, 0.77, 0.05], { kant: 0.016 }),
      kula(0.25, VIT, SKALLE.mitt, { skala: [1, 1, 0.89], kant: 0.022 }),
      ...ogon(SKALLE, 0.4, 0.05, 0.062, { form: [1, 1.2] }).map((d) => (d.farg === INK ? { ...d, farg: NATT } : d)),
      ...prick(SKALLE, 0, -0.28, 0.03, NATT, { sidor: 3 }),
      ...mun(SKALLE, 0.42, -0.5, 0.009, { djup: 0.2 }),
      ...[-0.85, 0.85].flatMap((a) => prick(SKALLE, a, -0.3, 0.032, KIND, { form: [1.1, 0.7] })),
      ...[-1, 1].map((s) => cyl([0.075, 0.018, 0.12], PUMPA, [s * 0.07, 1.275, 0], { sidor: 10, vrid: [0, 0, -s * 1.5], skala: [1, 1, 0.55], kant: 0.014 })),
      kula(0.035, PUMPAM, [0, 1.275, 0.01], { kant: 0.012 }),
    ],
  },
  "hw-kristallkula": {
    yta: [0.5, 0.5], hojd: 0.4, sort: "smasak", lyser: 0.26,
    delar: [
      cyl([0.085, 0.135, 0.15], GUL, [0, 0.076, 0], { sidor: 24, kant: TUNN }),
      ...krans(0.121, 0.045, 0.008, GULM, { bitar: 24, sidor: 5 }),
      kula(0.135, "#d9ccf4", KULA.mitt, { kant: 0.02, glod: true }),
      // Virveln går runt hela klotet, så att den syns från alla håll.
      ...bojtRor(Array.from({ length: 31 }, (_, i) => pa(KULA, (i * 2 * Math.PI) / 30, 0.3 * Math.sin((i * 2 * Math.PI) / 10), 0).pos), 0.01, "#a68fd2", { sidor: 5, kant: 0, glod: true }),
      ...runt(3, (v) => [...prick(KULA, v - 0.45, 0.72, 0.03, VIT, { form: [1.5, 0.55], glod: true }),
        ...[[-0.2, -0.42, 0.034, VIT], [0.5, 0.42, 0.026, VIT], [0.55, -0.5, 0.022, SKEN]].flatMap(([a, h, r, farg]) =>
          [[0.24, 1], [1, 0.24]].flatMap((form) => prick(KULA, v + a, h, r, farg, { form, sidor: 4, glod: true })))]),
    ],
  },
  "hw-halloweenmatta": {
    yta: [2.5, 2], hojd: 0.03, sort: "matta",
    delar: [
      cyl([1.2, 1.2, 0.03], PUMPA, [0, 0.02, 0], { sidor: 40, skala: [1, 1, 0.8], kant: 0.02 }),
      ...medKant(cyl([1, 1, 0.03], LILAM, [0, 0.028, 0], { sidor: 40, skala: [1, 1, 0.78] }), 0.018),
      ...runt(28, (v) => lada([0.09, 0.012, 0.022], NATT, [Math.sin(v) * 0.92, 0.039, Math.cos(v) * 0.71], { runda: 0, kant: 0, vrid: [0, Math.atan2(Math.sin(v) * 0.71, Math.cos(v) * 0.92), 0] })),
      // Pumpan i mitten.
      ...[[-0.11, PUMPAM], [0.11, PUMPAM]].flatMap(([x, farg]) => medKant(cyl([0.16, 0.16, 0.03], farg, [x, 0.034, 0.03], { skala: [1, 1, 1.3] }), 0.016)),
      ...medKant(cyl([0.165, 0.165, 0.03], PUMPA, [0, 0.04, 0.03], { skala: [1, 1, 1.34] }), 0.016),
      ...medKant(lada([0.05, 0.02, 0.14], GRONM, [0.01, 0.043, -0.25], { runda: 0.008 }), 0.012),
      ...medKant(cyl([0.09, 0.09, 0.02], GRON, [0.11, 0.043, -0.24], { skala: [1, 1, 0.5] }), 0.012),
      ...[-0.06, 0.06].map((x) => cyl([0.026, 0.026, 0.01], INK, [x, 0.053, 0.0], { sidor: 12, kant: 0 })),
      ...bojtRor([[-0.06, 0.054, 0.09], [-0.03, 0.054, 0.12], [0.03, 0.054, 0.12], [0.06, 0.054, 0.09]], 0.009, INK, { sidor: 6, kant: 0 }),
      ...[[-0.6, -0.1, 0.1, SKEN], [0.6, -0.1, 0.1, SKEN], [-0.36, 0.38, 0.07, VIT], [0.36, -0.36, 0.07, VIT]].flatMap(([x, z, r, farg]) =>
        [[0.24, 1], [1, 0.24]].map(([a, b]) => cyl([1, 1, 0.01], farg, [x, 0.041, z], { sidor: 4, skala: [r * a, 1, r * b], kant: 0 }))),
      ...[-0.62, 0.62].map((x) => cyl([0.04, 0.04, 0.01], GUL, [x, 0.041, 0.24], { sidor: 12, kant: 0 })),
    ],
  },
  "hw-spoklampa": {
    yta: [0.5, 0.5], hojd: 1.8, lyser: 1.5,
    delar: [
      cyl([0.06, 0.21, 0.1], NATT, [0, 0.052, 0], { sidor: 20, kant: 0.022 }),
      cyl([0.032, 0.032, 1.2], NATT, [0, 0.68, 0], { sidor: 10, kant: 0.02 }),
      kula(0.205, "#fffbef", SPOKE.mitt, { skala: [1, 1.12, 1], glod: true, kant: 0.02 }),
      // Kroppens konturer ligger på kloten. En kontur på cylindern hade synts som ett streck tvärs över.
      kula(0.19, "#fffbef", [0, 1.37, 0], { skala: [1, 0.8, 1], glod: true, kant: 0.03 }),
      cyl([0.199, 0.199, 0.2], "#fffbef", [0, 1.4, 0], { sidor: 36, glod: true, kant: 0 }),
      // Den vågiga fållen.
      ...runt(6, (v) => kula(0.075, "#fffbef", [Math.sin(v) * 0.122, 1.3, Math.cos(v) * 0.122], { skala: [1, 1.15, 1], glod: true, kant: 0.011 }), Math.PI / 6),
      ...ogon(SPOKE, 0.42, 0.12, 0.034),
      ...prick(SPOKE, 0, -0.32, 0.03, INK, { form: [1, 1.25], ut: 0.01 }),
      ...[-0.85, 0.85].flatMap((a) => prick(SPOKE, a, -0.22, 0.03, KIND, { form: [1.1, 0.65], ut: 0.006, glod: true })),
      ror([0.14, 1.2, 0.1], [0.14, 1.06, 0.1], 0.007, INK, { sidor: 6, kant: 0 }),
      cyl([0.022, 0.03, 0.045], GUL, [0.14, 1.04, 0.1], { sidor: 10, kant: 0.011 }),
    ],
  },
  "hw-haxkittel": {
    yta: [1, 1], hojd: 0.9,
    delar: [
      // Elden.
      ...[[0, 0, 0.13, 0.3, PUMPA], [-0.1, 0.07, 0.08, 0.2, PUMPA], [0.1, 0.07, 0.08, 0.22, PUMPA], [0, -0.1, 0.09, 0.2, PUMPA], [0, 0.13, 0.05, 0.13, GUL]].flatMap(([x, z, r, h, farg]) =>
        cyl([0.004, r, h], farg, [x, h / 2 + 0.012, z], { sidor: 10, kant: 0.016, glod: true })),
      ...runt(4, (v) => ror([Math.sin(v) * 0.4, 0.03, Math.cos(v) * 0.4], [Math.sin(v) * 0.27, 0.32, Math.cos(v) * 0.27], 0.036, NATT, { andar: true, kant: 0.02 }), Math.PI / 4),
      kula(0.42, NATT, KITTEL.mitt, { skala: [1, 0.715, 1], kant: 0.024 }),
      cyl([0.4, 0.405, 0.3], NATT, [0, 0.59, 0], { sidor: 28, kant: 0.012 }),
      cyl([0.45, 0.44, 0.075], NATT, [0, 0.75, 0], { sidor: 28, kant: 0.022 }),
      cyl([0.395, 0.395, 0.02], SLEM, [0, 0.784, 0], { sidor: 28, kant: 0 }),
      cyl([0.31, 0.31, 0.02], GRON, [0, 0.789, 0], { sidor: 28, kant: 0 }),
      ...[[-0.13, 0.05, 0.075], [0.12, 0.1, 0.055], [0.03, -0.14, 0.06], [0.2, -0.08, 0.04]].map(([x, z, r]) => kula(r, SLEM, [x, 0.81, z], { kant: 0.014 })),
      ...[[-0.24, 0.18, 0.025], [0.22, 0.2, 0.02], [-0.2, -0.2, 0.022]].map(([x, z, r]) => cyl([r, r, 0.012], VIT, [x, 0.797, z], { sidor: 10, kant: 0 })),
      ...ogon(KITTEL, 0.2, 0.14, 0.034),
      ...mun(KITTEL, 0.12, -0.08, 0.009, { farg: VIT, djup: 0.07 }),
      ...[-0.42, 0.42].flatMap((a) => prick(KITTEL, a, -0.02, 0.036, "#c1749a", { form: [1.1, 0.65] })),
      ...bojtRor([0.5, 0.25, 0, -0.25].map((h) => pa(KITTEL, -0.85, h, 0.002).pos), 0.013, "#79748a", { sidor: 6, kant: 0 }),
    ],
  },
};
