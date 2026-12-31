// Recept i 3D: det som köksmöblerna har gemensamt. Bänkskåpens höjd och djup står bara här, i BANK.
//
//   ...stomme(bredd, farg?)            sockeln och skåpet under en bänkskiva
//   skiva(bredd, farg?)                bänkskivan, ända ut i kanterna så att två bänkar möts
//   ...lucka(x, y, b, h, hx)           en lucka med lodrätt handtag vid x = hx
//   ...ladfront(x, y, b, h)            en låda med vågrätt handtag
//   ...ugnslucka(y, h, brod)           en ugn mitt på fronten: handtag, varmt fönster och det som gräddas
//   ...stjarna(radie, farg, [x, y, z])  femuddig platt stjärna, vänd framåt
//   prick(radie, farg, x, y, z?, val?) en platt rund prick på fronten: lampa, knapp, bubbla

import { lada, cyl, kula, TRA } from "./delar.js";

/** Alla skåp på golvet har baksidan mot väggen på samma djup, och de låga har skivan på samma höjd. */
export const BANK = {
  hojd: 0.9, // skivans ovansida
  skiva: 0.09, // skivans tjocklek
  sockel: 0.1,
  bak: -0.47, // baksidan. Med konturen når den precis väggen när möbeln är en ruta djup
  front: 0.41, // skåpets framsida, samma som kylskåpets
  kant: 0.45, // skivans framkant
};

// Färgerna är dagens bilders (art-furniture-kok.js).
export const MINT = "#9ed9c0";
export const MINTM = "#7fc4a8";
export const LUCKA = "#c9f0dc";
export const SOCKEL = "#5e9c86";
export const VIT = "#ffffff";
export const VITM = "#dce7f2";
export const KROM = "#c6d6e8";
export const KROMM = "#a9c2de";
export const GLAS = "#c9eefb";
export const MORK = "#46557a";
export const ORANGE = "#f49e4c";
export const BLAD = "#6fc66f";
export const BULLE = "#f2a93b";
export const LJUS = "#fde9a8";
const VARMT = "#a67d61"; // det orange skenet bakom ugnens mörka ruta

const djup = (fran, till) => [till - fran, (fran + till) / 2];

/** Skåpet från sockeln upp till `topp`. */
export function stomme(b, farg = MINT, { topp = BANK.hojd - BANK.skiva, sockel = SOCKEL, x = 0 } = {}) {
  const [d, z] = djup(BANK.bak, BANK.front), [ds, zs] = djup(BANK.bak, BANK.front - 0.07);
  return [
    lada([b, BANK.sockel, ds], sockel, [x, BANK.sockel / 2, zs], { runda: 0.01 }),
    lada([b, topp - BANK.sockel, d], farg, [x, (topp + BANK.sockel) / 2, z], { runda: 0.02 }),
  ];
}

export function skiva(b, farg = TRA) {
  const [d, z] = djup(BANK.bak, BANK.kant);
  return lada([b, BANK.skiva, d], farg, [0, BANK.hojd - BANK.skiva / 2, z], { runda: 0.02 });
}

export const lucka = (x, y, b, h, hx) => [
  lada([b, h, 0.03], LUCKA, [x, y, BANK.front + 0.01], { runda: 0.014, kant: 0.014 }),
  lada([0.035, 0.15, 0.03], KROMM, [hx, y + h / 2 - 0.12, BANK.front + 0.04], { runda: 0.012, kant: 0.01 }),
];

export const ladfront = (x, y, b, h) => [
  lada([b, h, 0.03], LUCKA, [x, y, BANK.front + 0.01], { runda: 0.014, kant: 0.014 }),
  lada([0.2, 0.035, 0.03], KROMM, [x, y, BANK.front + 0.04], { runda: 0.012, kant: 0.01 }),
];

export const prick = (radie, farg, x, y, z = BANK.front + 0.03, val = {}) => kula(radie, farg, [x, y, z], { skala: [1, 1, 0.3], kant: 0, ...val });

export const stjarna = (r, farg, [x, y, z]) => [
  cyl([r * 0.5, r * 0.5, 0.012], farg, [x, y, z], { sidor: 10, vrid: [Math.PI / 2, 0, 0], kant: 0 }),
  ...[0, 1, 2, 3, 4].map((i) => {
    const v = (i * 2 * Math.PI) / 5;
    return cyl([0, r * 0.36, r * 0.7], farg, [x - Math.sin(v) * r * 0.65, y + Math.cos(v) * r * 0.65, z], { sidor: 4, skala: [1, 1, 0.04 / r], vrid: [0, 0, v], kant: 0 });
  }),
];

export const ugnslucka = (y, h, farg, brod) => [
  lada([0.8, h, 0.03], farg, [0, y, BANK.front + 0.01], { runda: 0.014, kant: 0.014 }),
  lada([0.66, 0.045, 0.04], KROMM, [0, y + h / 2 - 0.06, BANK.front + 0.045], { runda: 0.018, kant: 0.01 }),
  lada([0.64, h - 0.2, 0.02], MORK, [0, y - 0.05, BANK.front + 0.02], { runda: 0.009, kant: 0.012 }),
  lada([0.56, h - 0.27, 0.02], VARMT, [0, y - 0.05, BANK.front + 0.026], { runda: 0.009, kant: 0, glod: true }),
  ...brod.map(([x, r, platt, bred = 1]) => kula(r, BULLE, [x, y - h / 2 + 0.1 + r * platt * 0.7, BANK.front + 0.036], { skala: [bred, platt, 0.3], kant: 0.008 })),
  lada([0.54, 0.018, 0.02], KROMM, [0, y - h / 2 + 0.09, BANK.front + 0.034], { runda: 0.008, kant: 0 }),
];
