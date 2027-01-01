// Igelkotten i 3D. Måtten kommer ur hedgehogArt (src/art-characters-art.js). Framifrån ser den ut som i bilden. Taggarna
// är ett eget lager över ryggen, hjässan och nacken, och pekar bakåt och nedåt så att de inte når armarna.

import { kulHuvud } from "../fasten.js";
import { tagg } from "../kantigt.js";
import { bana, fyll, kroppYta, mellan, oval, pa } from "../bildform.js";
import { antal, mjuk, radieVid, svarvad } from "../nat.js";
import { BLACK, HANDFRAM, LINJE, armar, benen, del, kinder, ogon, profilUr, ritat } from "../delar.js";
import { DJUP, HUVUD, huvud, kalott, leende, linje, nos, over, par, stdHuvud, stdMatt, tat } from "../standard.js";

const TAGG = "#8A6242", HUD = "#E7C9A5", MAGE = "#F3E3CE", KANT = 1.6;
const KROPP = profilUr("M50 58.5 Q41 58.5 36 62 Q32 63 32 66 C28 86 30 104 50 104", 9);
const kropp = kroppYta(KROPP, DJUP);
/** Till det som sitter runt halsen: framtill går det utanpå taggkragen, som är lika vid hela vägen upp till hakan. */
const TAGGAR = 3.4;
const runt = (a, y) => {
  const r = Math.max(radieVid(KROPP, y), y < 66 ? (radieVid(KROPP, 65) + TAGGAR) * Math.min(1, Math.max(0, Math.cos(a) * 2.2)) : 0);
  return [r * Math.sin(a), r * DJUP * Math.cos(a)];
};
/** Framsidan för det som hänger på bröstet: utanpå taggkragen, och nedanför den mjukt in till kroppen. */
const framsida = (x, y) => {
  const krage = DJUP * Math.sqrt(Math.max(0, (radieVid(KROPP, 65) + TAGGAR) ** 2 - (x - 50) ** 2)), t = mjuk(65, 72, y);
  return Math.max(kropp(x, y), krage * (1 - t) + kropp(x, y) * t);
};

/** En tagg ut från ytan: normalen dras bakåt och nedåt. */
function pekar(led, [x, y, z], n, langd, r, [bakat, ner]) {
  const v = [n[0] * 0.55, n[1] + ner, n[2] - bakat], l = Math.hypot(...v);
  return del(led, tagg([x - n[0], y - n[1], z - n[2]], [x, y, z].map((p, i) => p + (v[i] / l) * langd), r), TAGG, { kant: KANT });
}
/** Ryggens taggar i förskjutna rader. a = vinkeln från rakt bakåt. */
const ryggtaggar = () => [69, 77.5, 86, 94].flatMap((y, rad) => {
  const n = rad % 2 ? 5 : 4, ut = rad % 2 ? 1.15 : 0.9;
  return Array.from({ length: n }, (_, i) => {
    const a = -ut + (2 * ut * i) / (n - 1), r = radieVid(KROPP, y);
    return pekar("bal", [50 + r * Math.sin(a), y, -r * DJUP * Math.cos(a)], [Math.sin(a), 0, -Math.cos(a)], 8.5, 4, [0.35, 0.9]);
  });
});
/**
 * Huvudets taggar, från hjässan och ner i nacken. b = vinkeln från hjässan bakåt. Den översta raden ryms under en hatt och
 * nästa börjar nedanför hattens kant, så att ingen tagg går igenom den.
 */
const nacktaggar = () => [[20, 3], [61, 5], [82, 4], [102, 5]].flatMap(([b, n]) => Array.from({ length: n }, (_, i) => {
  const v = (b * Math.PI) / 180, a = n === 1 ? 0 : -1.05 + (2.1 * i) / (n - 1), k = [Math.sin(v) * Math.sin(a), -Math.cos(v), -Math.sin(v) * Math.cos(a)];
  return pekar("huvud", k.map((c, j) => HUVUD[0][j] + HUVUD[1][j] * c), k, 9, 4.4, [0.35, 0.57 + 0.18 * Math.sin(v)]);
}));

/** Taggkragen under hakan: bildens sicksack fram på halsen. */
const krage = () => [-44, -15, 15, 44].map((g) => {
  const a = (g * Math.PI) / 180, r = radieVid(KROPP, 65) - 1.5, k = [Math.sin(a), Math.cos(a) * DJUP];
  return del("bal", tagg([50 + r * k[0], 66, r * k[1]], [50 + (r + 1.2) * k[0], 57, (r + 1.2) * k[1]], 3), TAGG, { kant: 2.2 });
});

/** Taggkronan i pannan: bildens sicksack på huvudets yta. */
const KRONA = [[30, 34], [33, 20], [37, 30], [41, 15.8], [45, 28], [50, 15.2], [55, 28], [59, 15.8], [63, 30], [67, 20], [70, 34]];
const krona = () => {
  const under = bana("M30 34 Q50 30 70 34", antal(20, 10));
  return [
    ritat("huvud", pa(mellan(KRONA, under, 20, 5), huvud, 0.9), TAGG, { glod: 0.3 }),
    linje(tat(KRONA), over(huvud, 0.6), LINJE - 0.4, 40),
    linje(bana("M30 34 Q50 30 70 34", 8), over(huvud, 0.2), LINJE - 0.4, 10),
  ];
};

export const recept = {
  matt: stdMatt({
    kropp: { profil: KROPP, djup: DJUP, runt, yta: framsida }, huvud: kulHuvud(...HUVUD), mun: 50, bandslut: 112,
    vila: { armV: 32, armH: 55, ga: 35 },
    leder: { armV: { vid: [35, 68, 0] }, armH: { vid: [65, 68, 0] } },
    hand: { V: [27, 83, HANDFRAM], H: [80, 79, HANDFRAM] },
    rygg: { yta: (x, y) => -kropp(x, y) - 4, djup: 20.2, sjunk: 4 }, // utanpå taggarna
  }),
  delar: ({ fot }) => [
    ...benen(fot, HUD),
    del("bal", svarvad(KROPP, DJUP, 30), TAGG),
    ...par((d) => del("bal", tagg([50 + d * 15, 66, 0], [50 + d * 16.3, 57.5, 0], 3.4), TAGG, { kant: 2.4 })), // axlarnas taggar
    ...krage(), ...ryggtaggar(),
    ritat("bal", pa(fyll(oval(50, 89.5, 12, 11.4, 24), [50, 89.5], 5), kropp, 0.7), MAGE, { glod: 0.5 }),
    ...armar(HUD, { ner: 2 }),
    stdHuvud(HUD),
    kalott(TAGG, { lut: 20 }), // taggarnas botten på hjässan och i nacken
    ...krona(), ...nacktaggar(),
    nos(over(huvud), 47, BLACK, 2.6, 2), leende(huvud, 50, 4),
    ...ogon(over(huvud)), ...kinder(huvud, 44),
  ],
};
