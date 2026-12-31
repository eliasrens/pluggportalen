// Grodan i 3D. Måtten kommer ur frogArt (src/art-characters-art.js). Ögonen sitter i två bulor på hjässan.

import { agg, hogst, kulYta } from "../nat.js";
import { BLACK, del, kinder, ogon } from "../delar.js";
import { drag, huvud, par, prick, stdHuvud, stdKropp, stdMatt, stickerPar } from "../standard.js";

const PALS = "#6FC66F", MAGE = "#D8F0C0", OGON = { y: 17, dx: 12, r: 6 };
const BULA = [-1, 1].map((d) => [[50 + d * 12, 18, 6], [8, 8, 9]]);

// Hatten lutar bakåt: framtill sitter den ovanför ögonen och baktill når den ner på huvudet.
export const recept = {
  matt: stdMatt({ ogon: OGON, mun: 47, hatt: { kant: 15, lut: 15 }, sticker: stickerPar("öga", [62, 24, 6], [62, 9, 6], 9.5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    ...BULA.map((b) => del("huvud", agg(...b, 18, 12), PALS)),
    stdHuvud(PALS),
    ...par((d) => prick("huvud", 50 + d * 4, 36, 1.4, huvud, BLACK)),
    drag("M34 42 Q50 54 66 42", huvud),
    ...ogon(hogst(...BULA.map((b) => kulYta(...b))), OGON), ...kinder(huvud, 45, 17),
  ],
};
