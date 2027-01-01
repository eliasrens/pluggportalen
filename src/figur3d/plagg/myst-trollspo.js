// Kristalltrollspöet i 3D. Måtten kommer ur art-mystery.js.

import { bada, handrecept, skiva, stang } from "../handsaker.js";
import { path, rund, stjarna, urBild } from "../plaggbild.js";

const B = urBild("hand", 34, 62), KANT = 2.2 * B.s;
const stjarnan = (x, y, r, inre, tjock, farg) => skiva(path(stjarna(B.x(x), B.y(y), r * B.s, inre * B.s)), [B.x(x), B.y(y)], tjock, farg, KANT);

function trollspo() {
  const stor = stjarnan(17, 15, 12.4, 5.4, 2.8, "#B79BE0");
  return [
    ...stang([[B.x(17), B.y(22)], [B.x(17), B.y(40)], [B.x(17), B.y(58)]], 2.5 * B.s, "#8A6242", { kant: 2.25 * B.s }),
    stor.del,
    ...bada((sida) => rund("handH", B.x(17), B.y(15), 3.5 * B.s, stor.yta, "#FDE9A8", { sida, lyft: 0.35, glod: 0.8 })),
    // de små stjärnorna svävar bredvid
    { ...stjarnan(28, 30, 3.8, 1.9, 1, "#F7C948").del, kant: KANT * 0.8 },
    { ...stjarnan(7, 22, 3.2, 1.6, 1, "#F7C948").del, kant: KANT * 0.8 },
  ];
}

export const recept = handrecept(trollspo, { lut: 18, ut: 1.5 });
