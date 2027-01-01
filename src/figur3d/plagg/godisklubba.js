// Godisklubban i 3D. Måtten kommer ur art-wearables-hand.js. Virvlarna finns på båda sidor.

import { TUNN } from "../delar.js";
import { bada, handrecept, kula, penna, stang } from "../handsaker.js";
import { bana } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 40, 64), KANT = 3 * B.s;

function godisklubba() {
  const klubba = kula([B.x(20), B.y(18)], 15 * B.s, "#ffffff", KANT, { platt: [1, 1, 0.3], nu: 24, nv: 14 });
  return [
    ...stang([[B.x(20), B.y(30)], [B.x(20), B.y(45)], [B.x(20), B.y(59)]], 0.9 * B.s, "#ffffff", { kant: TUNN * B.s, glod: 0.6 }),
    { ...klubba.del, glod: 0.6 },
    ...bada((sida) => [
      penna(bana(B.d("M20 18 Q26 18 26 12 Q26 5 18 5 Q8 5 8 15 Q8 27 22 27 Q33 27 32.4 14"), 7), 3 * B.s, klubba.yta, "#EF6F6C", sida),
      penna(bana(B.d("M20 18 Q23 18 23 15 Q23 11 19 11 Q14 11 14 16"), 6), 2.4 * B.s, klubba.yta, "#F890B7", sida),
    ]),
  ];
}

export const recept = handrecept(godisklubba, { lut: 18, ut: 1.5 });
