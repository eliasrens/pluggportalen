// Trollkarlshatten i 3D. Måtten kommer ur art-wearables-hatt.js.

import { bratte, framOchBak, hattrecept, kupa, vulst } from "../hattar.js";
import { malad, rund, stjarna, urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 50), LILA = "#B79BE0", MORK = "#9C7ED0", GUL = "#F7C948";

function trollkarlshatt() {
  // Bildens sidor är lite inåtböjda.
  const strut = kupa([[0, B.y(4.5)], [0.8, B.y(5.4)], [2.5, B.y(10)], [4.6, B.y(17)], [6.6, B.y(25)], [8.2, B.y(32)], [9.6, 17.6], [0, 17.6]], LILA);
  return [
    strut.del,
    ...framOchBak((sida) => [
      ...malad("huvud", stjarna(50, B.y(21.6), 3.7, 1.65), [50, B.y(21.6)], strut.yta, GUL, { sida }),
      ...rund("huvud", B.x(35), B.y(29.5), 1.1, strut.yta, GUL, { sida }),
    ]),
    vulst(8.9, 15.6, [1.6, 0.9], MORK),
    ...bratte(18, 16, LILA),
  ];
}

export const recept = hattrecept(trollkarlshatt, 18.5, { ut: 4 });
