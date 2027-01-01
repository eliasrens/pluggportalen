// Vargen i 3D. Måtten kommer ur wolfArt (src/art-characters-art.js).

import { bana, hogst, kulYta, mellan, pa } from "../bildform.js";
import { BLACK, kinder, ogon, ritat } from "../delar.js";
import { SPETSORON, SVANS, huvud, leende, nos, nosmatt, nosparti, spetsoron, stdHuvud, stdKropp, stdMatt, svansUr } from "../standard.js";

const PALS = "#8E93A3", LJUS = "#DDE0E8", INNE = "#C9CCD6", NOSPARTI = "#EEF0F4";
const NOS = nosmatt(46, 9, 6.7, 26), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 48, svans: SVANS, sticker: SPETSORON }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...svansUr("M64 98 Q82 100 84 88", PALS),
    ...spetsoron(PALS, INNE),
    stdHuvud(PALS),
    ritat("huvud", pa(mellan(bana("M31.5 44 Q40 54 50 52 Q60 54 68.5 44", 10), bana("M31.5 44 Q38 57 50 57 Q62 57 68.5 44", 10), 40, 4), huvud, 0.5), LJUS, { glod: 0.7 }),
    nosparti(NOS, NOSPARTI), nos(ansikte, 43, BLACK), leende(ansikte, 48, 5),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
