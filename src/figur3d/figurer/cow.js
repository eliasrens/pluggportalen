// Kon i 3D. Måtten kommer ur cowArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { agg } from "../nat.js";
import { BLACK, TUNN, del, kinder, ogon } from "../delar.js";
import { SVANS, flack, form, gommer, huvud, leende, nosmatt, nosparti, over, ovaltOra, par, prick, stdHuvud, stdKropp, stdMatt, stickerPar, svansUr, uppstick } from "../standard.js";

const PALS = "#F2F1F4", VIT = "#ffffff", FLACK = "#6E6A7A", MULE = "#F5C1CB", HORN = "#FFF3DC";
const NOS = nosmatt(47, 11, 7.2, 24.5), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 50, svans: SVANS, sticker: stickerPar("horn", [57.5, 18], [60, 8], 3) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, VIT),
    ...svansUr("M64 98 Q82 100 84 88", PALS, 6),
    del("svans", agg([85, 86, -13], [3.3, 3.3, 3.3], 12, 8), FLACK, { kant: TUNN }),
    ...par((d) => ovaltOra([50 + d * 21, 30], [7, 4.5], PALS, null, { sidan: true })),
    ...uppstick(par((d) => form("huvud", `M${50 + d * 9} 18 Q${50 + d * 14} 10 ${50 + d * 9} 8 Q${50 + d * 7} 13 ${50 + d * 6} 19 L${50 + d * 9} 18`, [50 + d * 8.7, 13.5], HORN, { fram: 2.4, kant: TUNN })), { hattar: gommer("keps", "tomtemossa", "vintermossa", "strahatt", "kockmossa", "vikinghjalm", "krona", "myst-stjarnkrona", "cowboyhatt", "myst-blomkrans", "jul-tomteluva", "jul-luciakrona", "hw-pumpahuvud") }),
    stdHuvud(PALS),
    flack("huvud", "M31 30 Q40 24 43 33 Q40 42 31 38 Q31 34 31 30", [36, 33.5], huvud, FLACK, { ringar: 5 }),
    nosparti(NOS, MULE), ...par((d) => prick("huvud", 50 + d * 4, 46, 1.6, ansikte, BLACK)), leende(ansikte, 50, 4),
    ...ogon(over(huvud)), ...kinder(huvud, 44),
  ],
};
