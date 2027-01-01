// Geten i 3D. Måtten kommer ur goatArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { BLACK, TUNN, kinder, ogon } from "../delar.js";
import { form, gommer, huvud, leende, nos, nosmatt, nosparti, ovaltOra, par, stdHuvud, stdKropp, stdMatt, stickerPar, uppstick } from "../standard.js";

const PALS = "#EDE9F0", LJUS = "#FBF7FB", HORN = "#C9B79A", MULE = "#F3E3CE";
const NOS = nosmatt(47, 7.5, 5.3, 24), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 50, sticker: stickerPar("horn", [57.5, 18], [59, 4], 3.5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...uppstick(par((d) => form("huvud", `M${50 + d * 9} 18 Q${50 + d * 15} 8 ${50 + d * 9} 4 Q${50 + d * 6} 10 ${50 + d * 6} 18 L${50 + d * 9} 18`, [50 + d * 8.8, 11.5], HORN, { fram: 2.8, kant: TUNN })), { hattar: { ...gommer("keps", "tomtemossa", "vintermossa", "strahatt", "kockmossa", "vikinghjalm", "jul-tomteluva", "hw-pumpahuvud"), "myst-blomkrans": { upp: -4 } } }),
    ...par((d) => ovaltOra([50 + d * 23, 37], [7, 4], PALS, null, { sidan: true })), // hängöron
    stdHuvud(PALS),
    form("huvud", "M46 52 Q50 65 54 52 L46 52", [50, 55], PALS, { z: 14.5, fram: 2.5, kant: TUNN }), // getskägg
    nosparti(NOS, MULE), nos(ansikte, 45, BLACK, 2.6, 2), leende(ansikte, 50, 4),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
