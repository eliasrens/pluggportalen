// Apan i 3D. Måtten kommer ur monkeyArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { BLACK, TUNN, kinder, ogon } from "../delar.js";
import { SVANS, drag, flack, huvud, nos, nosmatt, nosparti, over, ovaltOra, par, stdHuvud, stdKropp, stdMatt, svansUr } from "../standard.js";

const PALS = "#A9764E", LJUS = "#E7C39B";
const NOS = nosmatt(47, 9.5, 6, 21.8), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 48, svans: SVANS }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...svansUr("M64 98 Q86 98 84 78", PALS, 6),
    ...par((d) => ovaltOra([50 + d * 23, 35], [7.5, 7.5], PALS, [LJUS, 4, 4], { djup: 3.5, sidan: true })),
    stdHuvud(PALS),
    // ljus ansiktsmask
    flack("huvud", "M36 33 Q50 25 64 33 Q66 52 50 54 Q34 52 36 33", [50, 41], huvud, LJUS, { ringar: 6 }),
    nosparti(NOS, LJUS, { glod: 0.5 }), nos(ansikte, 44, BLACK, 2.4, 1.7, 1.8), drag("M46 48 Q50 51 54 48", ansikte, TUNN),
    ...ogon(over(huvud)), ...kinder(over(huvud), 44),
  ],
};
