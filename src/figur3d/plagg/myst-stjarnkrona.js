// Stjärnkronan i 3D. Måtten kommer ur art-mystery.js: som kronan, med stjärnor på uddarna och ett orange band nertill.

import { TUNN, del } from "../delar.js";
import { fotstreck, hattrecept, insida, krona, vulst } from "../hattar.js";
import { agg, antal, rutnat, utat } from "../nat.js";
import { stjarna, urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 40), R = 17.4;
const vid = (grader, r, y) => { const a = (grader * Math.PI) / 180; return [50 + r * Math.sin(a), y, r * Math.cos(a)]; };
const juvel = (grader, farg) => del("huvud", agg(vid(grader, R + 0.6, B.y(29.5)), [1.9, 1.9, 1.9], 10, 6), farg, { kant: TUNN * 0.8 });

/** En kupig stjärna, vänd utåt i hållet grader. Den är större och tjockare än i bilden, så att den syns som en stjärna också snett från sidan. */
function stjarnan(grader, R0) {
  const a = (grader * Math.PI) / 180, kant = stjarna(0, 0, R0, R0 * 0.5), [cx, cy, cz] = vid(grader, R + 1.2, B.y(9.5));
  return del("huvud", utat(rutnat(10, antal(6, 4), (_u, v, i) => {
    const b = v * Math.PI, x = kant[i][0] * Math.sin(b), z = 2.3 * Math.cos(b);
    return [cx + x * Math.cos(a) + z * Math.sin(a), cy + kant[i][1] * Math.sin(b), cz - x * Math.sin(a) + z * Math.cos(a)];
  })), "#ffffff", { kant: TUNN * 0.7, glod: 0.6 });
}

const stjarnkrona = () => [
  ...krona(R, 20.5, (t) => B.y(5) + (B.y(21) - B.y(5)) * t, "#F7C948"),
  vulst(R - 0.3, 20, [1.9, 1.1], "#F2A93B"),
  insida(R - 0.4, 21.6, "#C9862A"),
  fotstreck(15.6),
  ...[0, 60, 120, 180, 240, 300].map((g) => stjarnan(g, 5)),
  ...[-45, 135].map((g) => juvel(g, "#EF6F6C")), ...[45, -135].map((g) => juvel(g, "#7FC7E8")),
];

export const recept = hattrecept(stjarnkrona, undefined, { upp: 5 });
