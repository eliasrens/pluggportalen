// Björnen i 3D. Måtten kommer ur bearArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { BLACK, kinder, ogon } from "../delar.js";
import { huvud, leende, nos, nosmatt, nosparti, rundaOron, rundaSticker, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const PALS = "#B0805A", MAGE = "#E9D3AE", LJUS = "#F1DFC0";
const NOS = nosmatt(45, 9.5, 6.7, 24), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 48, sticker: rundaSticker() }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    ...rundaOron(PALS, LJUS),
    stdHuvud(PALS),
    nosparti(NOS, LJUS), nos(ansikte, 42.5, BLACK), leende(ansikte, 48, 5),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
