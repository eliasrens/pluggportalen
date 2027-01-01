// Tvättbjörnen i 3D. Måtten kommer ur raccoonArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { agg } from "../nat.js";
import { BLACK, TUNN, del, kinder, ogon } from "../delar.js";
import { SPETSORON, SVANS, flack, huvud, leende, nos, nosmatt, nosparti, over, spetsoron, stdHuvud, stdKropp, stdMatt, svansUr } from "../standard.js";

const PALS = "#9AA0AD", LJUS = "#E4E6EC", MASK = "#3B3350", INNE = "#C9CCD6", VIT = "#ffffff";
const NOS = nosmatt(48, 7, 4.8, 24), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 50, svans: SVANS, sticker: SPETSORON }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...svansUr("M64 98 Q84 100 84 82", PALS),
    del("svans", agg([84, 82, -13], [4.2, 4.2, 4.2], 12, 8), MASK, { kant: TUNN }), // svansens mörka tipp
    ...spetsoron(PALS, INNE),
    stdHuvud(PALS),
    flack("huvud", "M30 34 Q40 27 50 32 Q60 27 70 34 Q66 45 59 45 Q54 43 50 40 Q46 43 41 45 Q34 45 30 34", [50, 36], huvud, MASK, { ringar: 8 }),
    nosparti(NOS, VIT), nos(ansikte, 46, BLACK), leende(ansikte, 50, 4),
    ...ogon(over(huvud)), ...kinder(over(huvud), 44, 15.5),
  ],
};
