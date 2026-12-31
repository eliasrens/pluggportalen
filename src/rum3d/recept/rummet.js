// Recept i 3D: det som hör till själva rummet: fönstret och dörren.
// Finns inte i lådan. Så skrivs ett recept: delar.js.

import { lada, kula, cyl, INK, TRA, TRAM, TRAL, GUL, GRONM, ROSA } from "./delar.js";

/** Blomkrukan på fönsterbrädan, som i 2D. */
const kruka = [
  cyl([0.045, 0.034, 0.07], ROSA, [0.52, -0.6, 0.136], { sidor: 12, kant: 0.01 }),
  cyl([0.007, 0.007, 0.06], GRONM, [0.52, -0.54, 0.136], { sidor: 6, kant: 0 }),
  ...[-1, 1].map((h) => kula(0.032, GRONM, [0.52 + h * 0.026, -0.51, 0.136], { skala: [1, 0.45, 0.6], vrid: [0, 0, h * -0.5], kant: 0.007 })),
];
/** Bågen, spröjsen och krukan är lika dag och kväll, det är utsikten som byts. */
export const fonster = (utsikt) => ({
  yta: [1.5, 0], hojd: 1.5, sort: "vagg",
  delar: [
    lada([1.4, 1.35, 0.08], "#fff8ea", [0, 0, 0.04], { runda: 0.04 }),
    ...utsikt,
    lada([0.06, 1.2, 0.05], "#fff8ea", [0, 0, 0.11], { runda: 0.02, kant: 0.012 }),
    lada([1.25, 0.06, 0.05], "#fff8ea", [0, 0, 0.11], { runda: 0.02, kant: 0.012 }),
    lada([1.55, 0.09, 0.18], "#fff8ea", [0, -0.68, 0.08], { runda: 0.03 }),
    ...kruka,
  ],
});
/** Kullen längst ner i rutan: en remsa med en välvd rygg. Listen, i karmens färg, döljer det som sticker ner under rutan. */
export const kulle = (farg) => [
  lada([1.22, 0.08, 0.01], farg, [0, -0.545, 0.1], { runda: 0.004, kant: 0, glod: true }),
  kula(0.57, farg, [-0.03, -0.56, 0.098], { skala: [1, 0.29, 0.012], kant: 0, glod: true }),
  lada([1.3, 0.09, 0.034], "#fff8ea", [0, -0.63, 0.107], { runda: 0, kant: 0 }),
];
/**
 * Molnen i fönstret, som i 2D: storlek, tid för en färd (ms), var på färden de börjar, och höjden [dag, kväll].
 * På kvällen går de nedanför månen. rum-moln.js flyttar dem.
 */
export const MOLN = [
  { skala: 0.85, tid: 38000, fas: 0.65, y: [0.23, -0.13] },
  { skala: 0.6, tid: 52000, fas: 0.375, y: [-0.16, -0.28] },
];
// Rundlarna i ett moln: [x, y, radie]. Först den mörka kanten, sedan det vita framför.
const RUNDLAR = [[-0.09, -0.02, 0.05], [-0.015, 0.015, 0.067], [0.075, 0.005, 0.06], [-0.045, -0.035, 0.045], [0.045, -0.035, 0.045]];
export const molnDelar = () => MOLN.flatMap(({ skala }) => [[INK, 0.009, 0.119], ["#ffffff", 0, 0.124]].flatMap(([farg, mer, z]) =>
  RUNDLAR.map(([x, y, r]) => cyl([r * skala + mer, r * skala + mer, 0.002], farg, [x * skala, y * skala, z], { vrid: [Math.PI / 2, 0, 0], sidor: 16, kant: 0, glod: true }))));
const stjarna = (x, y) => kula(0.022, "#fff4dd", [x, y, 0.097], { skala: [1, 1, 0.1], kant: 0, glod: true });
/** Himlen på kvällen. Årstidernas fönster har samma (fonster-sasong.js). */
export const manOchStjarnor = [
  lada([1.22, 1.17, 0.02], "#3d4a8a", [0, 0, 0.085], { runda: 0.008, kant: 0, glod: true }),
  kula(0.15, "#fdeeb0", [0.3, 0.28, 0.097], { skala: [1, 1, 0.1], kant: 0, glod: true }),
  ...[[-0.45, 0.42], [-0.2, 0.2], [-0.4, -0.02], [0.12, 0.46], [0.48, 0]].map(([x, y]) => stjarna(x, y)),
];

export const RUMMET = {
  fonster: fonster([
    lada([1.22, 1.17, 0.02], "#9fd9f3", [0, 0, 0.085], { runda: 0.008, kant: 0, glod: true }),
    kula(0.16, GUL, [-0.3, 0.25, 0.1], { skala: [1, 1, 0.1], kant: 0, glod: true }),
    ...kulle("#a5da8b"),
  ]),
  "fonster-kvall": fonster([
    ...manOchStjarnor,
    ...kulle("#47704f"),
  ]),
  dorr: {
    yta: [1, 0], hojd: 2, sort: "vagg",
    delar: [
      lada([1, 2.05, 0.1], TRAM, [0, 0, 0.03], { runda: 0.03 }),
      lada([0.82, 1.9, 0.06], TRA, [0, -0.03, 0.08], { runda: 0.03 }),
      lada([0.58, 0.72, 0.02], TRAL, [0, 0.44, 0.115], { runda: 0.01, kant: 0.015 }),
      lada([0.58, 0.72, 0.02], TRAL, [0, -0.46, 0.115], { runda: 0.01, kant: 0.015 }),
      kula(0.055, GUL, [0.32, -0.03, 0.15], { kant: 0.015 }),
    ],
  },
};
