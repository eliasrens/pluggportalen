// Pandan i 3D. Måtten kommer ur pandaArt (src/art-characters-art.js).

import { fyll, hogst, kulYta, oval, pa } from "../bildform.js";
import { kinder, ogon, ritat } from "../delar.js";
import { huvud, leende, nos, nosmatt, nosparti, over, par, rundaOron, rundaSticker, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const VIT = "#ffffff", MORK = "#4C4661";
const NOS = nosmatt(46, 8.5, 6, 21.5), ansikte = hogst(huvud, kulYta(...NOS)), OGON = { y: 34, dx: 9, r: 5 };

/** Den svarta fläcken runt ögat lutar 14 grader utåt. */
function ogonflack(d) {
  const v = (d * 14 * Math.PI) / 180, x0 = 50 + d * 9, y0 = 34;
  const kant = oval(0, 0, 8.5, 9.5, 24).map(([x, y]) => [x0 + x * Math.cos(v) - y * Math.sin(v), y0 + x * Math.sin(v) + y * Math.cos(v)]);
  return ritat("huvud", pa(fyll(kant, [x0, y0], 4), huvud, 0.45), MORK, { glod: 0.5 });
}

export const recept = {
  matt: stdMatt({ ansikte, ogon: OGON, mun: 47, sticker: rundaSticker() }),
  delar: (matt) => [
    ...stdKropp(matt, VIT, null, { fotter: MORK, ben: MORK, armfarg: MORK }),
    ...rundaOron(MORK, MORK),
    stdHuvud(VIT),
    ...par(ogonflack),
    nosparti(NOS, VIT), nos(ansikte, 43, MORK), leende(ansikte, 47, 5.5),
    ...ogon(over(huvud), OGON), ...kinder(huvud, 45),
  ],
};
