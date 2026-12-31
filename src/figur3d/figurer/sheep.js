// Fåret i 3D. Måtten kommer ur sheepArt (src/art-characters-art.js). Ullen är ett eget lager: puffar runt kroppen och
// en mössa av ull över hjässan och nacken, som i dagens bild och baksida.

import { agg } from "../nat.js";
import { TUNN, del, kinder, ogon } from "../delar.js";
import { form, huvud, leende, nos, over, ovaltOra, par, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const ULL = "#F4F1F6", MORK = "#5E5766";
const LUGG = "M29 30 Q31 17 41 23 Q45 14 50 22 Q55 14 59 23 Q69 17 71 30 Q60 33 50 32 Q40 33 29 30";

/** Puffarna: [avstånd från mitten, y, z, radie]. De sitter bakom armarna, så att en arm som svänger går fri. */
const PUFFAR = [[16, 70, -5, 6.5], [18, 88, -4, 6.5], [10, 100, 0, 6.5], [12, 79, -9, 6], [11, 95, -9, 6]];

export const recept = {
  matt: stdMatt({ mun: 48, buk: 107, rygg: { djup: 16.5 } }),
  delar: (matt) => [
    ...stdKropp(matt, ULL, null, { fotter: MORK, ben: MORK, armar: MORK }),
    ...par((d) => PUFFAR.map(([x, y, z, r]) => del("bal", agg([50 + d * x, y, z], [r, r, r], 14, 8), ULL))),
    ...par((d) => ovaltOra([50 + d * 23, 35], [6.5, 4], MORK, null, { djup: 3, sidan: true })),
    stdHuvud(MORK),
    del("huvud", agg([50, 36, -3], [20.7, 20.7, 18], 24, 14), ULL, { kant: 0 }), // ullen över hjässan och nacken
    form("huvud", LUGG, [50, 26], ULL, { z: huvud, fram: 2.6, bak: 3, steg: 5, kant: TUNN }),
    nos(over(huvud), 45, MORK, 2.6, 2), leende(huvud, 48, 4),
    ...ogon(huvud), ...kinder(huvud, 45),
  ],
};
