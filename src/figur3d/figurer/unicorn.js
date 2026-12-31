// Enhörningen i 3D. Måtten kommer ur unicornArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { ror } from "../nat.js";
import { BLACK, TUNN, kinder, ogon, ritat } from "../delar.js";
import { SPETSORON, SVANS, form, gommer, huvud, leende, nosmatt, nosparti, orubbat, par, prick, spetsoron, stdHuvud, stdKropp, stdMatt, svansBana } from "../standard.js";

const VIT = "#ffffff", LJUS = "#FDEBF2", ROSA = "#F5C1CB", GULD = "#F7C948", MAN = ["#F890B7", "#B79BE0", "#7FC7E8"];
const NOS = nosmatt(46, 9, 6.2, 23), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({
    ansikte, mun: 49, svans: { ...SVANS, r: 6 },
    sticker: [...SPETSORON, { namn: "horn", fot: [50, 16, 2], spets: [50, -1, 2], r: 3.5 }],
  }),
  delar: (matt) => [
    ...stdKropp(matt, VIT, LJUS, { fotter: ROSA }),
    // regnbågssvansen har ingen kontur i bilden heller
    ritat("svans", ror(svansBana("M64 94 Q82 96 84 82"), 4.5, { nu: 10, nv: 14 }), MAN[0], { glod: 0.6 }),
    ritat("svans", ror(svansBana("M66 90 Q78 90 80 80"), 2.6, { nu: 8, nv: 14, platt: [1, 1.9] }), MAN[2], { glod: 0.6 }),
    ...spetsoron(VIT, ROSA),
    ...orubbat([form("huvud", "M50 -1 L46.5 16 L53.5 16 L50 -1", [50, 12], GULD, { z: 2, fram: 3 })], { hattar: gommer("partyhatt", "kockmossa", "hw-pumpahuvud") }),
    stdHuvud(VIT),
    // man i tre färger längs ena sidan
    form("huvud", "M30 18 Q24 26 28 36 Q34 30 36 22 L30 18", [30.5, 27], MAN[0], { fram: 9, kant: TUNN }),
    form("huvud", "M28 34 Q24 42 30 50 Q35 43 34 35 L28 34", [30, 42], MAN[1], { fram: 9, kant: TUNN }),
    form("huvud", "M32 48 Q30 56 37 60 Q40 53 37 47 L32 48", [35, 53], MAN[2], { fram: 9, kant: TUNN }),
    nosparti(NOS, LJUS), ...par((d) => prick("huvud", 50 + d * 3, 45, 1.3, ansikte, BLACK)), leende(ansikte, 49, 5),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
