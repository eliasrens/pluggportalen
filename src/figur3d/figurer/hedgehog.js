// Igelkotten i 3D. Måtten kommer ur hedgehogArt (src/art-characters-art.js). Framifrån ser den ut som i bilden. Taggarna
// är ett eget lager över ryggen, hjässan och nacken, och pekar bakåt och nedåt så att de inte når armarna.

import { kulHuvud } from "../fasten.js";
import { tagg } from "../kantigt.js";
import { agg, antal, bana, fyll, kroppYta, mellan, oval, pa, radieVid, svarvad } from "../nat.js";
import { BLACK, LINJE, arm, benen, del, kinder, ogon, profilUr, ritat } from "../delar.js";
import { DJUP, HUVUD, huvud, leende, linje, nos, over, par, stdHuvud, stdMatt } from "../standard.js";

const TAGG = "#8A6242", HUD = "#E7C9A5", MAGE = "#F3E3CE", KANT = 1.6;
const KROPP = profilUr("M50 58.5 Q41 58.5 36 62 Q32 63 32 66 C28 86 30 104 50 104", 7);
const kropp = kroppYta(KROPP, DJUP);

/** En tagg ut från ytan: normalen dras bakåt och nedåt. */
function pekar(led, [x, y, z], n, langd, r, [bakat, ner]) {
  const v = [n[0] * 0.55, n[1] + ner, n[2] - bakat], l = Math.hypot(...v);
  return del(led, tagg([x - n[0], y - n[1], z - n[2]], [x, y, z].map((p, i) => p + (v[i] / l) * langd), r), TAGG, { kant: KANT });
}
/** Ryggens taggar i förskjutna rader. a = vinkeln från rakt bakåt. */
const ryggtaggar = () => [70, 77, 84, 91, 97].flatMap((y, rad) => {
  const n = rad % 2 ? 6 : 5, ut = 1.12;
  return Array.from({ length: n }, (_, i) => {
    const a = -ut + (2 * ut * i) / (n - 1), r = radieVid(KROPP, y);
    return pekar("bal", [50 + r * Math.sin(a), y, -r * DJUP * Math.cos(a)], [Math.sin(a), 0, -Math.cos(a)], 6.5, 3.1, [0.5, 0.5]);
  });
});
/** Huvudets taggar, från hjässan och ner i nacken. b = vinkeln från hjässan bakåt. */
const nacktaggar = () => [[14, 3], [38, 5], [62, 6], [86, 7], [110, 6]].flatMap(([b, n]) => Array.from({ length: n }, (_, i) => {
  const v = (b * Math.PI) / 180, a = n === 1 ? 0 : -1.15 + (2.3 * i) / (n - 1), k = [Math.sin(v) * Math.sin(a), -Math.cos(v), -Math.sin(v) * Math.cos(a)];
  return pekar("huvud", k.map((c, j) => HUVUD[0][j] + HUVUD[1][j] * c), k, 6.5, 3.3, [0.6, 0.25]);
}));

/** Taggkronan i pannan: bildens sicksack på huvudets yta. */
const KRONA = [[30, 34], [33, 20], [37, 30], [41, 15.8], [45, 28], [50, 15.2], [55, 28], [59, 15.8], [63, 30], [67, 20], [70, 34]];
const krona = () => {
  const under = bana("M30 34 Q50 30 70 34", antal(20, 10));
  return [
    ritat("huvud", pa(mellan(KRONA, under, 20, 5), huvud, 0.45), TAGG, { glod: 0.3 }),
    ...KRONA.slice(1).map((p, i) => linje([0, 1, 2, 3].map((k) => KRONA[i].map((v, j) => v + ((p[j] - v) * k) / 3)), over(huvud, 0.2), LINJE - 0.4, 4)),
    linje(bana("M30 34 Q50 30 70 34", 8), over(huvud, 0.2), LINJE - 0.4, 10),
  ];
};

export const recept = {
  matt: stdMatt({
    kropp: { profil: KROPP, djup: DJUP }, huvud: kulHuvud(...HUVUD), mun: 50,
    vila: { armV: 32, armH: 55 },
    leder: { armV: { vid: [37, 68, 11] }, armH: { vid: [63, 68, 11] } },
    hand: { V: [28, 83, 9.6], H: [79, 79, 9.6] },
    rygg: { yta: (x, y) => -kropp(x, y) - 4, djup: 19 }, // utanpå taggarna
  }),
  delar: ({ fot }) => [
    ...benen(fot, HUD),
    del("bal", svarvad(KROPP, DJUP, 30), TAGG),
    ...par((d) => del("bal", tagg([50 + d * 15, 66, 0], [50 + d * 16.3, 57.5, 0], 3.4), TAGG, { kant: 2.4 })), // axlarnas taggar
    ...ryggtaggar(),
    ritat("bal", pa(fyll(oval(50, 90, 12, 12, 24), [50, 90], 5), kropp, 0.5), MAGE, { glod: 0.5 }),
    ...arm("armV", "M37 68 Q29 74 28 82", [28, 83], HUD),
    ...arm("armH", "M63 68 Q75 70 78 77", [79, 79], HUD),
    stdHuvud(HUD),
    del("huvud", agg([50, 36, -3], [20.7, 20.7, 18], 24, 14), TAGG, { kant: 0 }), // taggarnas botten på hjässan och i nacken
    ...krona(), ...nacktaggar(),
    nos(over(huvud), 47, BLACK, 2.6, 2), leende(huvud, 50, 4),
    ...ogon(over(huvud)), ...kinder(huvud, 44),
  ],
};
