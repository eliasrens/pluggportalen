// Rådjuret i 3D. Måtten kommer ur deerArt (src/art-characters-art.js).

import { bana, hogst, kulYta, ror } from "../nat.js";
import { BLACK, kinder, ogon, ritat } from "../delar.js";
import { huvud, leende, nos, nosmatt, nosparti, ovaltOra, par, prick, stdHuvud, stdKropp, stdMatt, stickerPar } from "../standard.js";

const PALS = "#C89B6A", MAGE = "#F0DFC2", LJUS = "#F3E3CE", HORN = "#8A6242", VIT = "#ffffff";
const NOS = nosmatt(47, 8, 5.8, 24), ansikte = hogst(huvud, kulYta(...NOS));

/** Hornkronan: en stam och två grenar. Bruna streck utan kontur, som i bilden. */
const horn = (d) => {
  const x = (v) => 50 + d * v;
  return [`M${x(9)} 18 Q${x(12)} 6 ${x(8)} 4`, `M${x(9.4)} 12 Q${x(14)} 9 ${x(16)} 11`, `M${x(9.6)} 8 Q${x(12)} 3 ${x(15)} 4`]
    .map((p, i) => ritat("huvud", ror(bana(p, 6).map(([a, b]) => [a, b, 0]), 1.3, { nu: 8, nv: i ? 5 : 8 }), HORN));
};

// Hatten är lite större än på andra, så att hornen ryms under den som i bilden.
export const recept = {
  matt: stdMatt({ ansikte, mun: 50, hatt: { kant: 20, bredd: 20.9, djup: 20.9 }, sticker: stickerPar("horn", [59, 17], [60, 3], 6.5) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    ...par(horn),
    ...par((d) => ovaltOra([50 + d * 21, 28], [6.5, 4], PALS, null, { streck: false })),
    stdHuvud(PALS),
    ...par((d) => prick("huvud", 50 + d * 15, 30, 1.6, huvud, VIT)),
    nosparti(NOS, LJUS), nos(ansikte, 44, BLACK, 3, 2.3), leende(ansikte, 50, 4),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
