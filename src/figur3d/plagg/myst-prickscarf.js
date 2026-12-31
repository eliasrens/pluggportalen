// Den prickiga halsduken i 3D. Måtten kommer ur art-mystery.js.

import { ritat } from "../delar.js";
import { halsduk } from "../halsar.js";
import { agg } from "../nat.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("hals", 48, 44), GRON = "#58C6A9", VIT = "#ffffff";
const FRAM = [B.d("M31 14 L30 40 L40 40 L38 14 L31 14"), [B.x(35), B.y(28)]];
const PRICKAR = Array.from({ length: 12 }, (_, i) => i * 30 + 15);

export const recept = {
  plats: "hals",
  delar: (matt) => halsduk(matt, GRON, {
    fram: FRAM,
    kant: (vid, [, tjock]) => PRICKAR.map((g, i) => { const [x, y, z] = vid((g * Math.PI) / 180, 2 * tjock - 0.4); return ritat("bal", agg([x, y + (i % 2 ? 0.7 : -0.7), z], [1.2, 1.2, 1.2], 8, 5), VIT, { glod: 0.7 }); }),
    mal: (yta) => [[34, 23], [35, 33]].flatMap(([x, y]) => rund("bal", B.x(x), B.y(y), 1.2, yta, VIT, { lyft: 0.3, glod: 0.7 })),
  }),
};
