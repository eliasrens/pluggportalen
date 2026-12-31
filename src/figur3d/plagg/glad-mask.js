// Den glada masken i 3D. Måtten kommer ur art-wearables-ansikte.js.

import { TUNN, black } from "../delar.js";
import { lins, skal } from "../ansikten.js";
import { bana, pa, streck } from "../nat.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26);

function gladMask(matt) {
  const mask = lins(B.d("M30 2 Q56 2 57 9 Q58 24 44 24 Q36 24 30 19 Q24 24 16 24 Q2 24 3 9 Q4 2 30 2"), [B.x(30), B.y(11.5)], skal(matt, [B.y(4), B.y(22)], 1), "#F7C948", 3 * B.s, { steg: 7, varv: 7 });
  return [
    mask.del,
    ...["M11 11 Q16 6 21 11", "M39 11 Q44 6 49 11"].map((d) => black("huvud", pa(streck(bana(B.d(d), 8), TUNN * B.s), mask.yta, 0.5))),
    ...[10, 50].flatMap((x) => rund("huvud", B.x(x), B.y(17), 2.6 * B.s, mask.yta, "#FFB1B8", { lyft: 0.5 })),
  ];
}

export const recept = { plats: "ansikte", delar: gladMask };
