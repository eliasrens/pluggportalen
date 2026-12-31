// Fjäderboan i 3D. Måtten kommer ur art-wearables-hals.js: rosa tofsar runt halsen, störst och lägst fram.

import { del } from "../delar.js";
import { band, krage } from "../halsar.js";
import { agg } from "../nat.js";

const ROSA = "#F890B7", LJUS = "#FFB1B8", ANTAL = 14;

function fjaderboa(matt) {
  const vid = krage(matt, { fram: 66.6, sida: 58.6, utanpa: true });
  return [
    ...band(vid, [1.7, 1.5], ROSA, { kant: 1.6 }),
    ...Array.from({ length: ANTAL }, (_, i) => {
      const a = ((i + 0.5) / ANTAL) * 2 * Math.PI, r = 2.9 + 1.1 * Math.cos(a) ** 2 + 1.5 * Math.max(0, Math.cos(a));
      // Tofsarna fram och bak ligger en bit ut, så att strecket runt dem är helt och inte går in i kroppen.
      return del("bal", agg(vid(a, 2 + 2.6 * Math.abs(Math.cos(a))), [r, r, r], 12, 8), i % 2 ? LJUS : ROSA, { kant: 1.4 });
    }),
  ];
}

export const recept = { plats: "hals", delar: fjaderboa };
