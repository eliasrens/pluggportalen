// Grisen i 3D. Måtten kommer ur pigArt (src/art-characters-art.js).

import { fyll, hogst, kulYta, oval, pa } from "../bildform.js";
import { ror } from "../nat.js";
import { BLACK, black, kinder, ogon } from "../delar.js";
import { form, gommer, huvud, leende, nosmatt, nosparti, par, prick, stdHuvud, stdKropp, stdMatt, stickerPar, svansBana, uppstick } from "../standard.js";

const PALS = "#F5A9C0", MAGE = "#FBD3E0", TRYNE = "#EF9BB4";
const NOS = nosmatt(46, 9, 6.5, 23.5), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 52, svans: { fast: [50, 95, -13], r: 1.5 }, sticker: stickerPar("öra", [61, 20], [71, 8.4], 5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    black("svans", ror(svansBana("M64 96 Q74 96 74 88 Q74 82 68 84"), 1.5, { nu: 6, nv: 18 })), // virvelsvansen är ett streck i bilden
    ...uppstick(par((d) => form("huvud", `M${50 + d * 16} 22 L${50 + d * 21} 8.4 L${50 + d * 5} 18 L${50 + d * 16} 22`, [50 + d * 14.5, 16.5], PALS, { fram: 4 })), { ut: 1, hattar: { ...gommer("keps", "krona", "myst-stjarnkrona", "strahatt"), "jul-luciakrona": { ut: 3 }, "hw-pumpahuvud": { ut: 2 }, cowboyhatt: { ut: 2, upp: 5, over: 17 } } }),
    stdHuvud(PALS),
    black("huvud", pa(fyll(oval(50, 46, 10.1, 7.6, 24), [50, 46], 3), huvud, 0.5)), // trynets kontur mot huvudet
    nosparti(NOS, TRYNE), ...par((d) => prick("huvud", 50 + d * 3.5, 46, 1.6, ansikte, BLACK, 2.3)),
    leende(ansikte, 52, 4),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
