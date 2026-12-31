// Hunden i 3D. Måtten kommer ur dogArt (src/art-characters-art.js).

import { bana, hogst, kulYta } from "../bildform.js";
import { BLACK, kinder, ogon } from "../delar.js";
import { SVANS, form, huvud, linje, nos, nosmatt, nosparti, over, par, prick, skratt, stdHuvud, stdKropp, stdMatt, svansUr } from "../standard.js";

const PALS = "#C9996B", LJUS = "#F0DFC2", FLACK = "#A97B4F";
const NOS = nosmatt(47, 9, 6.2, 24), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 49, svans: SVANS, vila: { upp: 120 } }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...svansUr("M65 96 Q80 92 82 80", PALS),
    stdHuvud(PALS),
    // hängande öron utanpå huvudet
    ...par((d) => {
      const x = (v) => 50 + d * v;
      return [linje(bana(`M${x(16)} 23.5 Q${x(21)} 34 ${x(17)} 48.5`), huvud), form("huvud", `M${x(19)} 20 Q${x(30)} 24 ${x(27)} 44 Q${x(25)} 54 ${x(17)} 49 Q${x(21)} 34 ${x(16)} 24 L${x(19)} 20`, [x(22.5), 38], FLACK, { z: (a, b) => 0.95 * huvud(a, b), fram: 3.5, bak: 9 })];
    }),
    prick("huvud", 59, 33, 9.5, huvud, FLACK),
    nosparti(NOS, LJUS), nos(ansikte, 44, BLACK), ...skratt(ansikte, 49, 5.5),
    ...ogon(over(huvud)), ...kinder(huvud, 44),
  ],
};
