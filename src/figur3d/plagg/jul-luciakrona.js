// Luciakronan i 3D. Måtten kommer ur jul-art-kostymer.js: en grankrans med ljus. Framifrån syns fem ljus, som i bilden.
// Lågorna är stilla, med ett mjukt sken runt om.

import { TUNN, del, glas, ritat } from "../delar.js";
import { fotstreck, hattrecept, kupa, vulst } from "../hattar.js";
import { agg, antal, ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 46), GRAN = "#3F8C6B", R = 14.6, KRANS = 19;
/** [grader från rakt fram, ljusets höjd i bilden]. De två bak står rakt bakom två av dem fram. */
const LJUS = [[0, 15], [29, 12], [-29, 12], [77, 9], [-77, 9], [180, 15], [140, 12], [-140, 12]];
const vid = (grader, r, y) => { const a = (grader * Math.PI) / 180; return [50 + r * Math.sin(a), y, r * Math.cos(a)]; };

function ljus([grader, h]) {
  const [x, , z] = vid(grader, R, 0), topp = B.y(39 - h), flytta = ({ pos, tri }) => ({ pos: pos.map(([a, b, c]) => [a - 50 + x, b, c + z]), tri });
  const stake = kupa([[0, topp], [1.7, topp], [1.9, topp + 0.5], [1.9, KRANS]], "#ffffff", { nu: 8, kant: TUNN * 0.65 }).del;
  const mitt = topp - 4.2;
  return [
    { ...stake, nat: flytta(stake.nat), glod: 0.6 },
    del("huvud", ror([[x, topp - 0.8, z], [x, topp - 3, z], [x, topp - 5.6, z], [x, topp - 8.4, z]], (t) => 0.5 + 1.8 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 1.2, { nu: 6, nv: 5 }), "#F7C948", { kant: TUNN * 0.65, glod: 0.8 }),
    glas("huvud", agg([x, mitt, z], [4.6, 4.6, 4.6], 10, 6), "#FDE9A8", 0.4, { glod: 1 }),
  ];
}

const luciakrona = () => [
  vulst(R, KRANS, [2.5, 3], GRAN),
  fotstreck(14.6),
  // barren, som ljusare streck snett över kransen
  ...Array.from({ length: antal(12, 6) }, (_, i) => ritat("huvud", ror([[i * 30, R + 2.4, KRANS + 1.4], [i * 30 + 7, R + 2.4, KRANS - 1.4], [i * 30 + 17, R + 3, KRANS - 0.6]].map((p) => vid(...p)), 0.75, { nu: 5, nv: 4 }), "#58A77F", { glod: 0.5 })),
  ...[22, 58, 95, 130, 158].flatMap((g) => [g, -g]).map((g) => ritat("huvud", agg(vid(g, R + 2.8, KRANS + 1.5), [1.2, 1.2, 1.2], 7, 4), "#D94F4F")),
  ...LJUS.flatMap(ljus),
];

export const recept = hattrecept(luciakrona, 20, { ut: 5, upp: 3 });
