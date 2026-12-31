// Biet i 3D. Måtten kommer ur beeArt (src/art-characters-art.js). Vingarna sitter tätt mot ryggen, innanför manteln: då
// syns de framifrån med mantel, och manteln täcker dem bakifrån, som i dagens bilder.

import { agg, antal, radieVid, ror, rutnat } from "../nat.js";
import { BLACK, STDKROPP, TUNN, del, kinder, ogon, ritat } from "../delar.js";
import { DJUP, huvud, kropp, leende, par, stdHuvud, stdKropp, stdMatt, stickerPar } from "../standard.js";

const PALS = "#F7C948", RAND = "#3B3350", VINGE = "#DDEBF7", VINGE_Z = -15;

/** En rand runt hela kroppen, 5 bred. */
const rand = (y) => ritat("bal", rutnat(antal(30, 14), antal(3, 2), (u, v) => {
  const a = -u * 2 * Math.PI, h = y - 2.5 + 5 * v, r = radieVid(STDKROPP, h) + 0.5;
  return [50 + r * Math.cos(a), h, r * DJUP * Math.sin(a)];
}), RAND, { glod: 2 });

/** Vingen är en platt oval som lutar bakåt utåt, med ett litet fäste i ryggen. */
function vinge(d) {
  const oval = agg([50 + d * 19, 58, VINGE_Z], [8.9, 12.9, 1.8], 18, 10);
  return [
    del("bal", { tri: oval.tri, pos: oval.pos.map(([x, y, z]) => [x, y, z - 0.12 * (Math.abs(x - 50) - 19)]) }, VINGE, { kant: TUNN, glod: 0.6 }),
    del("bal", ror([[50 + d * 6, 67, -10], [50 + d * 13, 64, VINGE_Z + 1]], 1.6, { nu: 6, nv: 3 }), VINGE, { kant: 1.4, glod: 0.6 }),
  ];
}
const antenn = (d) => [
  ritat("huvud", ror([[50 + d * 7, 17, 0], [50 + d * 8.8, 11, 0], [50 + d * 11, 7, 0], [50 + d * 13, 6, 0]], TUNN / 2, { nu: 8, nv: 8 }), BLACK, { glod: 2 }),
  ritat("huvud", agg([50 + d * 13, 5.5, 0], [2, 2, 2], 10, 6), RAND, { glod: 2 }),
];

export const recept = {
  matt: stdMatt({
    mun: 47, sticker: stickerPar("antenn", [57, 16], [63, 5.5], 2),
    rygg: { yta: (x, y) => -Math.max(kropp(x, y), 2 - VINGE_Z), djup: 16.5, vingar: { x: 69, y: 58, z: VINGE_Z } },
  }),
  delar: (matt) => [
    ...par(vinge),
    ...stdKropp(matt, PALS, null, { fotter: RAND, ben: RAND }),
    ...[74, 86, 97.5].map(rand),
    ...par(antenn),
    stdHuvud(PALS), leende(huvud, 47, 5),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
