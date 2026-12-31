// Fjäderboan i 3D. Måtten kommer ur art-wearables-hals.js: rosa tofsar runt halsen, störst och lägst fram.

import { TUNN, del } from "../delar.js";
import { band, krage } from "../halsar.js";
import { agg } from "../nat.js";

const ROSA = "#F890B7", LJUS = "#FFB1B8", ANTAL = 14;

function fjaderboa(matt) {
  const vid = krage(matt, { fram: 66.6, sida: 58.6 });
  return [
    ...band(vid, [1.7, 1.5], ROSA, { kant: 1.6 }),
    ...Array.from({ length: ANTAL }, (_, i) => {
      const a = ((i + 0.5) / ANTAL) * 2 * Math.PI, r = 4 + 1.5 * Math.max(0, Math.cos(a));
      return del("bal", agg(vid(a, 2), [r, r, r], 12, 8), i % 2 ? LJUS : ROSA, { kant: TUNN * 0.8 });
    }),
  ];
}

export const recept = { plats: "hals", delar: fjaderboa };
