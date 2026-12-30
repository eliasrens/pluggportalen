// Recept i 3D: köket. Så skrivs ett recept: delar.js.

import { lada, GUL, ROSA, GRA, INK } from "./delar.js";

export const KOK = {
  kylskap: {
    yta: [1, 1], hojd: 1.95,
    delar: [
      lada([0.92, 1.9, 0.82], "#e9f4f7", [0, 0.98, 0], { runda: 0.1 }),
      lada([0.86, 0.03, 0.03], INK, [0, 1.28, 0.42], { runda: 0.01, kant: 0 }),
      lada([0.05, 0.3, 0.06], GRA, [-0.33, 1.5, 0.44], { runda: 0.02, kant: 0.014 }),
      lada([0.05, 0.45, 0.06], GRA, [-0.33, 0.98, 0.44], { runda: 0.02, kant: 0.014 }),
      lada([0.18, 0.22, 0.02], GUL, [0.15, 1.55, 0.42], { runda: 0.008, kant: 0.012 }),
      lada([0.16, 0.16, 0.02], ROSA, [0.2, 1, 0.42], { runda: 0.008, kant: 0.012 }),
    ],
  },
  "kok-hylla": { yta: [1, 0], hojd: 0.5, sort: "vagg" },
  "kok-mikro": { yta: [0.5, 0.5], hojd: 0.35, sort: "smasak" },
  "kok-bank": { yta: [1, 1], hojd: 0.9, bord: 0.9 },
  "kok-overskap": { yta: [1, 0], hojd: 0.75, sort: "vagg" },
  "kok-hornbank": { yta: [1.5, 1.5], hojd: 0.9, bord: 0.9 },
  "kok-flakt": { yta: [1, 0], hojd: 1, sort: "vagg" },
  "kok-diskho": { yta: [1, 1], hojd: 0.9 },
  "kok-diskmaskin": { yta: [1, 1], hojd: 0.9, bord: 0.9 },
  "kok-spis": { yta: [1, 1], hojd: 0.9 },
  "kok-ugn": { yta: [1, 1], hojd: 2 },
  "kok-o": { yta: [2, 1], hojd: 0.9, bord: 0.9 },
  "kok-kylfrys": { yta: [1, 1], hojd: 2 },
};
