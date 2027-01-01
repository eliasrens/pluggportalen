// Blomman i 3D. Måtten kommer ur art-wearables-hand.js. Mitten sitter både fram och bak.

import { TUNN } from "../delar.js";
import { bada, handrecept, kula, skiva, stang } from "../handsaker.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 40, 62), ROSA = "#F890B7";
const BLAD = [[20, 8, 0], [30, 14, 1.6], [26, 25, -1.6], [14, 25, 1.6], [10, 14, -1.6]]; // z: bladen ligger omlott, så att varje blad har sitt streck

const blomma = () => [
  ...stang([[B.x(20), B.y(27)], [B.x(20), B.y(42)], [B.x(20), B.y(58)]], 2.5 * B.s, "#4FA85A"),
  skiva(B.d("M20 42 Q9 38 7 47 Q16 49 20 43 L20 42"), [B.x(13.5), B.y(44.2)], 1.2, "#6FC66F", TUNN * B.s, { z: 5 }).del,
  ...BLAD.map(([x, y, z]) => kula([B.x(x), B.y(y), z], 7 * B.s, ROSA, 3 * B.s, { platt: [1, 1, 0.42], nu: 14, nv: 8 }).del),
  ...bada((s) => kula([B.x(20), B.y(16.5), s * 1.6], 6 * B.s, "#F7C948", TUNN * B.s, { platt: [1, 1, 0.6], nu: 14, nv: 8 }).del),
];

export const recept = handrecept(blomma, { lut: 18, ut: 2.6 });
