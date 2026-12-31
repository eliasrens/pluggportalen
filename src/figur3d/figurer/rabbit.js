// Kaninen i 3D. Måtten kommer ur rabbitArt (src/art-characters-art.js).

import { agg, hogst, kudde, kulYta } from "../nat.js";
import { BLACK, TUNN, del, kinder, ogon } from "../delar.js";
import { drag, flack, huvud, nos, nosparti, par, stdHuvud, stdKropp, stdMatt, stickerPar } from "../standard.js";

const PALS = "#EDE9F0", LJUS = "#FBF7FB", ROSA = "#F5C1CB", VIT = "#ffffff";
const NOS = [[50, 46, 9], [8.5, 6, 13]], ansikte = hogst(huvud, kulYta(...NOS));

/** Långa öron, rosa inuti. */
const ora = (d) => {
  const x = (v) => 50 + d * v, form = kudde(`M${x(8)} 22 Q${x(16)} -2 ${x(7)} 1 Q${x(3)} 10 ${x(3)} 23 L${x(8)} 22`, [x(7.5), 12], { fram: 3.6 });
  return [
    del("huvud", form, PALS),
    flack("huvud", `M${x(7)} 19 Q${x(11)} 4 ${x(7)} 6 Q${x(5)} 12 ${x(5)} 20 L${x(7)} 19`, [x(6.9), 13], form.yta, ROSA, { lyft: 0.5 }),
  ];
};
const tand = (inn, farg, lyft) => flack("huvud", `M${46.5 + inn} ${47 + inn} L${53.5 - inn} ${47 + inn} L${53.5 - inn} ${53 - inn} L${46.5 + inn} ${53 - inn} L${46.5 + inn} ${47 + inn}`, [50, 50], ansikte, farg, { lyft, glod: farg === BLACK ? 2 : 0.8 });

export const recept = {
  matt: stdMatt({ ansikte, mun: 47, svans: { fast: [63, 96, -10], r: 6 }, sticker: stickerPar("öra", [55.5, 21], [57, 0], 5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    del("svans", agg([65.5, 96, -9], [4.7, 4.7, 4.7], 14, 10), VIT), // ludden svans
    ...par(ora),
    stdHuvud(PALS),
    nosparti(NOS, PALS, { glod: 0 }), nos(ansikte, 43, "#E88A9C"),
    tand(0, BLACK, 0.35), tand(2, VIT, 0.55), drag("M46 46 Q48 49 50 46 Q52 49 54 46", ansikte, TUNN, 0.7),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
