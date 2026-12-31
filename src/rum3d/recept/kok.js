// Recept i 3D: köket. Så skrivs ett recept: delar.js.
// Bänkarnas höjd och djup, luckorna och färgerna ligger i kok-delar.js.
//
// Skivan är tom på alla bänkar med `bord`, så att en mikro eller ett fat får plats överallt på den.

import { lada, cyl, kula, TRA, TRAM, TRAL, GUL, ROSA, BLA, ROD, INK } from "./delar.js";
import {
  BANK, skiva, stomme, lucka, ladfront, ugnslucka, prick, stjarna,
  MINTM, LUCKA, SOCKEL, VIT, VITM, KROM, KROMM, GLAS, MORK, ORANGE, BLAD, LJUS, MINT,
} from "./kok-delar.js";

const H = BANK.hojd, F = BANK.front;
const HALL = "#4c4661";
const LIGG = [Math.PI / 2, 0, 0]; // en cylinder som pekar rakt fram

/** Burk med lock. Botten på y. */
const burk = (x, y, r, h, innehall, lock) => [
  cyl([r, r, h], GLAS, [x, y + h / 2, 0.15], { kant: 0.016 }),
  cyl([r + 0.004, r + 0.004, h * 0.6], innehall, [x, y + h * 0.34, 0.15], { kant: 0 }),
  cyl([r + 0.01, r + 0.01, 0.045], lock, [x, y + h + 0.02, 0.15], { kant: 0.014 }),
];

/** En av väggskåpets luckor: en glasruta med en hylla i. hx = handtaget. */
const glaslucka = (x, hx) => [
  lada([0.44, 0.64, 0.03], LUCKA, [x, 0.01, 0.35], { runda: 0.014, kant: 0.014 }),
  lada([0.3, 0.38, 0.02], GLAS, [x, 0.1, 0.36], { runda: 0.009, kant: 0.012 }),
  lada([0.3, 0.018, 0.012], INK, [x, 0.1, 0.368], { runda: 0, kant: 0 }),
  lada([0.035, 0.1, 0.03], KROMM, [hx, -0.2, 0.38], { runda: 0.012, kant: 0.01 }),
];

const platta = (x, z) => [
  cyl([0.14, 0.14, 0.012], ROD, [x, H + 0.004, z], { sidor: 24, kant: 0 }),
  cyl([0.11, 0.11, 0.014], HALL, [x, H + 0.006, z], { sidor: 24, kant: 0 }),
];

