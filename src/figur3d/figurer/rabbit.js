// Kaninen i 3D. Måtten kommer ur rabbitArt (src/art-characters-art.js).

import { hogst, kudde, kulYta } from "../bildform.js";
import { agg } from "../nat.js";
import { TUNN, del, kinder, ogon } from "../delar.js";
import { drag, flack, form, gommer, huvud, nos, nosmatt, nosparti, par, stdHuvud, stdKropp, stdMatt, stickerPar, uppstick } from "../standard.js";

const PALS = "#EDE9F0", LJUS = "#FBF7FB", ROSA = "#F5C1CB", VIT = "#ffffff";
const NOS = nosmatt(46, 8.5, 6, 22), ansikte = hogst(huvud, kulYta(...NOS));

/** Långa öron, rosa inuti. */
const ora = (d) => {
  const x = (v) => 50 + d * v, lov = kudde(`M${x(8)} 22 Q${x(16)} -2 ${x(7)} 1 Q${x(3)} 10 ${x(3)} 23 L${x(8)} 22`, [x(7.5), 12], { fram: 3.6 });
  return [
    del("huvud", lov, PALS),
    flack("huvud", `M${x(7)} 19 Q${x(11)} 4 ${x(7)} 6 Q${x(5)} 12 ${x(5)} 20 L${x(7)} 19`, [x(6.9), 13], lov.yta, ROSA, { lyft: 0.5 }),
  ];
};
export const recept = {
  // svansen vajar runt sitt eget fäste: från mitten av ryggen hade den gått in i kroppen i varje steg
  matt: stdMatt({ ansikte, mun: 47, leder: { svans: { vid: [63, 95.5, -11.5] } }, svans: { fast: [63, 95.5, -11.5], r: 6 }, sticker: stickerPar("öra", [55.5, 21], [57, 0], 5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    del("svans", agg([65.5, 95.5, -11.5], [4.7, 4.7, 4.7], 14, 10), VIT), // ludden svans
    ...uppstick(par(ora), { ut: -0.8, hattar: { ...gommer("keps", "tomtemossa", "strahatt", "vintermossa", "vikinghjalm", "kockmossa"), krona: { upp: 5 }, "hw-kattoron": { ut: -1, bak: 4 }, djuroron: { bak: 4 }, "myst-stjarnkrona": { upp: 5 } } }),
    stdHuvud(PALS),
    nosparti(NOS, PALS, { glod: 0 }), nos(ansikte, 43, "#E88A9C"),
    form("huvud", "M47.6 47.5 L52.4 47.5 L52.4 52.4 L47.6 52.4 L47.6 47.5", [50, 50], VIT, { z: 17.5, fram: 1.6, kant: TUNN, ut: 2.2, glod: 0.8 }), // framtänder
    drag("M46 46 Q48 49 50 46 Q52 49 54 46", ansikte, TUNN),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
