// Recept i 3D: matplatsen. Så skrivs ett recept: delar.js.

import { cyl, ben, TRAM, TRAL, ROD } from "./delar.js";

export const MATPLATS = {
  stol: {
    yta: [0.5, 0.5], hojd: 0.5, sitt: [0.5, 0],
    delar: [
      ...ben(0.15, 0.15, 0.4, TRAM, 0.035),
      cyl([0.24, 0.24, 0.09], ROD, [0, 0.43, 0]),
    ],
  },
  matbord: {
    yta: [2, 1.5], hojd: 0.8, bord: 0.8, rundSkiva: true,
    delar: [
      cyl([0.1, 0.14, 0.68], TRAM, [0, 0.38, 0]),
      cyl([0.42, 0.48, 0.08], TRAM, [0, 0.05, 0]),
      cyl([0.9, 0.86, 0.1], TRAL, [0, 0.74, 0], { sidor: 32, skala: [1, 1, 0.78] }),
    ],
  },
  bordslopare: { yta: [1, 0.5], hojd: 0.3, sort: "smasak" },
  barstol: { yta: [0.5, 0.5], hojd: 0.8 },
  koksstol: { yta: [0.5, 0.5], hojd: 0.9 },
  barnstol: { yta: [0.5, 0.5], hojd: 1 },
  matbank: { yta: [1.5, 0.5], hojd: 0.9 },
  cafebord: { yta: [1, 1], hojd: 0.8, bord: 0.8 },
  rundbord: { yta: [1.5, 1.5], hojd: 0.8, bord: 0.8, rundSkiva: true },
  langbord: { yta: [2.5, 1], hojd: 0.8, bord: 0.8 },
};
