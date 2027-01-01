// Vampyren i 3D. Måtten kommer ur vampyrArt (src/halloween/hw-avatarer.js), och håret i nacken ur baksidan.

import { bana, fyll, kudde, pa } from "../bildform.js";
import { mjuk } from "../nat.js";
import { BLACK, del, kinder, ogon, ritat } from "../delar.js";
import { HUVUD, flack, form, huvud, kropp, leende, par, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { harfall, tyg } from "../runtom.js";

const HUD = "#E6DDF5", DRAKT = "#4C4661", MANTEL = "#5B3F8C", FODER = "#B79BE0", ROSETT = "#7E62B8", VIT = "#ffffff";
const OGON = { y: 35, dx: 9, r: 6 };

/** Mantelns djup: tätt vid axlarna och längre ut från benen nertill, så att fötterna går fria när han går och kanten hänger bakom sitsen när han sitter. */
const manteldjup = (x, y) => -(10.5 + 8 * mjuk(58, 74, y) + 8 * mjuk(80, 104, y)) + 0.005 * (x - 50) ** 2;
const mantel = () => {
  const bak = kudde("M32 59.5 Q18.5 86 20.5 106.5 L79.5 106.5 Q81.5 86 68 59.5 L32 59.5", [50, 86], { z: manteldjup, fram: 1, varv: 7 });
  return [del("bal", bak, MANTEL), ritat("bal", pa(fyll(bana("M35.5 64 Q25.5 86 26 103.5 L74 103.5 Q74.5 86 64.5 64 L35.5 64", 6), [50, 86], 7), manteldjup, 1.7), FODER)];
};

/** Hårfästet i bilden, som grader från hjässan i varje håll. Bakom örat går håret ner i nacken. */
const FASTE = bana("M50 31 L56 25 Q65 24 70.4 34", 6).map(([x, y]) => {
  const cos = (HUVUD[0][1] - y) / HUVUD[1][1], sin = Math.sqrt(1 - cos * cos);
  return [(Math.asin(Math.min(1, (x - 50) / HUVUD[1][0] / sin)) * 180) / Math.PI, (Math.acos(cos) * 180) / Math.PI];
});
function harkant(a) {
  const v = Math.abs(a), i = FASTE.findIndex(([g]) => g >= v);
  if (i < 0) return FASTE.at(-1)[1] + (150 - FASTE.at(-1)[1]) * mjuk(FASTE.at(-1)[0], 135, v);
  if (!i) return FASTE[0][1];
  const [[g0, b0], [g1, b1]] = [FASTE[i - 1], FASTE[i]];
  return b0 + ((b1 - b0) * (v - g0)) / (g1 - g0 || 1);
}

export const recept = {
  matt: stdMatt({
    ogon: OGON, vila: { sving: 0.5 }, buk: 107.8, // mantelns kant, strax under magen
    rygg: { yta: (x, y) => Math.min(-kropp(x, y), manteldjup(x, y) - 1), djup: 24.6, sjunk: 7 },
  }),
  delar: (matt) => [
    ...mantel(),
    ...par((d) => form("bal", `M${50 + d * 17} 60 L${50 + d * 31} 39 L${50 + d * 8} 54 L${50 + d * 17} 60`, [50 + d * 18.5, 52], MANTEL, { z: -9, fram: 1.5 })), // krage
    ...stdKropp(matt, DRAKT, null),
    // skjorta och rosett
    flack("bal", "M39.8 62 Q50 59.6 60.2 62 L50 87 L39.8 62", [50, 68], kropp, BLACK, { glod: 2, lyft: 0.4, ringar: 6 }),
    flack("bal", "M41.8 63.6 Q50 61.4 58.2 63.6 L50 81.6 L41.8 63.6", [50, 68], kropp, VIT, { lyft: 0.8, glod: 0.7, ringar: 6 }),
    ...par((d) => tyg("bal", `M${50 + d * 6.6} 62.8 L${50 - d * 0.4} 66.4 L${50 + d * 6.6} 70 L${50 + d * 6.6} 62.8`, [50 + d * 4.4, 66.4], ROSETT, () => kropp(50, 66) + 1.4)),
    stdHuvud(HUD),
    ...harfall(harkant, DRAKT, { nu: 48 }),
    leende(huvud, 46, 5.5),
    ...ogon(huvud, OGON), ...kinder(huvud, 44),
  ],
};
