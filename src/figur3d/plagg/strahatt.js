// Stråhatten i 3D. Måtten kommer ur art-wearables-hatt.js.

import { bratte, framOchBak, hattrecept, kupa, vulst } from "../hattar.js";
import { ritat } from "../delar.js";
import { bana, pa, streck } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 64, 38), R = 13.2;

function strahatt() {
  const kulle = kupa([[0, B.y(8)], [5, B.y(8.3)], [8.6, B.y(9.6)], [11, B.y(12.4)], [12.4, B.y(16.5)], [R, B.y(22)], [R, 17], [0, 17]], "#F7C948");
  return [
    kulle.del,
    ...framOchBak((sida) => [ritat("huvud", pa(streck(bana(B.d("M20 15.6 Q26 11.6 32 12.6"), 6), 1.8), kulle.yta, 0.4, sida), "#FDE9A8", { glod: 0.6 })]),
    vulst(R - 0.4, 14.6, [1.7, 1.1], "#EF6F6C"),
    ...bratte(17.8, 23.6, "#F2A93B", { tjock: 1.4, fram: 3, sida: 0.4 }),
  ];
}

export const recept = hattrecept(strahatt, 19, { ut: 3.5 });
