// Recept i 3D: det som hör till själva rummet: fönstret och dörren.
// Finns inte i lådan. Så skrivs ett recept: delar.js.

import { lada, kula, TRA, TRAM, TRAL, GUL } from "./delar.js";

/** Bågen och spröjsen är lika dag och kväll, det är utsikten som byts. */
export const fonster = (utsikt) => ({
  yta: [1.5, 0], hojd: 1.5, sort: "vagg",
  delar: [
    lada([1.4, 1.35, 0.08], "#fff8ea", [0, 0, 0.04], { runda: 0.04 }),
    ...utsikt,
    lada([0.06, 1.2, 0.05], "#fff8ea", [0, 0, 0.11], { runda: 0.02, kant: 0.012 }),
    lada([1.25, 0.06, 0.05], "#fff8ea", [0, 0, 0.11], { runda: 0.02, kant: 0.012 }),
    lada([1.55, 0.09, 0.18], "#fff8ea", [0, -0.68, 0.08], { runda: 0.03 }),
  ],
});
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
    lada([1.22, 0.34, 0.01], "#a5da8b", [0, -0.415, 0.1], { runda: 0.004, kant: 0, glod: true }),
  ]),
  "fonster-kvall": fonster([
    ...manOchStjarnor,
    lada([1.22, 0.34, 0.01], "#47704f", [0, -0.415, 0.1], { runda: 0.004, kant: 0, glod: true }),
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
