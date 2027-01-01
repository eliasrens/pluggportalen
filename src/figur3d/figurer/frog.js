// Grodan i 3D. Måtten kommer ur frogArt (src/art-characters-art.js). Ögonen sitter i två bulor på hjässan.

import { hogst, kulYta } from "../bildform.js";
import { agg } from "../nat.js";
import { BLACK, LINJE, del, kinder, ogon, ritat } from "../delar.js";
import { drag, huvud, par, prick, stdHuvud, stdKropp, stdMatt, stickerPar } from "../standard.js";

const PALS = "#6FC66F", MAGE = "#D8F0C0", OGON = { y: 17, dx: 12, r: 6 };
const BULA = [-1, 1].map((d) => [[50 + d * 12, 18, 6], [8, 8, 9]]);

// Bulornas kontur kommer från en mindre form inuti, lite längre ut åt sidan. Annars når den in på hjässan som taggar.
// Hatten lutar bakåt: framtill sitter den ovanför ögonen och baktill når den ner på huvudet.
export const recept = {
  matt: stdMatt({ ogon: OGON, mun: 47, hatt: { kant: 15, lut: 15 }, sticker: stickerPar("öga", [62, 24, 6], [62, 9, 6], 9.5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    ...BULA.map((b) => ritat("huvud", agg(...b, 18, 12), PALS)),
    ...par((d) => del("huvud", agg([50 + d * 13.2, 18, 6], [6, 7.2, 8.2], 18, 12), PALS, { kant: LINJE + 0.8 })),
    stdHuvud(PALS),
    ...par((d) => prick("huvud", 50 + d * 4, 36, 1.4, huvud, BLACK)),
    drag("M34 42 Q50 54 66 42", huvud),
    ...ogon(hogst(...BULA.map((b) => kulYta(...b))), OGON), ...kinder(huvud, 45, 17),
  ],
};
