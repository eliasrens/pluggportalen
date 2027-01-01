// Månhatten i 3D. Måtten kommer ur art-mystery.js.

import { bratte, framOchBak, hattrecept, kupa } from "../hattar.js";
import { bana } from "../bildform.js";
import { malad, stjarna, urBild } from "../plaggbild.js";

const B = urBild("hatt", 48, 46), BLA = "#46557A", GUL = "#F7C948";

function manhatt() {
  const kulle = kupa([[0, B.y(9)], [3.6, B.y(9.6)], [6, B.y(12)], [7.6, B.y(16)], [8.8, B.y(22)], [9.6, B.y(29)], [10.4, 18], [0, 18]], BLA);
  return [
    kulle.del,
    ...framOchBak((sida) => [
      ...malad("huvud", bana(B.d("M28 15.4 Q19.4 19.6 23.8 28.4 Q30.4 26.4 30.4 20 Q30.4 16.6 28 15.4"), 6), [B.x(26.2), B.y(22)], kulle.yta, "#FDE9A8", { sida, streck: 0.9, lyft: 0.6 }),
      ...[[16.6, 22, 2.6], [20, 32, 2.2]].flatMap(([x, y, r]) => malad("huvud", stjarna(B.x(x), B.y(y), r * 0.8), [B.x(x), B.y(y)], kulle.yta, GUL, { sida, streck: 0.7, lyft: 0.6 })),
    ]),
    ...bratte(18.6, 14, BLA, { tjock: 1.4, fram: 2.4 }),
  ];
}

export const recept = hattrecept(manhatt, 19, { ut: 4 });
