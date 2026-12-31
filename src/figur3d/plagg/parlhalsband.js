// Pärlhalsbandet i 3D. Måtten kommer ur art-wearables-hals.js. Det läggs längs figurens egen kropp.

import { del } from "../delar.js";
import { krets } from "../halsar.js";
import { agg, antal, ror } from "../nat.js";

function parlhalsband(matt) {
  const vid = krets(matt), { hals } = matt;
  const N = antal(36, 20), ring = Array.from({ length: N + 1 }, (_, i) => vid((i / N) * 2 * Math.PI, 1.4));
  // Där axeln sitter är bandet utan pärlor. En lyft arm hade annars gått genom dem.
  const vinklar = hals.axel ? [21, 38, (38 + hals.axel[0]) / 2 + 2, hals.axel[0], hals.axel[1], (hals.axel[1] + 180) / 2] : [21, 37, 54, 74, 97, 121, 148];
  const parlor = [-1, 1].flatMap((s) => vinklar.map((g) => (s * g * Math.PI) / 180)).concat(Math.PI);
  return [
    del("bal", ror(ring, 0.75, { nu: 6, nv: N }), "#A8BAD1", { kant: 0 }),
    ...parlor.map((a) => del("bal", agg(vid(a, 2.6), [1.7, 1.7, 1.7], 10, 6), "#ffffff", { kant: 1.6 })),
    del("bal", agg(vid(0, 3.6), [3, 3, 2.6], 14, 8), "#7FC7E8", { kant: 2.2 }),
  ];
}

export const recept = { plats: "hals", delar: parlhalsband };
