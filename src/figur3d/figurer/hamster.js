// Hamstern i 3D. Måtten kommer ur hamsterArt (src/art-characters-art.js).

import { hogst, kulYta } from "../bildform.js";
import { agg } from "../nat.js";
import { TUNN, del, kinder, ogon } from "../delar.js";
import { drag, gommer, huvud, nos, nosmatt, nosparti, par, rundaOron, rundaSticker, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const PALS = "#E9B872", LJUS = "#FBEED2", ROSA = "#F5C1CB";
const NOS = nosmatt(44.5, 7, 5, 21.5), ansikte = hogst(huvud, kulYta(...NOS));
const PASE = [-1, 1].map((d) => [[50 + d * 16.5, 45, 7], [6.8, 6.8, 7]]); // proppfulla kindpåsar

export const recept = {
  matt: stdMatt({ ansikte: hogst(ansikte, ...PASE.map((p) => kulYta(...p))), mun: 45, sticker: rundaSticker(6) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...rundaOron(PALS, ROSA, 6, { hattar: gommer("strahatt", "keps", "krona", "myst-stjarnkrona") }),
    stdHuvud(PALS),
    ...PASE.map((p) => del("huvud", agg(...p, 16, 10), LJUS, { kant: 1.7, glod: 0.5 })),
    nosparti(NOS, PALS, { glod: 0 }), nos(ansikte, 42, "#E88A9C"), drag("M47.5 45 Q50 47 52.5 45", ansikte, TUNN),
    ...ogon(huvud), ...kinder(hogst(huvud, ...PASE.map((p) => kulYta(...p))), 43, 18.5),
  ],
};
