// Räven i 3D. Måtten kommer ur foxArt (src/art-characters-art.js) och ravBak (src/avatar-bak/bak-figurer.js).

import { kulHuvud, skapaMatt } from "../fasten.js";
import { agg, bana, fyll, hogst, kroppYta, kulYta, mellan, oronYta, oval, pa, spetsora, streck, svarvad } from "../nat.js";
import { BLACK, LINJE, STDKROPP, arm, benen, black, del, kinder, ogon, ritat, svans } from "../delar.js";

const PALS = "#F49E4C", MAGE = "#FFE9CC", VIT = "#ffffff", MORK = "#8A6242", SKUGGA = "#E08A3C";
const HUVUD = [[50, 36, 0], [20.5, 20.5, 19.5]], NOS = [[50, 46, 8.2], [10, 6.9, 17.8]], DJUP = 0.82;

const huvud = kulYta(...HUVUD), ansikte = hogst(huvud, kulYta(...NOS)), kropp = kroppYta(STDKROPP, DJUP);

const oraTre = (dir) => { const x = 50 + dir * 14; return [[x - dir * 4.2, 24], [x + dir * 3.9, 5.5], [x + dir * 10, 21]]; };
const ORON = [-1, 1].map((dir) => { const [a, spets, b] = oraTre(dir); return { namn: "öra", fot: [(a[0] + b[0]) / 2, 22.5, 0], spets: [...spets, 0], r: 7 }; });

/** Örat ur pointyEar, 1,5 innanför kanten. dir = −1 vänster, 1 höger. */
function ora(dir) {
  const x = 50 + dir * 14, tre = oraTre(dir), yta = oronYta(...tre, 5, 0);
  return [
    del("huvud", spetsora(...tre, 5, 0), PALS),
    // vitt inne i örat, och den mörka tippen som bara syns bakifrån
    ritat("huvud", pa(mellan([[x - dir * 1.5, 19], [x + dir * 4, 8.5]], [[x + dir * 8, 17], [x + dir * 4, 8.5]], 10, 6), yta, 0.7), VIT),
    ritat("huvud", pa(mellan([[x + dir * 0.6, 12.5], [x + dir * 3.9, 4.6]], [[x + dir * 7.3, 12.5], [x + dir * 3.9, 4.6]], 8, 5), yta, 0.7, -1), MORK),
  ];
}

export const recept = {
  matt: skapaMatt({
    kropp: { profil: STDKROPP, djup: DJUP },
    huvud: kulHuvud(...HUVUD), ansikte,
    vila: { armV: 31, armH: 55 },
    hals: { nacke: 61, axlar: 4.5 },
    svans: { fast: [50, 93, -13], r: 7 },
    sticker: ORON,
  }),
  delar: ({ fot }) => [
    ...benen(fot, PALS),
    del("bal", svarvad(STDKROPP, DJUP, 32), PALS),
    ritat("bal", pa(fyll(oval(50, 87, 12.5, 13.5, 24), [50, 87], 5), kropp, 0.5), MAGE, { glod: 0.5 }),
    ...arm("armV", "M37 66 Q29 72 28 80", [28, 81], PALS),
    ...arm("armH", "M63 66 Q75 68 78 75", [79, 77], PALS),
    // yvig svans med vit tipp
    ...svans([[50, 93, -13], [58, 93, -18], [70, 89.5, -18], [79.5, 84, -15], [83, 76, -12], [79, 69, -10]],
      (t) => 3.2 + 4.6 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) - 4.6 * Math.max(0, t - 0.7) ** 1.2 * 3, PALS,
      { tipp: 0.62, tippfarg: VIT, tagg: 0.04, nu: 14, nv: 16 }),
    ...ora(-1), ...ora(1),
    del("huvud", agg(...HUVUD, 28, 18), PALS),
    // vitt kindfjun, nosparti, nos och mun
    ritat("huvud", pa(mellan(bana("M31.5 44 Q40 54 50 52 Q60 54 68.5 44", 10), bana("M31.5 44 Q38 57 50 57 Q62 57 68.5 44", 10), 40, 4), huvud, 0.5), MAGE, { glod: 0.7 }),
    del("huvud", agg(...NOS, 20, 12), VIT, { kant: 1.7, glod: 0.6 }),
    del("huvud", agg([50, 42.3, 23.4], [3.2, 2.5, 2.6], 12, 8), BLACK, { kant: 0, glod: 2 }),
    black("huvud", pa(streck(bana("M44.5 47 Q50 52.5 55.5 47"), LINJE), ansikte, 0.45)),
    ...ogon(huvud), ...kinder(huvud),
    // pälsen i nacken
    ritat("huvud", pa(streck(bana("M40 50 L43.5 54 L47 50.5 L50 55 L53 50.5 L56.5 54 L60 50"), 2.4), huvud, 0.4, -1), SKUGGA),
  ],
};
