// Tomtemössan i 3D. Måtten kommer ur art-wearables-hatt.js. Toppen viker sig åt höger i bilden, ner till tofsen.

import { TUNN, del } from "../delar.js";
import { STRECK, fotstreck, hattrecept, insida, vulst } from "../hattar.js";
import { agg, antal, ror, rutnat, utat } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 58, 44), ROD = "#EF6F6C", VIT = "#ffffff";
/** Mössan nerifrån och upp: [y, vänster kant, höger kant] ur bildens form. */
const LUVA = [[36, 9.5, 46.5], [32, 10, 46.8], [26, 10.9, 47.8], [20, 13, 47.4], [14, 15.6, 45.4], [9.5, 19.6, 41.8], [7.4, 24.6, 36.4], [6.8, 30.5, 30.5]];

const tomtemossa = () => [
  del("huvud", utat(rutnat(antal(26, 14), LUVA.length - 1, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, [y, v, h] = LUVA[j], r = (B.s * (h - v)) / 2;
    return [B.x((v + h) / 2) + r * Math.cos(a), B.y(y), r * Math.sin(a)];
  })), ROD, { kant: STRECK }),
  del("huvud", ror([[59.5, 4.6, 0], [63, 8, 1.4], [64.6, 12, 2.8]], (t) => 2.8 - 1.1 * t, { nu: 8, nv: 6 }), ROD, { kant: STRECK }),
  del("huvud", agg([B.x(50), B.y(32), 2.8], [3.7, 3.7, 3.7], 14, 8), VIT, { kant: TUNN * 0.8 }),
  vulst(12, (a) => 18.6 - 0.7 * Math.cos(a) ** 2, [2.4, 2.2], VIT),
  insida(12.5, 20.6, "#C9D7E6"),
  fotstreck(13.6),
];

export const recept = hattrecept(tomtemossa, 19, "spetsar");
