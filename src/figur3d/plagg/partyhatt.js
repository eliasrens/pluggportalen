// Partyhatten i 3D. Måtten kommer ur art-wearables-hatt.js. Den står på hjässan, med spetsen på bildens höjd.

import { TUNN, del } from "../delar.js";
import { fotstreck, hattrecept, kupa, framOchBak } from "../hattar.js";
import { agg } from "../nat.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("hatt", 40, 46), BLA = "#7FC7E8", GUL = "#F7C948";
const PRICKAR = [[14, 34, 2.2, GUL], [24, 27, 2.2, "#EF6F6C"], [19, 18, 2, "#F890B7"], [27, 37, 2.2, "#6FC66F"]];

function partyhatt() {
  const topp = B.y(7.5), strut = kupa([[0, topp], [0.9, topp + 0.4], ...[0.25, 0.5, 0.75, 1].map((t) => [0.9 + 10.4 * t, topp + 0.4 + 21.5 * t]), [11, 24], [0, 24]], BLA);
  return [
    strut.del,
    fotstreck(11.2),
    ...framOchBak((sida) => PRICKAR.flatMap(([x, y, r, farg]) => rund("huvud", B.x(x), B.y(y) - 2.6, r * 0.78, strut.yta, farg, { sida }))),
    del("huvud", agg([50, B.y(5), 0], [2.6, 2.6, 2.6], 14, 8), GUL, { kant: TUNN * 0.8 }),
  ];
}

export const recept = hattrecept(partyhatt, 18.6, { ut: 4 });
