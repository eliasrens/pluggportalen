// Koalan i 3D. Måtten kommer ur koalaArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { kinder, ogon } from "../delar.js";
import { huvud, leende, nos, nosmatt, nosparti, rundaOron, rundaSticker, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const PALS = "#A6ADBD", LJUS = "#DDE2EC", ROSA = "#E5A9B8", NOSFARG = "#4C4661";
const NOS = nosmatt(47, 8.5, 6.5, 21.5), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 50, sticker: rundaSticker(10.5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...rundaOron(PALS, ROSA, 10.5),
    stdHuvud(PALS),
    nosparti(NOS, PALS, { glod: 0 }), nos(huvud, 43, NOSFARG, 4.6, 6, 4.4), leende(ansikte, 50, 4.5),
    ...ogon(huvud), ...kinder(huvud, 45),
  ],
};
