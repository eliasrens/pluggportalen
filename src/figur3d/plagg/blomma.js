// Blomman i 3D. Måtten kommer ur art-wearables-hand.js. Mitten sitter både fram och bak.

import { TUNN } from "../delar.js";
import { bada, handrecept, kula, skiva, stang } from "../handsaker.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 40, 62), ROSA = "#F890B7";
const BLAD = [[20, 8], [30, 14], [26, 25], [14, 25], [10, 14]];

const blomma = () => [
  ...stang([[B.x(20), B.y(22)], [B.x(20), B.y(40)], [B.x(20), B.y(58)]], 2.5 * B.s, "#4FA85A"),
  skiva(B.d("M20 42 Q9 38 7 47 Q16 49 20 43 L20 42"), [B.x(13.5), B.y(44.2)], 1.2, "#6FC66F", TUNN * B.s).del,
  ...BLAD.map(([x, y]) => kula([B.x(x), B.y(y)], 7 * B.s, ROSA, 3 * B.s, { platt: [1, 1, 0.62], nu: 14, nv: 8 }).del),
  ...bada((s) => kula([B.x(20), B.y(16.5), s * 1.6], 6 * B.s, "#F7C948", TUNN * B.s, { platt: [1, 1, 0.6], nu: 14, nv: 8 }).del),
];

export const recept = handrecept(blomma, { lut: 18, ut: 1.5 });
