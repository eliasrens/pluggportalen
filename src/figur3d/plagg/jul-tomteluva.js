// Tomteluvan i 3D. Måtten kommer ur jul-art-kostymer.js. Toppen viker sig åt höger i bilden, ner till guldbjällran.

import { BLACK, TUNN, del, ritat } from "../delar.js";
import { STRECK, fotstreck, hattrecept, insida, vulst, framOchBak } from "../hattar.js";
import { bana, kulYta, pa, streck } from "../bildform.js";
import { agg, antal, ror, rutnat, utat } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 50), ROD = "#D94F4F", MORK = "#B23A3F", GULD = "#F7C948", VIT = "#EEF3F8";
/** Luvan nerifrån och upp: [y, vänster kant, höger kant] ur bildens form. */
const LUVA = [[43, 8, 52], [38, 9.6, 50.4], [32, 11.6, 48.4], [26, 14.6, 46], [20, 19, 45.4], [15, 24.6, 46], [11, 31, 45.4], [9.2, 36, 43], [8.8, 39.5, 39.5]];
const KLOCKA = [[B.x(50), B.y(27), 0], [3.1, 3.1, 3.1]];
const luvyta = (x, y) => { const i = Math.max(1, LUVA.findIndex(([v]) => B.y(v) <= y)), [, v, h] = LUVA[i]; return Math.sqrt(Math.max(0, ((B.s * (h - v)) / 2 + 0.6) ** 2 - (x - B.x((v + h) / 2)) ** 2)); };

const tomteluva = () => [
  del("huvud", utat(rutnat(antal(26, 14), LUVA.length - 1, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, [y, v, h] = LUVA[j], r = (B.s * (h - v)) / 2;
    return [B.x((v + h) / 2) + r * Math.cos(a), B.y(y), r * Math.sin(a)];
  })), ROD, { kant: STRECK }),
  del("huvud", ror([[B.x(41), B.y(13.6), 0], [B.x(47), B.y(13.8), 0], [B.x(49.8), B.y(18), 0], [B.x(50.2), B.y(23), 0]], (t) => 3 - 1.3 * t, { nu: 8, nv: 8 }), ROD, { kant: STRECK }),
  ...framOchBak((sida) => [ritat("huvud", pa(streck(bana(B.d("M21 23 Q28 16 36 15"), 6), 1.4), luvyta, 0.7, sida), MORK)]),
  vulst(13.6, 18.4, [2.9, 2.3], VIT),
  // stygnen på den vita kanten
  ...[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180].map((g) => { const a = ((g + 15) * Math.PI) / 180; return ritat("huvud", agg([50 + 15.7 * Math.sin(a), 18.4, 15.7 * Math.cos(a)], [0.8, 1.2, 0.8], 6, 4), "#C9D7E6"); }),
  insida(14.4, 20.8, "#C9D7E6"),
  fotstreck(14.6),
  del("huvud", agg(...KLOCKA, 14, 8), GULD, { kant: TUNN * 0.8 }),
  ...framOchBak((sida) => [
    ritat("huvud", pa(streck(bana(B.d("M47.4 28 Q50 29.8 52.6 28"), 5), 1.1), kulYta(...KLOCKA), 0.3, sida), "#D9A72E"),
    ritat("huvud", agg([B.x(50), B.y(29.8), sida * 2.7], [0.75, 0.75, 0.5], 8, 4), BLACK, { glod: 2 }),
  ]),
];

export const recept = hattrecept(tomteluva, undefined, { ut: 3 });
