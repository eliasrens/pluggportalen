// Musen i 3D. Måtten kommer ur mouseArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { ror } from "../nat.js";
import { black, kinder, ogon } from "../delar.js";
import { huvud, morrhar, nos, nosmatt, nosparti, orubbat, ovaltOra, par, stdHuvud, stdKropp, stdMatt, stickerPar, svansBana } from "../standard.js";

const PALS = "#B9BAC6", LJUS = "#EDE9F0", ROSA = "#F5C1CB";
const NOS = nosmatt(45, 8, 6, 23), ansikte = hogst(huvud, kulYta(...NOS));

export const recept = {
  matt: stdMatt({ ansikte, mun: 47, vila: { upp: 106 }, svans: { fast: [50, 95, -13], r: 1.5 }, sticker: stickerPar("öra", [69, 18], [69, 7], 11) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    black("svans", ror(svansBana("M64 98 Q86 96 84 78"), 1.5, { nu: 6, nv: 16 })), // lång svans, ett streck i bilden
    ...orubbat(par((d) => ovaltOra([50 + d * 19, 18], [11, 11], PALS, [ROSA, 6, 6]))),
    stdHuvud(PALS),
    nosparti(NOS, PALS, { glod: 0 }), nos(ansikte, 44, "#E88A9C"),
    ...par((d) => [morrhar(d, 44, 43), morrhar(d, 47, 48)]),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
