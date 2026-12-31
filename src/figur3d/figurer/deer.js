// Rådjuret i 3D. Måtten kommer ur deerArt (src/art-characters-art.js).

import { bana, hogst, kulYta, ror } from "../nat.js";
import { BLACK, del, kinder, ogon, ritat } from "../delar.js";
import { doljs, huvud, leende, nos, nosmatt, nosparti, ovaltOra, par, prick, stdHuvud, stdKropp, stdMatt, stickerPar } from "../standard.js";

const PALS = "#C89B6A", MAGE = "#F0DFC2", LJUS = "#F3E3CE", HORN = "#8A6242", VIT = "#ffffff";
const NOS = nosmatt(47, 8, 5.8, 24), ansikte = hogst(huvud, kulYta(...NOS));

/** Hornkronan: en stam och två grenar. Bruna streck utan kontur, som i bilden. Grenarna är en aning kortare, så att de ryms under kepsen som där. */
const horn = (d) => {
  const x = (v) => 50 + d * v;
  return [`M${x(9)} 18 Q${x(12)} 6 ${x(8)} 4`, `M${x(9.4)} 12 Q${x(13.6)} 9 ${x(15.4)} 11`, `M${x(9.6)} 8 Q${x(11.4)} 3.4 ${x(13.2)} 4.6`]
    .map((p, i) => ritat("huvud", ror(bana(p, 6).map(([a, b]) => [a, b, 0]), 1.3, { nu: 8, nv: i ? 5 : 8 }), HORN));
};

/** Grenarnas spetsar när en tät mössa döljer resten. De har streck, annars ser de ut som lösa prickar från sidan. */
const spetsar = () => par((d) => [[[9, 12.4], [14, 11], [18, 10.6]], [[8, 7], [12, 4.4], [16.4, 3.4]]].map((p) => del("huvud", ror(p.map(([x, y]) => [50 + d * x, y, 0]), 1.4, { nu: 8, nv: 6 }), HORN, { kant: 1 })));

export const recept = {
  spetsar,
  matt: stdMatt({ ansikte, mun: 50, sticker: stickerPar("horn", [59, 17], [60, 3], 6.5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    ...doljs(par(horn)),
    ...par((d) => ovaltOra([50 + d * 21, 28], [6.5, 4], PALS, null, { sidan: true })),
    stdHuvud(PALS),
    ...par((d) => prick("huvud", 50 + d * 15, 30, 1.6, huvud, VIT)),
    nosparti(NOS, LJUS), nos(ansikte, 44, BLACK, 3, 2.3), leende(ansikte, 50, 4),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
