// Mumien i 3D. Måtten kommer ur mumieArt (src/halloween/hw-avatarer.js). Lindorna går runt hela kroppen och huvudet.

import { TUNN, kinder, ogon } from "../delar.js";
import { form, huvud, leende, over, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { HUVUDET, KROPPEN, band, remsa, ring } from "../runtom.js";

const LINDA = "#F3E6C8", SKUGGA = "#DCCBA6", NATT = "#4C4661", BRED = 2.4;

export const recept = {
  matt: stdMatt({ mun: 45 }),
  delar: (matt) => [
    ...stdKropp(matt, LINDA, null),
    // lindorna: höjden mitt fram, och hur mycket högre eller lägre de är ute vid sidorna
    ...[[67.6, -3.4, 1], [79.6, -3.4, 1], [91.6, -3.4, 1], [101.6, -1.4, 0.5]].map(([y, sida, lut]) => band("bal", KROPPEN, y, BRED, SKUGGA, { sida, lut })),
    ring("armV", [28.6, 75.3, 1], [-2.5, 7, 0], [4.1, 4.1], BRED, SKUGGA), ring("armH", [76.3, 71.6, 1], [5, 6, 0], [4.1, 4.1], BRED, SKUGGA),
    form("huvud", "M66 26 Q82 22 86 30 Q80 30 76 34 L66 31 L66 26", [73, 28.6], LINDA, { fram: 1.6, kant: TUNN }), // lös snibb
    stdHuvud(LINDA),
    ...[[22, -3], [50.4, 2.6], [54.2, 1.2]].map(([y, sida]) => band("huvud", HUVUDET, y, BRED, SKUGGA, { sida })),
    // springan där ögonen tittar ut
    remsa("huvud", HUVUDET, (s) => 27.6 + 2 * s * s, (s) => 37.1 + 1.6 * s * s, NATT, { fran: -86, till: 86, lyft: 0.8, nu: 20, nv: 3 }),
    ...ogon(over(huvud, 0.7)), leende(huvud, 45, 5), ...kinder(huvud, 43, 16),
  ],
};
