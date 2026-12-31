// Tigern i 3D. Måtten kommer ur tigerArt (src/art-characters-art.js) och tigerBak (src/avatar-bak/bak-figurer.js).

import { fyll, hogst, kulYta, mellan, oval, pa, ror } from "../nat.js";
import { TUNN, kinder, ogon, ritat } from "../delar.js";
import { SVANS, drag, flack, huvud, kropp, nos, nosmatt, nosparti, par, rundaOron, rundaSticker, stdHuvud, stdKropp, stdMatt, svansBana, svansUr } from "../standard.js";

const PALS = "#F08A3C", LJUS = "#FFE9CC", RAND = "#46405C", VIT = "#ffffff", SVANSEN = "M64 98 Q82 100 84 86";
const NOS = nosmatt(46, 9.5, 6.7, 23.5), ansikte = hogst(huvud, kulYta(...NOS));
const ORA = [-1, 1].map((d) => [50 + d * 15, 17]);

/** Ryggens och bakhuvudets ränder till höger: [x ytterst, y ytterst, x innerst, y innerst]. Smalnar av inåt. */
const RYGG = [[66, 67.5, 53, 71.5], [67.6, 77.5, 53, 81.5], [67.6, 87.5, 53, 91.5]];
const NACKE = [[69, 29, 57, 33], [69, 39, 55, 43], [64, 48.5, 52, 52]];
const rand = (led, yta) => ([x0, y0, x1, y1]) => par((d) => {
  const x = (v) => 50 + d * (v - 50);
  return flack(led, `M${x(x0)} ${y0} Q${x((x0 + x1) / 2)} ${y0 - 0.5} ${x(x1)} ${y1} Q${x((x0 + x1) / 2 + 1)} ${y1 + 1.5} ${x(x0 - 0.5)} ${y0 + 4.5} L${x(x0)} ${y0}`,
    [x((x0 * 2 + x1) / 3), (y0 + y1) / 2 + 0.5], yta, RAND, { sida: -1, lyft: 0.6, ringar: 2, steg: 4 });
});

/** En rand från hjässan ner till en spets. */
const tagg = (a, spets, b, ner, sida) =>
  ritat("huvud", pa(mellan([[a, 15.8], [spets, ner]], [[b, 15.8], [spets, ner]], 8, 2), huvud, 0.7, sida), RAND, { glod: 0.5 });

export const recept = {
  matt: stdMatt({ ansikte, mun: 46, svans: SVANS, sticker: rundaSticker(8) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...RYGG.flatMap(rand("bal", kropp)),
    // randig svans med mörk tipp
    ...svansUr(SVANSEN, PALS, 7, 12),
    ...[[0.36, 0.42], [0.52, 0.58], [0.68, 0.74], [0.86, 1]].map(([fran, till]) =>
      ritat("svans", ror(svansBana(SVANSEN), 3.75, { nu: 10, nv: 3, fran, till }), RAND)),
    ...rundaOron(PALS, LJUS, 8),
    // öronen är mörka bakifrån, med en ljus prick
    ...ORA.flatMap(([x, y]) => {
      const yta = kulYta([x, y, 0], [6.5, 6.5, 4]);
      return [[4.9, y, RAND, 0.5], [2, y - 1.5, VIT, 0.9]].map(([r, cy, farg, lyft]) => ritat("huvud", pa(fyll(oval(x, cy, r, r, 12), [x, cy], 2), yta, lyft, -1), farg));
    }),
    stdHuvud(PALS),
    ...[[46, 48, 50, 22], [50, 52, 54, 22]].map((t) => tagg(...t, 1)),
    ...par((d) => flack("huvud", `M${50 + d * 20} 30 Q${50 + d * 16} 31 ${50 + d * 13} 30 Q${50 + d * 16} 34 ${50 + d * 20} 34 L${50 + d * 20} 30`, [50 + d * 17, 32], huvud, RAND, { lyft: 0.6 })),
    ...[[44.5, 47, 49.2, 25], [48.9, 50, 51.1, 28], [50.8, 53, 55.5, 25]].map((t) => tagg(...t, -1)),
    ...NACKE.flatMap(rand("huvud", huvud)),
    nosparti(NOS, VIT), nos(ansikte, 42.5, "#E5697E"), drag("M46 46 Q48 49 50 46 Q52 49 54 46", ansikte, TUNN),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
