// Fiskespöet i 3D. Måtten kommer ur art-wearables-hand.js. Spöet är flyttat åt sidan så att det går genom handen.

import { TUNN, black } from "../delar.js";
import { bada, handrecept, kula, skiva, stang } from "../handsaker.js";
import { bana } from "../bildform.js";
import { ror } from "../nat.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("hand", 44, 64), KANT = TUNN * B.s;

function fiskespo() {
  const fisk = skiva(B.d("M25 36 Q33 31 33 39 Q33 46 25 41 L20 43 L23 39 L20 35 L25 36"), [B.x(28), B.y(39)], 1.8, "#7FC7E8", KANT);
  return [
    ...stang([[B.x(9), B.y(60)], [B.x(18), B.y(43.3)], [B.x(28), B.y(24.7)], [B.x(37), B.y(8)]], (t) => (2.4 - 1.1 * t) * B.s, "#8A6242"),
    kula([B.x(14), B.y(52), 3.4], 4 * B.s, "#EF6F6C", KANT, { nu: 12, nv: 8 }).del,
    black("handH", ror(bana(B.d("M37 8 Q41 26 31 33"), 8).map(([x, y]) => [x, y, 0]), KANT / 2, { nu: 6, nv: 10 })),
    fisk.del,
    ...bada((sida) => rund("handH", B.x(29), B.y(38), 1.3 * B.s, fisk.yta, "#3B3350", { sida, lyft: 0.3, glod: 2 })),
  ];
}

export const recept = handrecept(fiskespo, { ut: 5.5, lut: 12 });
