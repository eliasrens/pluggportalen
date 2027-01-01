// Glasstruten i 3D. Måtten kommer ur art-wearables-hand.js.

import { TUNN, del } from "../delar.js";
import { bada, flytt, handrecept, kula, penna, stang } from "../handsaker.js";
import { bana, kroppYta } from "../bildform.js";
import { svarvad } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 36, 62), KANT = 3 * B.s, UT = B.x(18) - 50;
const STRUT = [[0, B.y(29)], [6.4 * B.s, B.y(29)], [6.6 * B.s, B.y(31)], [4.3 * B.s, B.y(40)], [2 * B.s, B.y(49)], [0.5, B.y(55)], [0, B.y(55.6)]];

function glasstrut() {
  const yta = kroppYta(STRUT, 1), pa = (x, y) => yta(x - UT, y);
  return [
    del("handH", flytt(svarvad(STRUT, 1, 18), UT), "#E0B98C", { kant: KANT }),
    ...bada((sida) => ["M13.4 34.4 L16 37.2 L18.4 39.8", "M20 33 L22.4 35.4", "M14.8 40.4 L16.4 43"].map((d) => penna(bana(B.d(d)), 1.8 * B.s, pa, "#B0805A", sida))),
    kula([B.x(18), B.y(24)], 11 * B.s, "#F890B7", KANT, { nu: 20, nv: 12 }).del,
    kula([B.x(18), B.y(13)], 8.5 * B.s, "#58C6A9", KANT, { nu: 18, nv: 12 }).del,
    ...stang(bana(B.d("M18 5 Q18 2 21 2"), 3), 1.1 * B.s, "#4FA85A", { nu: 6, nv: 4 }),
    kula([B.x(18), B.y(5)], 3 * B.s, "#EF6F6C", TUNN * B.s, { nu: 12, nv: 8 }).del,
  ];
}

export const recept = handrecept(glasstrut);
