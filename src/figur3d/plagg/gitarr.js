// Gitarren i 3D. Måtten kommer ur art-wearables-hand.js. Handen håller i den bakifrån, så att hela gitarren syns som i bilden.

import { TUNN, del } from "../delar.js";
import { bada, handrecept, penna, skiva } from "../handsaker.js";
import { lada, ladaUr } from "../kantigt.js";
import { oval } from "../bildform.js";
import { malad, urBild } from "../plaggbild.js";

const B = urBild("hand", 40, 64), KANT = 3 * B.s, TRA = "#B0805A", MORK = "#8A6242", HALS = 1.6;
const ruta = (x, y, b, h, r, djup, kant = KANT) => lada(ladaUr([B.x(x), B.y(y), b * B.s, h * B.s, r * B.s], djup, 0, kant), 3);

function gitarr() {
  const kropp = skiva(B.d("M20 27 Q31 28 31 39 Q31 44 27 47 Q34 51 34 57 Q34 63 20 63 Q6 63 6 57 Q6 51 13 47 Q9 44 9 39 Q9 28 20 27"), [B.x(20), B.y(46)], 2.6, "#F2A93B", KANT, { steg: 6 });
  const fram = (x, y) => Math.max(kropp.yta(x, y), y < B.y(33) ? HALS : 0);
  return [
    kropp.del,
    del("handH", ruta(17.2, 9, 5.6, 26, 1.5, HALS), MORK, { kant: KANT }),
    del("handH", ruta(16, 3, 8, 8, 2, 1.9), TRA, { kant: KANT }),
    ...bada((sida) => [
      ...malad("handH", oval(B.x(20), B.y(49), 4.5 * B.s - 0.8, 4.5 * B.s - 0.8, 18), [B.x(20), B.y(49)], kropp.yta, MORK, { sida, streck: TUNN * B.s, lyft: 0.45 }),
      ...malad("handH", [[16, 55], [24, 55], [24, 59], [16, 59], [16, 55]].map(([x, y]) => [B.x(x), B.y(y)]), [B.x(20), B.y(57)], kropp.yta, TRA, { sida, streck: TUNN * B.s * 0.7, lyft: 0.45 }),
      ...[18.5, 21.5].map((x) => penna([11, 20, 29, 34, 40, 46, 55].map((y) => [B.x(x), B.y(y)]), 1.2 * B.s, (u, v) => fram(u, v) + 0.5, "#FFF3DC", sida)),
    ]),
  ];
}

export const recept = handrecept(gitarr, { lut: 4, fram: 6.5 });
