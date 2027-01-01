// Ballongen i 3D. Måtten kommer ur art-wearables-hand.js. Den är täckande, som i bilden, och pekar uppåt i sängen.

import { TUNN, black, del } from "../delar.js";
import { bada, handrecept } from "../handsaker.js";
import { bana, kudde, kulYta, oval } from "../bildform.js";
import { agg, ror } from "../nat.js";
import { malad, urBild } from "../plaggbild.js";

const B = urBild("hand", 36, 62), MITT = [B.x(18), B.y(18), 0], R = [14 * B.s - 1.35, 16 * B.s - 1.35, 14 * B.s - 1.35];

const ballong = () => [
  del("handH", agg(MITT, R, 24, 16), "#EF6F6C", { kant: 2.7 }),
  // glansen: vitt till knappt hälften i bilden
  ...bada((sida) => malad("handH", oval(B.x(13), B.y(12), 4 * B.s, 5.5 * B.s, 16), [B.x(13), B.y(12)], kulYta(MITT, R), "#F6B0AE", { sida, lyft: 0.35, ringar: 3 })),
  del("handH", kudde(B.d("M15 34 L21 34 L18 38.6 L15 34"), [B.x(18), B.y(35.4)], { fram: 2, inn: 0.4 }), "#D95550", { kant: TUNN * 0.8 }),
  black("handH", ror(bana(B.d("M18 38 Q12 46 19 52 Q24 56 18 60"), 6).map(([x, y]) => [x, y, 0]), 1, { nu: 6, nv: 16 })),
];

export const recept = handrecept(ballong, { lut: 16, ut: 3, sover: "upp" });
