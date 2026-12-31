// Trollstaven i 3D. Måtten kommer ur art-wearables-hand.js.

import { handrecept, kors, skiva, stang } from "../handsaker.js";
import { path, stjarna, urBild } from "../plaggbild.js";

const B = urBild("hand", 44, 62), GUL = "#F7C948";

const trollstav = () => [
  ...stang([[B.x(20), B.y(18)], [B.x(20), B.y(38)], [B.x(20), B.y(58)]], 2 * B.s, "#B0805A", { kontur: [1.5 * B.s, "#8A6242"] }),
  skiva(path(stjarna(B.x(20), B.y(14.2), 12.2 * B.s, 5.6 * B.s)), [B.x(20), B.y(14.2)], 2.6, GUL, 3 * B.s).del,
  ...kors(B.x(35), B.y(23.5), 3.5 * B.s, 2.4 * B.s, GUL),
  // närmast kroppen: lite närmare staven än i bilden och en bit framför, så att det går fritt från vingar och breda robotar
  ...kors(B.x(11), B.y(35), 3 * B.s, 2.2 * B.s, "#7FC7E8", 4),
];

export const recept = handrecept(trollstav);