export const KOK = {
  kylskap: {
    yta: [1, 1], hojd: 1.95,
    delar: [
      lada([0.92, 1.9, 0.82], KROMM, [0, 0.98, 0], { runda: 0.1 }),
      lada([0.74, 0.5, 0.02], KROM, [0, 1.58, 0.405], { runda: 0.009, kant: 0 }),
      lada([0.74, 1.08, 0.02], KROM, [0, 0.67, 0.405], { runda: 0.009, kant: 0 }),
      lada([0.86, 0.03, 0.03], INK, [0, 1.28, 0.42], { runda: 0.01, kant: 0 }),
      lada([0.05, 0.3, 0.06], TRAM, [0.33, 1.5, 0.44], { runda: 0.02, kant: 0.014 }),
      lada([0.05, 0.45, 0.06], TRAM, [0.33, 0.98, 0.44], { runda: 0.02, kant: 0.014 }),
      ...stjarna(0.11, GUL, [-0.13, 1.58, 0.424]),
      lada([0.27, 0.32, 0.02], "#fff3dc", [-0.1, 0.78, 0.42], { runda: 0.008, kant: 0.012 }), // lappen
      ...[[-0.1, 0.86, 0.17], [-0.1, 0.78, 0.17], [-0.13, 0.7, 0.11]].map(([x, y, b]) => lada([b, 0.022, 0.012], BLA, [x, y, 0.427], { runda: 0, kant: 0 })),
    ],
  },
  "kok-hylla": {
    yta: [1, 0], hojd: 0.5, sort: "vagg",
    delar: [
      lada([0.96, 0.07, 0.28], TRA, [0, -0.13, 0.15], { runda: 0.03 }),
      ...[-0.34, 0.34].flatMap((x) => [
        lada([0.05, 0.1, 0.05], TRAM, [x, -0.2, 0.04], { runda: 0.02, kant: 0.016 }),
        lada([0.05, 0.05, 0.2], TRAM, [x, -0.19, 0.12], { runda: 0.02, kant: 0.016, vrid: [-0.4, 0, 0] }),
      ]),
      ...burk(-0.34, -0.095, 0.085, 0.26, GUL, ROD),
      ...burk(-0.09, -0.095, 0.08, 0.19, ROD, TRA),
      ...burk(0.13, -0.095, 0.08, 0.22, VIT, BLA),
      cyl([0.09, 0.065, 0.16], ORANGE, [0.36, -0.015, 0.15], { kant: 0.016 }),
      kula(0.075, BLAD, [0.31, 0.13, 0.15], { skala: [0.6, 1.2, 0.5], vrid: [0, 0, 0.45], kant: 0.016 }),
      kula(0.075, BLAD, [0.41, 0.13, 0.15], { skala: [0.6, 1.2, 0.5], vrid: [0, 0, -0.45], kant: 0.016 }),
    ],
  },
  "kok-mikro": {
    yta: [0.5, 0.5], hojd: 0.33, sort: "smasak",
    delar: [
      lada([0.36, 0.03, 0.26], KROMM, [0, 0.015, 0], { runda: 0.01, kant: 0.014 }),
      lada([0.46, 0.28, 0.34], VIT, [0, 0.17, 0], { runda: 0.03, kant: 0.02 }),
      lada([0.28, 0.2, 0.02], MORK, [-0.065, 0.17, 0.168], { runda: 0.009, kant: 0.01 }),
      lada([0.24, 0.16, 0.02], "#947675", [-0.065, 0.17, 0.174], { runda: 0.009, kant: 0, glod: true }),
      kula(0.08, VITM, [-0.065, 0.115, 0.186], { skala: [1, 0.2, 0.15], kant: 0.006 }),
      kula(0.055, ROD, [-0.065, 0.145, 0.186], { skala: [1, 0.8, 0.15], kant: 0.006 }),
      lada([0.09, 0.05, 0.02], BLA, [0.15, 0.245, 0.168], { runda: 0.009, kant: 0.008 }),
      ...[[0.128, 0.185], [0.172, 0.185], [0.128, 0.14], [0.172, 0.14]].map(([x, y]) => prick(0.014, KROMM, x, y, 0.172)),
      lada([0.08, 0.025, 0.02], BLAD, [0.15, 0.09, 0.168], { runda: 0.009, kant: 0 }),
    ],
  },
  "kok-bank": {
    yta: [1, 1], hojd: H, bord: H,
    delar: [
      ...stomme(1), skiva(1),
      ...ladfront(0, 0.715, 0.88, 0.15),
      ...lucka(-0.225, 0.37, 0.43, 0.48, -0.06),
      ...lucka(0.225, 0.37, 0.43, 0.48, 0.06),
      lada([0.16, 0.32, 0.02], VIT, [-0.27, 0.54, F + 0.05], { runda: 0.009, kant: 0.012 }), // kökshandduken
      lada([0.162, 0.025, 0.022], ROD, [-0.27, 0.49, F + 0.05], { runda: 0, kant: 0 }),
      lada([0.162, 0.025, 0.022], ROD, [-0.27, 0.43, F + 0.05], { runda: 0, kant: 0 }),
    ],
  },
  "kok-overskap": {
    yta: [1, 0], hojd: 0.75, sort: "vagg",
    delar: [
      lada([1, 0.72, 0.34], MINT, [0, 0, 0.17], { runda: 0.02 }),
      ...glaslucka(-0.235, -0.06), ...glaslucka(0.235, 0.06),
      ...[[-0.3, ROD, 0.09], [-0.18, GUL, 0.075]].map(([x, farg, b]) => lada([b, 0.08, 0.02], farg, [x, 0.15, 0.37], { runda: 0.009, kant: 0.006 })),
      lada([0.2, 0.07, 0.02], BLA, [0.235, 0.145, 0.37], { runda: 0.009, kant: 0.006 }),
      prick(0.06, VIT, 0.175, 0.03, 0.37, { kant: 0.006 }),
      prick(0.06, VIT, 0.295, 0.03, 0.37, { kant: 0.006 }),
      lada([0.6, 0.02, 0.12], LJUS, [0, -0.365, 0.2], { runda: 0.009, kant: 0, glod: true }),
    ],
  },
  // Ett L med hörnet till höger: höger del når ända ut i rutan och möter bänken på nästa vägg.
  // Inget hål i vinkeln, för där skulle en småsak på bänken hänga i luften.
  "kok-hornbank": {
    yta: [1.5, 1], hojd: H, bord: H,
    delar: [
      ...stomme(1.49, MINT, { x: -0.005 }), skiva(1.5), // slutar innanför den mörka gaveln, annars flimrar den
      lada([0.82, BANK.sockel, 0.88], SOCKEL, [0.33, BANK.sockel / 2, -0.015], { runda: 0.01 }),
      lada([0.89, H - BANK.skiva - BANK.sockel, 0.96], MINTM, [0.305, (H - BANK.skiva + BANK.sockel) / 2, 0.018], { runda: 0.02 }),
      lada([0.95, BANK.skiva - 0.002, 0.97], TRA, [0.275, H - BANK.skiva / 2, 0.015], { runda: 0.02 }),
      ...ladfront(-0.445, 0.715, 0.52, 0.15),
      ...lucka(-0.445, 0.37, 0.52, 0.48, -0.25),
      kula(0.025, KROMM, [0.3, 0.68, 0.5], { kant: 0.01 }), // grytlappen på sin krok
      lada([0.2, 0.22, 0.02], ROSA, [0.3, 0.54, 0.505], { runda: 0.009, kant: 0.012 }),
      ...stjarna(0.05, VIT, [0.3, 0.54, 0.512]),
    ],
  },
  "kok-flakt": {
    yta: [1, 0], hojd: 0.75, sort: "vagg",
    delar: [
      lada([0.3, 0.4, 0.28], KROM, [0, 0.175, 0.15], { runda: 0.02 }),
      cyl([0.18, 0.43, 0.28], KROM, [0, -0.09, 0.24], { sidor: 28, skala: [1, 1, 0.48] }),
      lada([0.98, 0.13, 0.47], KROMM, [0, -0.285, 0.24], { runda: 0.03 }),
      ...[0.14, 0.22, 0.3].map((x) => prick(0.024, MORK, x, -0.285, 0.478)),
      prick(0.024, BLAD, -0.3, -0.285, 0.478),
      ...[-0.2, 0.2].map((x) => cyl([0.09, 0.09, 0.02], LJUS, [x, -0.355, 0.26], { kant: 0, glod: true })),
    ],
  },
  "kok-diskho": {
    yta: [1, 1], hojd: H,
    delar: [
      ...stomme(1), skiva(1),
      lada([0.56, 0.03, 0.5], KROM, [0.06, H, 0.05], { runda: 0.014, kant: 0.012 }),
      lada([0.46, 0.01, 0.4], KROMM, [0.06, H + 0.014, 0.05], { runda: 0.004, kant: 0 }),
      cyl([0.03, 0.03, 0.008], MORK, [0.06, H + 0.02, 0.05], { kant: 0 }),
      cyl([0.055, 0.06, 0.07], KROM, [-0.12, H + 0.035, -0.28], { kant: 0.014 }), // kranen
      cyl([0.026, 0.026, 0.24], KROMM, [-0.12, H + 0.15, -0.28], { sidor: 10, kant: 0.014 }),
      cyl([0.026, 0.026, 0.1], KROMM, [-0.09, H + 0.29, -0.25], { sidor: 10, kant: 0.014, vrid: [0.6, 0, -0.6] }),
      lada([0.05, 0.05, 0.17], KROMM, [0, H + 0.32, -0.16], { runda: 0.02, kant: 0.014, vrid: [0, 0.8, 0] }),
      cyl([0.024, 0.024, 0.1], KROMM, [0.06, H + 0.28, -0.1], { sidor: 10, kant: 0.014 }),
      kula(0.025, BLA, [0.06, H + 0.18, -0.1], { skala: [1, 1.4, 1], kant: 0.01 }),
      cyl([0.045, 0.05, 0.16], BLAD, [0.4, H + 0.08, -0.24], { kant: 0.014 }), // diskmedlet
      cyl([0.02, 0.025, 0.06], VIT, [0.4, H + 0.19, -0.24], { sidor: 10, kant: 0.012 }),
      cyl([0.016, 0.016, 0.17], TRAM, [-0.36, H + 0.08, -0.26], { sidor: 8, kant: 0.012, vrid: [0, 0, -0.35] }), // diskborsten
      lada([0.1, 0.08, 0.08], GUL, [-0.32, H + 0.18, -0.26], { runda: 0.03, kant: 0.014, vrid: [0, 0, -0.35] }),
      ...lucka(-0.225, 0.46, 0.43, 0.66, -0.06),
      ...lucka(0.225, 0.46, 0.43, 0.66, 0.06),
    ],
  },
  "kok-diskmaskin": {
    yta: [1, 1], hojd: H, bord: H,
    delar: [
      ...stomme(1, VIT), skiva(1),
      lada([0.98, 0.016, 0.02], INK, [0, 0.67, F + 0.002], { runda: 0, kant: 0 }),
      prick(0.024, BLAD, -0.38, 0.74, F + 0.004), prick(0.024, BLAD, -0.29, 0.74, F + 0.004),
      lada([0.26, 0.07, 0.02], MORK, [0.27, 0.74, F + 0.004], { runda: 0.009, kant: 0.01 }),
      lada([0.48, 0.05, 0.04], KROMM, [0, 0.6, F + 0.03], { runda: 0.018, kant: 0.012 }),
      lada([0.8, 0.38, 0.02], VITM, [0, 0.33, F + 0.004], { runda: 0.009, kant: 0 }),
      ...[[-0.13, 0.33, 0.085], [0.06, 0.4, 0.052], [0.18, 0.27, 0.065]].map(([x, y, r]) => prick(r, VIT, x, y, F + 0.02, { skala: [1, 1, 0.15], kant: 0.01 })),
      ...stjarna(0.065, GUL, [0.29, 0.44, F + 0.02]), ...stjarna(0.05, BLA, [-0.29, 0.22, F + 0.02]),
    ],
  },
  "kok-spis": {
    yta: [1, 1], hojd: H,
    delar: [
      ...stomme(1, VIT, { sockel: KROMM }), skiva(1, HALL),
      ...platta(-0.24, 0.2), ...platta(0.24, 0.2), ...platta(0.24, -0.2),
      cyl([0.18, 0.17, 0.15], ROD, [-0.24, H + 0.08, -0.2], { sidor: 24 }), // grytan
      lada([0.48, 0.03, 0.06], ROD, [-0.24, H + 0.11, -0.2], { runda: 0.014, kant: 0.016 }),
      kula(0.19, ROSA, [-0.24, H + 0.155, -0.2], { skala: [1, 0.32, 1], kant: 0.02 }),
      kula(0.03, KROMM, [-0.24, H + 0.235, -0.2], { kant: 0.014 }),
      ...[-0.36, -0.2, 0.2, 0.36].map((x) => cyl([0.045, 0.045, 0.04], KROMM, [x, 0.745, F + 0.02], { vrid: LIGG, kant: 0.012 })),
      lada([0.16, 0.07, 0.02], BLA, [0, 0.745, F + 0.004], { runda: 0.009, kant: 0.01 }),
      ...ugnslucka(0.405, 0.53, VITM, [[-0.17, 0.07, 0.8], [0, 0.07, 0.8], [0.17, 0.07, 0.8]]),
    ],
  },
  "kok-ugn": {
    yta: [1, 1], hojd: 2,
    delar: [
      ...stomme(1, MINT, { topp: 2 }),
      ...lucka(0, 1.665, 0.86, 0.5, 0.36),
      ...ugnslucka(1.03, 0.6, KROM, [[0, 0.17, 0.75, 1.25]]),
      ...[-0.1, 0, 0.1].map((x) => lada([0.022, 0.09, 0.012], TRAM, [x, 0.95, F + 0.092], { runda: 0, kant: 0, vrid: [0, 0, -0.6] })), // snitten i limpan
      ...ladfront(0, 0.545, 0.86, 0.22),
      ...ladfront(0, 0.275, 0.86, 0.22),
    ],
  },
  "kok-o": {
    yta: [2, 1], hojd: H, bord: H,
    delar: [
      ...stomme(1.8), skiva(2),
      ...[0.7, 0.46, 0.22].flatMap((y) => ladfront(-0.6, y, 0.46, 0.2)),
      ...lucka(-0.12, 0.46, 0.38, 0.68, 0.02),
      ...lucka(0.3, 0.46, 0.38, 0.68, 0.16),
      lada([0.28, 0.68, 0.03], MINTM, [0.68, 0.46, F + 0.01], { runda: 0.014, kant: 0.014 }), // den öppna hyllan
      lada([0.28, 0.03, 0.05], TRA, [0.68, 0.46, F + 0.04], { runda: 0.01, kant: 0.01 }),
      kula(0.05, ORANGE, [0.65, 0.6, F + 0.04], { skala: [1, 1, 0.5], kant: 0.01 }),
      kula(0.05, ROD, [0.72, 0.6, F + 0.04], { skala: [1, 1, 0.5], kant: 0.01 }),
      cyl([0.1, 0.05, 0.09], VIT, [0.68, 0.525, F + 0.04], { skala: [1, 1, 0.4], kant: 0.01 }),
      lada([0.2, 0.17, 0.05], TRAL, [0.68, 0.225, F + 0.035], { runda: 0.02, kant: 0.01 }),
    ],
  },
  "kok-kylfrys": {
    yta: [1, 1], hojd: 2,
    delar: [
      ...stomme(0.98, VIT, { topp: 2, sockel: KROMM }),
      lada([0.8, 1.06, 0.02], VITM, [0, 1.39, F], { runda: 0.009, kant: 0 }),
      ...[0.78, 0.43].map((y) => lada([0.97, 0.022, 0.02], INK, [0, y, F + 0.002], { runda: 0, kant: 0 })),
      lada([0.05, 0.56, 0.05], KROMM, [0.34, 1.52, F + 0.03], { runda: 0.02, kant: 0.014 }),
      ...[0.62, 0.27].map((y) => lada([0.4, 0.05, 0.05], KROMM, [0, y, F + 0.03], { runda: 0.02, kant: 0.014 })),
      lada([0.22, 0.11, 0.02], MORK, [-0.23, 1.8, F + 0.01], { runda: 0.009, kant: 0.01 }),
      lada([0.12, 0.025, 0.02], GLAS, [-0.23, 1.8, F + 0.016], { runda: 0, kant: 0, glod: true }),
      lada([0.36, 0.42, 0.02], "#fff3dc", [-0.13, 1.28, F + 0.01], { runda: 0.009, kant: 0.01 }), // teckningen
      prick(0.06, GUL, -0.2, 1.36, F + 0.02, { skala: [1, 1, 0.12] }),
      lada([0.28, 0.035, 0.02], BLAD, [-0.13, 1.14, F + 0.016], { runda: 0.009, kant: 0 }),
      prick(0.04, ROD, -0.13, 1.5, F + 0.026), ...stjarna(0.08, GUL, [0.15, 1.58, F + 0.02]), prick(0.04, BLA, 0.15, 1.02, F + 0.014, { kant: 0.01 }),
    ],
  },
};
