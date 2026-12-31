// Lejonet i 3D. Måtten kommer ur lionArt (src/art-characters-art.js). Bakifrån täcker manen nacken, som i dagens baksida.

import { kulHuvud } from "../fasten.js";
import { agg, hogst, kulYta } from "../nat.js";
import { BLACK, TUNN, del, kinder, ogon } from "../delar.js";
import { SVANS, form, leende, nos, nosparti, stdHuvud, stdKropp, stdMatt, svansUr } from "../standard.js";

const PALS = "#F3B24A", MAN = "#E08A3C", LJUS = "#FBE3B0";
const HUVUD = [[50, 36, 0], [18.5, 18.5, 19]], huvud = kulYta(...HUVUD);
const NOS = [[50, 46, 8.5], [9, 6.2, 15]], ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({
    huvud: kulHuvud(...HUVUD), ansikte, mun: 48, svans: SVANS,
    sticker: [{ namn: "man", fot: [50, 34, -4], spets: [50, 8, -4], r: 30 }],
  }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...svansUr("M64 98 Q82 100 84 86", PALS, 6),
    del("svans", agg([85, 84, -13], [3.8, 3.8, 3.8], 12, 8), MAN, { kant: TUNN }),
    form("huvud", "M50 8 L57 14 L66 11 L69 19 L78 20 L76 28 L83 33 L77 39 L80 47 L71 48 L69 56 L61 53 L55 60 L50 54 L45 60 L39 53 L31 56 L29 48 L20 47 L23 39 L17 33 L24 28 L22 20 L31 19 L34 11 L43 14 L50 8",
      [50, 35], MAN, { z: -3, fram: 5, bak: 19, varv: 4 }),
    stdHuvud(PALS, HUVUD),
    nosparti(NOS, LJUS), nos(ansikte, 43, BLACK), leende(ansikte, 48, 5),
    ...ogon(huvud), ...kinder(huvud, 44, 14),
  ],
};
