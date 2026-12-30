// Recept i 3D: sovrummet och förvaringen (sängar, byrå, skrivbord, dator, garderob). Så skrivs ett recept: delar.js.

import { lada, cyl, kula, ben, TRA, TRAM, TRAL, GUL, BLA, KRAM, GRA, INK } from "./delar.js";

export const SOVRUM = {
  sang: {
    yta: [1.5, 2.5], hojd: 1.1, sitt: [0.66, 0.3],
    delar: [
      ...ben(0.6, 1.05, 0.2, TRAM, 0.07),
      lada([1.45, 0.26, 2.35], TRA, [0, 0.3, 0]),
      lada([1.45, 1, 0.14], TRA, [0, 0.62, -1.15]),
      lada([1.45, 0.6, 0.12], TRA, [0, 0.4, 1.15]),
      lada([1.32, 0.22, 2.12], KRAM, [0, 0.5, 0], { runda: 0.09 }),
      lada([1.36, 0.18, 1.4], BLA, [0, 0.58, 0.38], { runda: 0.08 }),
      lada([1.38, 0.12, 0.3], "#ddf0fb", [0, 0.64, -0.28], { runda: 0.05 }),
      lada([0.85, 0.2, 0.42], "#ffffff", [0, 0.69, -0.8], { runda: 0.09 }),
    ],
  },
  enkelsang: { yta: [1, 2], hojd: 1 },
  vaningsang: { yta: [1.5, 2.5], hojd: 2.2 },
  hangmatta: { yta: [2, 1], hojd: 1.4 },
  golvmadrass: { yta: [1, 2], hojd: 0.25 },
  nattduksbord: {
    yta: [0.5, 0.5], hojd: 0.6, bord: 0.6,
    delar: [
      ...ben(0.16, 0.16, 0.18, TRAM, 0.035),
      lada([0.48, 0.4, 0.45], TRAL, [0, 0.38, 0]),
      lada([0.36, 0.17, 0.04], "#e6c49c", [0, 0.38, 0.23], { runda: 0.02, kant: 0.015 }),
      kula(0.03, GUL, [0, 0.38, 0.27], { kant: 0.012 }),
    ],
  },
  dator: {
    yta: [1, 0.5], hojd: 0.6, sort: "smasak",
    delar: [
      cyl([0.16, 0.18, 0.03], GRA, [0, 0.02, -0.06]),
      lada([0.06, 0.16, 0.05], GRA, [0, 0.1, -0.08], { runda: 0.02 }),
      lada([0.72, 0.46, 0.06], INK, [0, 0.38, -0.06], { runda: 0.03 }),
      lada([0.63, 0.37, 0.01], "#a9e4ff", [0, 0.38, -0.024], { runda: 0.004, kant: 0, glod: true }),
      lada([0.5, 0.035, 0.15], "#e8e4f0", [0, 0.02, 0.16], { runda: 0.012, kant: 0.012 }),
    ],
  },
  byra: {
    yta: [1, 0.5], hojd: 0.92, bord: 0.92,
    delar: [
      ...ben(0.36, 0.15, 0.12, TRAM),
      lada([0.95, 0.78, 0.45], TRAL, [0, 0.5, 0]),
      lada([0.8, 0.18, 0.04], "#e6c49c", [0, 0.28, 0.23], { runda: 0.02, kant: 0.015 }),
      kula(0.035, GUL, [0, 0.28, 0.27], { kant: 0.012 }),
      lada([0.8, 0.18, 0.04], "#e6c49c", [0, 0.51, 0.23], { runda: 0.02, kant: 0.015 }),
      kula(0.035, GUL, [0, 0.51, 0.27], { kant: 0.012 }),
      lada([0.8, 0.18, 0.04], "#e6c49c", [0, 0.74, 0.23], { runda: 0.02, kant: 0.015 }),
      kula(0.035, GUL, [0, 0.74, 0.27], { kant: 0.012 }),
    ],
  },
  skrivbord: {
    yta: [1.5, 1], hojd: 0.79, bord: 0.79,
    delar: [
      ...ben(0.64, 0.3, 0.72, TRAM),
      lada([1.48, 0.1, 0.8], TRAL, [0, 0.74, 0], { runda: 0.04 }),
      lada([0.42, 0.4, 0.6], TRA, [0.46, 0.5, 0]),
      lada([0.32, 0.13, 0.04], "#e6c49c", [0.46, 0.58, 0.31], { runda: 0.02, kant: 0.014 }),
      lada([0.32, 0.13, 0.04], "#e6c49c", [0.46, 0.41, 0.31], { runda: 0.02, kant: 0.014 }),
    ],
  },
  garderob: { yta: [1, 0.5], hojd: 2 },
};
