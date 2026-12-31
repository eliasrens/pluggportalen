// Öronmuffarna i 3D. Måtten kommer ur jul-art-kostymer.js. Muffarna sitter vid sidan av huvudet, lite lägre
// än i bilden, och bygeln går i en båge över hjässan som där.

import { del, ritat } from "../delar.js";
import { STRECK, hattrecept } from "../hattar.js";
import { fyll, oval, streck } from "../bildform.js";
import { agg, ror } from "../nat.js";

const VIT = "#EEF3F8", ROD = "#D94F4F", MUFF = { x: 20, y: 21.5, r: [6.4, 7, 7] };
/** Bygeln från muff till muff, över hjässan. */
const BAGE = Array.from({ length: 13 }, (_, i) => { const a = (i / 6 - 1) * (Math.PI / 2); return [50 + 20.4 * Math.sin(a), MUFF.y - 19.5 * Math.cos(a) ** 0.85, 0]; });
/** En platt form [[z, y] …] på muffens utsida. lyft = utanför ytan. */
const utsida = (nat, d, lyft) => {
  const [rx, ry, rz] = MUFF.r, pos = nat.pos.map(([u, v]) => [50 + d * (MUFF.x + lyft + rx * Math.sqrt(Math.max(0, 1 - (u / rz) ** 2 - (v / ry) ** 2))), MUFF.y + v, -d * u]);
  return { pos, tri: nat.tri.map(([a, b, c]) => [c, b, a]) };
};

const oronmuffar = () => [
  del("huvud", ror(BAGE, 1.7, { nu: 8, nv: 18 }), ROD, { kant: 1.5 }),
  ...[-1, 1].flatMap((d) => [
    del("huvud", agg([50 + d * MUFF.x, MUFF.y, 0], MUFF.r, 18, 12), VIT, { kant: STRECK }),
    ritat("huvud", utsida(fyll(oval(0, 0, 5.6, 5.6, 20), [0, 0], 4), d, 0.4), ROD, { glod: 0.5 }),
    // snöflingan
    ...[0, 60, 120].map((g) => { const a = (g * Math.PI) / 180, [x, y] = [2.7 * Math.cos(a), 2.7 * Math.sin(a)]; return ritat("huvud", utsida(streck([[-x, -y], [0, 0], [x, y]], 1.1), d, 0.75), "#ffffff", { glod: 0.7 }); }),
  ]),
];

export const recept = hattrecept(oronmuffar, 15);
