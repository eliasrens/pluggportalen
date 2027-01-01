// Cowboyhatten i 3D. Måtten kommer ur art-wearables-hatt.js. Brättet är uppvikt vid sidorna, och kullen har en fåra på mitten.

import { TUNN, del } from "../delar.js";
import { STRECK, bratte, framOchBak, hattrecept, vulst } from "../hattar.js";
import { kroppYta } from "../bildform.js";
import { svarvad } from "../nat.js";
import { malad, stjarna, urBild } from "../plaggbild.js";

const B = urBild("hatt", 64, 42);
const KULLE = [[0, B.y(8.6)], [4.6, B.y(8.6)], [7.2, B.y(9.8)], [8.6, B.y(12.4)], [9.4, B.y(17)], [10, B.y(24)], [10.6, 17.5], [0, 17.5]];

function cowboyhatt() {
  const { pos, tri } = svarvad(KULLE, 1.12, 28), topp = KULLE[0][1];
  const fara = pos.map(([x, y, z]) => [x, y + 2.6 * Math.exp(-(((x - 50) / 3) ** 2)) * Math.max(0, 1 - (y - topp) / 5), z]);
  return [
    del("huvud", { pos: fara, tri }, "#C9996B", { kant: STRECK }),
    vulst(10.5, 14.2, [1.4, 1.3], "#8A6242", { kant: 1 }),
    ...framOchBak((sida) => malad("huvud", stjarna(50, B.y(19.8), 3.5, 1.5), [50, B.y(19.8)], kroppYta(KULLE, 1.12), "#F7C948", { sida, streck: TUNN * 0.45, lyft: 0.8 })),
    ...bratte(17.6, 20, "#B0805A", { tjock: 1.4, fram: 2.6, sida: -4.6, djup: 17.5 }),
  ];
}

export const recept = hattrecept(cowboyhatt, 19, { ut: 4 });
