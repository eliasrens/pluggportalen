// Kronan i 3D. Måtten kommer ur art-wearables-hatt.js: tre uddar framifrån, sex runt om.

import { TUNN, del } from "../delar.js";
import { fotstreck, hattrecept, insida, krona as vagg } from "../hattar.js";
import { agg } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 56, 38), GUL = "#F7C948", ROD = "#EF6F6C", BLA = "#7FC7E8", R = 17.6;
const juvel = (grader, y, r, farg) => { const a = (grader * Math.PI) / 180; return del("huvud", agg([50 + (R + 0.6) * Math.sin(a), y, (R + 0.6) * Math.cos(a)], [r, r, r], 10, 6), farg, { kant: TUNN * 0.8 }); };

const krona = () => [
  ...vagg(R, 21.5, (t) => B.y(5) + (B.y(20) - B.y(5)) * t, GUL),
  insida(R - 0.5, 21.4, "#D9A72E"),
  fotstreck(14.6),
  ...[0, 180].map((g) => juvel(g, B.y(27), 2.2, ROD)),
  ...[-40, 40, 140, -140].map((g) => juvel(g, B.y(28), 1.6, BLA)),
  ...[-90, 90].map((g) => juvel(g, B.y(27), 2, ROD)),
];

export const recept = hattrecept(krona, undefined, { upp: 5 });
