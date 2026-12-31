// Pärlhalsbandet i 3D. Måtten kommer ur art-wearables-hals.js. Det läggs längs figurens egen kropp.

import { del } from "../delar.js";
import { agg, antal, radieVid, ror } from "../nat.js";

function parlhalsband({ kropp: { profil, djup }, hals }) {
  /** Punkt på kroppen: vinkeln 0 är rakt fram. Bandet hänger djupast där. */
  const vid = (a, luft) => {
    const fram = Math.max(0, Math.cos(a)), y = hals.nacke + (hals.fram - hals.nacke) * fram ** 1.8, r = radieVid(profil, y);
    const ut = luft + hals.axlar * Math.exp(-(((Math.abs(a) - 0.85) / 0.4) ** 2));
    return [50 + (r + ut) * Math.sin(a), y, (r * djup + ut) * Math.cos(a)];
  };
  const N = antal(36, 20), ring = Array.from({ length: N + 1 }, (_, i) => vid((i / N) * 2 * Math.PI, 1.4));
  const parlor = [-1, 1].flatMap((s) => [0.36, 0.64, 0.95, 1.3, 1.7, 2.12, 2.58].map((a) => s * a)).concat(Math.PI);
  return [
    del("bal", ror(ring, 0.75, { nu: 6, nv: N }), "#A8BAD1", { kant: 0 }),
    ...parlor.map((a) => del("bal", agg(vid(a, 2.6), [1.7, 1.7, 1.7], 10, 6), "#ffffff", { kant: 1.6 })),
    del("bal", agg(vid(0, 3.6), [3, 3, 2.6], 14, 8), "#7FC7E8", { kant: 2.2 }),
  ];
}

export const recept = { plats: "hals", delar: parlhalsband };
