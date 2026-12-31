// Grisen i 3D. Måtten kommer ur pigArt (src/art-characters-art.js).

import { hogst, kulYta, ror } from "../nat.js";
import { BLACK, black, kinder, ogon } from "../delar.js";
import { form, huvud, leende, nosparti, par, prick, stdHuvud, stdKropp, stdMatt, stickerPar, svansBana } from "../standard.js";

const PALS = "#F5A9C0", MAGE = "#FBD3E0", TRYNE = "#EF9BB4";
const NOS = [[50, 46, 13], [9, 6.5, 10.5]], ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 52, svans: { fast: [50, 95, -13], r: 1.5 }, sticker: stickerPar("öra", [61, 20], [70, 9], 5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    black("svans", ror(svansBana("M64 96 Q74 96 74 88 Q74 82 68 84"), 1.5, { nu: 6, nv: 18 })), // virvelsvansen är ett streck i bilden
    ...par((d) => form("huvud", `M${50 + d * 16} 22 L${50 + d * 20} 9 L${50 + d * 5} 18 L${50 + d * 16} 22`, [50 + d * 14.5, 16.5], PALS, { fram: 4 })),
    stdHuvud(PALS),
    nosparti(NOS, TRYNE, { kant: 2.2 }), ...par((d) => prick("huvud", 50 + d * 3.5, 46, 1.6, ansikte, BLACK, 2.3)),
    leende(ansikte, 52, 4),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
