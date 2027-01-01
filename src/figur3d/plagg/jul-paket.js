// Julklappen i 3D. Måtten kommer ur jul-art-kostymer.js. Bandet går runt hela paketet, och handen håller det bakifrån.

import { TUNN, black, del } from "../delar.js";
import { handrecept } from "../handsaker.js";
import { lada } from "../kantigt.js";
import { bana } from "../bildform.js";
import { ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 40, 62), GULD = "#F7C948", KANT = TUNN * B.s, DJUP = 7.5;
const MITT = [B.x(20), B.y(45), 0], HALV = [15 * B.s - KANT / 2, 13 * B.s - KANT / 2, DJUP], BAND = 1.5 * B.s;
const band = (halv, y = MITT[1]) => del("handH", lada({ c: [MITT[0], y, 0], halv, r: 0.6 }, 2), GULD, { kant: 0, glod: 0.5 });

const paket = () => [
  del("handH", lada({ c: MITT, halv: HALV, r: 1.4 }, 3), "#D94F4F", { kant: KANT }),
  band([BAND, HALV[1] + 0.35, DJUP + 0.35]), band([HALV[0] + 0.35, BAND, DJUP + 0.35], B.y(44)),
  // rosetten är två öglor av streck, som i bilden
  ...["M20 32 Q13 24 15 31 L20 32", "M20 32 Q27 24 25 31 L20 32"].map((d) => black("handH", ror(bana(B.d(d), 6).map(([x, y]) => [x, y, 0]), KANT / 2, { nu: 6, nv: 14 }))),
];

export const recept = handrecept(paket, { lut: 0, fram: 11, ut: 2.5 });
