// Boken i 3D. Måtten kommer ur art-wearables-hand.js. Stjärnan och raderna finns på båda pärmarna.

import { TUNN, del } from "../delar.js";
import { bada, handrecept, penna } from "../handsaker.js";
import { lada, ladaUr } from "../kantigt.js";
import { malad, rekt, stjarna, urBild } from "../plaggbild.js";
import { bana } from "../bildform.js";

const B = urBild("hand", 44, 54), KANT = 3 * B.s, GUL = "#F7C948", DJUP = 2.6;
const ruta = (x, y, b, h, r, djup, kant = KANT) => lada(ladaUr([B.x(x), B.y(y), b * B.s, h * B.s, r * B.s], djup, 0, kant), 3);

const bok = () => [
  del("handH", ruta(33, 12, 5, 34, 1.5, 1.5, TUNN * B.s), "#FFF3DC", { kant: TUNN * B.s }), // sidorna
  del("handH", ruta(9, 9, 28, 40, 3, DJUP), "#EF6F6C", { kant: KANT }),
  ...bada((sida) => [
    // ryggen är mörkare, med ett streck mot pärmen
    ...malad("handH", bana(B.d(rekt(9.8, 9.8, 5.2, 38.4, 2))), [B.x(12.4), B.y(29)], () => DJUP, "#D95550", { sida, lyft: 0.2 }),
    penna([[B.x(16), B.y(10)], [B.x(16), B.y(29)], [B.x(16), B.y(48)]], KANT, () => DJUP, "#3B3350", sida, { glod: 2 }),
    ...malad("handH", stjarna(B.x(24), B.y(23), 5.2 * B.s, 2.4 * B.s), [B.x(24), B.y(23)], () => DJUP, GUL, { sida, lyft: 0.3 }),
    ...[[34, 32], [39, 30]].map(([y, x]) => penna([[B.x(20), B.y(y)], [B.x(x), B.y(y)]], 2 * B.s, () => DJUP, GUL, sida)),
  ]),
];

export const recept = handrecept(bok, { lut: 6, fram: 6 });
