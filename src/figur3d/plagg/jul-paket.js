// Julklappen i 3D. Måtten kommer ur jul-art-kostymer.js. Bandet går runt hela paketet, och handen håller det bakifrån.

import { TUNN, del } from "../delar.js";
import { handrecept, skiva } from "../handsaker.js";
import { lada } from "../kantigt.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 40, 62), GULD = "#F7C948", KANT = TUNN * B.s, DJUP = 7.5;
const MITT = [B.x(20), B.y(45), 0], HALV = [15 * B.s - KANT / 2, 13 * B.s - KANT / 2, DJUP], BAND = 1.5 * B.s;
const band = (halv, y = MITT[1]) => del("handH", lada({ c: [MITT[0], y, 0], halv, r: 0.6 }, 2), GULD, { kant: 0, glod: 0.5 });

const paket = () => [
  del("handH", lada({ c: MITT, halv: HALV, r: 1.4 }, 3), "#D94F4F", { kant: KANT }),
  band([BAND, HALV[1] + 0.35, DJUP + 0.35]), band([HALV[0] + 0.35, BAND, DJUP + 0.35], B.y(44)),
  ...["M20 32.6 Q13 25 15 31 L20 32.6", "M20 32.6 Q27 25 25 31 L20 32.6"].map((d, i) => skiva(B.d(d), [B.x(i ? 23.4 : 16.6), B.y(30)], 1.6, GULD, KANT * 0.8).del),
];

export const recept = handrecept(paket, { lut: 0, fram: 11, ut: 1 });
