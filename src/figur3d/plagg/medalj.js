// Medaljen i 3D. Måtten kommer ur art-wearables-hals.js. Bandet går runt halsen, och medaljen hänger mitt på bröstet.

import { black, del, ritat } from "../delar.js";
import { brost, krage, ner, smyckesstreck } from "../halsar.js";
import { agg, fyll, oval, pa, ror, streck } from "../nat.js";
import { stjarna, urBild } from "../plaggbild.js";

const B = urBild("hals", 36, 48), GULD = "#F7C948", R = 6;

function medalj(matt) {
  const dy = ner(matt), y0 = B.y(32) + dy, vid = krage(matt), fram = brost(matt, 62), z0 = fram(50, y0) + 1.4;
  // Bandet: från nacken över axlarna och ner till medaljens öga, som ett V.
  const p = [-180, -140, -100, -66, -44].map((g) => vid((g * Math.PI) / 180, 0.8));
  const spets = [50, y0 - R - 0.2, fram(50, y0 - R) + 1.2], [x1, y1] = p.at(-1), v = [0.35, 0.7].map((t) => { const [x, y] = [x1 + (50 - x1) * t, y1 + (spets[1] - y1) * t]; return [x, y, fram(x, y) + 1.1]; });
  const halva = [...p, ...v, spets], skiva = [[50, y0, z0], [R, R, 1.9]];
  return [
    ...[1, -1].map((d) => del("bal", ror(halva.map(([x, y, z]) => [50 + d * (x - 50), y, z]), 0.8, { nu: 8, nv: 22, platt: [2, 0.9] }), "#7FC7E8", { kant: 1.6 })),
    del("bal", agg(...skiva, 22, 8), GULD, { kant: 0 }),
    smyckesstreck(oval(50, y0, R + 0.5, R + 0.5, 24), z0),
    black("bal", ror(oval(50, y0, 4.5, 4.5, 20).map(([x, y]) => [x, y, z0 + 1.45]), 0.5, { nu: 5, nv: 20 })),
    ritat("bal", pa(fyll(stjarna(50, y0, 3.1, 1.4), [50, y0], 1), () => z0 + 1.9, 0.2), "#D9912A"),
  ];
}

export const recept = { plats: "hals", delar: medalj };
