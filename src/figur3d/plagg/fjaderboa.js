// Fjäderboan i 3D. Måtten kommer ur art-wearables-hals.js: rosa tofsar runt halsen, störst och lägst fram.

import { black, del } from "../delar.js";
import { band, krage } from "../halsar.js";
import { agg } from "../nat.js";

const ROSA = "#F890B7", LJUS = "#FFB1B8", ANTAL = 14;

function fjaderboa(matt) {
  const vid = krage(matt, { fram: 66.6, sida: 58.6 });
  return [
    ...band(vid, [1.7, 1.5], ROSA, { kant: 1.6 }),
    ...Array.from({ length: ANTAL }).flatMap((_, i) => {
      const a = ((i + 0.5) / ANTAL) * 2 * Math.PI, r = 2.9 + 1.1 * Math.cos(a) ** 2 + 1.5 * Math.max(0, Math.cos(a));
      const p = vid(a, 2 + 2.6 * Math.abs(Math.cos(a))), bakom = [p[0] - 2 * Math.sin(a), p[1], p[2] - 2 * Math.cos(a)];
      // Strecket är en större svart boll lite längre in: då syns det också mellan tofsarna, som i bilden.
      return [black("bal", agg(bakom, [r + 1.1, r + 1.1, r + 1.1], 12, 8)), del("bal", agg(p, [r, r, r], 12, 8), i % 2 ? LJUS : ROSA, { kant: 0 })];
    }),
  ];
}

export const recept = { plats: "hals", delar: fjaderboa };
