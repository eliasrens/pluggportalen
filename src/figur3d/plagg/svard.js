// Svärdet i 3D. Måtten kommer ur art-wearables-hand.js.

import { TUNN } from "../delar.js";
import { bada, handrecept, kula, penna, skiva, stang } from "../handsaker.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 34, 62), KANT = 3 * B.s;

function svard() {
  const blad = skiva(B.d("M17 2 Q22 8 22 16 L22 39 L12 39 L12 16 Q12 8 17 2"), [B.x(17), B.y(20)], 1.8, "#C4CBD8", KANT);
  return [
    blad.del,
    ...bada((sida) => penna([[B.x(17), B.y(8)], [B.x(17), B.y(17)], [B.x(17), B.y(26)], [B.x(17), B.y(35)]], 2 * B.s, blad.yta, "#9aa3b5", sida)),
    ...stang([[B.x(17), B.y(44)], [B.x(17), B.y(56)]], 3.2 * B.s, "#8A6242", { nv: 3 }),
    ...stang([[B.x(7.5), B.y(41.5)], [B.x(17), B.y(41.5)], [B.x(26.5), B.y(41.5)]], 3.5 * B.s - KANT / 2, "#B0805A", { kant: KANT, nv: 4 }),
    kula([B.x(17), B.y(58)], 3.4 * B.s, "#F7C948", TUNN * B.s, { nu: 12, nv: 8 }).del,
  ];
}

export const recept = handrecept(svard);
