// Renen i 3D. Måtten kommer ur renArt (src/jul/jul-avatarer.js).

import { bana, hogst, kulYta, ror } from "../nat.js";
import { del, kinder, ogon } from "../delar.js";
import { flack, huvud, leende, nos, nosmatt, nosparti, ovaltOra, par, stdHuvud, stdKropp, stdMatt, stickerPar } from "../standard.js";
import { KROPPEN, band, bjallra, farglinje } from "../runtom.js";

const PALS = "#A98263", MAGE = "#EADBC6", MULE = "#F1E4D2", KLOV = "#8A6242", HORN = "#D9C2A0", ROD = "#D94F4F", GULD = "#F7C948", GULD_MORK = "#D9A72E";
const NOS = nosmatt(47, 8.6, 6.3, 24), ansikte = hogst(huvud, kulYta(...NOS));

/** Hornet: en stam och två grenar, med kontur som i bilden. Spetsarna sticker ut vid sidan av en hatt. */
const horn = (d) => {
  const x = (v) => 50 + d * v;
  return [[`M${x(8)} 18 Q${x(14)} 6 ${x(12)} 1`, 6], [`M${x(11)} 10 Q${x(18)} 8 ${x(21)} 3`, 4], [`M${x(12)} 5 Q${x(7)} 2 ${x(5)} 3`, 3]]
    .map(([p, nv]) => del("huvud", ror(bana(p, 6).map(([a, b]) => [a, b, 0]), 1.5, { nu: 6, nv }), HORN, { kant: 2.25 }));
};

export const recept = {
  matt: stdMatt({ ansikte, mun: 49.5, sticker: stickerPar("horn", [60, 14], [71, 3], 4) }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE, { fotter: KLOV, ben: KLOV }),
    // halsband med bjällra
    band("bal", KROPPEN, 63, 4.4, ROD, { sida: 2.4, lyft: 0.9 }), bjallra(66.5, 4.2, GULD),
    farglinje("bal", bana("M47.8 67.4 Q50 69 52.2 67.4", 5), () => KROPPEN.djup(66.5) + 2.2, 1.4, GULD_MORK),
    ...par(horn),
    ...par((d) => ovaltOra([50 + d * 22, 29], [7, 4], PALS, null, { sidan: true, hang: -18 })),
    stdHuvud(PALS),
    flack("huvud", "M44 17 Q50 22 56 17 Q53 24 50 24 Q47 24 44 17", [50, 21.4], huvud, MAGE, { steg: 5 }), // tofs i pannan
    nosparti(NOS, MULE), nos(ansikte, 43.5, "#5A4A44", 3.6, 2.6), leende(ansikte, 49.5, 4),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
