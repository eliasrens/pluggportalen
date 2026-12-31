// Den glada masken i 3D. Måtten kommer ur art-wearables-ansikte.js.

import { TUNN, black } from "../delar.js";
import { lins, skal } from "../ansikten.js";
import { bana, pa, streck } from "../nat.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26);

const FORM = "M30 2 Q56 2 57 9 Q58 24 44 24 Q36 24 30 19 Q24 24 16 24 Q2 24 3 9 Q4 2 30 2";
/** Nederkanten går runt en näbb som sitter så högt att den annars hade stuckit ut genom masken. */
const RUNT_NABBEN = "M30 2 Q56 2 57 9 Q58 24 44 24 Q38 24 36.5 20 Q33 17 30 17 Q27 17 23.5 20 Q22 24 16 24 Q2 24 3 9 Q4 2 30 2";

function gladMask(matt) {
  const { ansikte, huvud } = matt, hog = ansikte.yta(50, 40.5) - huvud.yta(50, 40.5) > 4;
  const mask = lins(B.d(hog ? RUNT_NABBEN : FORM), [B.x(30), B.y(11.5)], skal(matt, [B.y(4), B.y(22)], 1), "#F7C948", 3 * B.s, { steg: 7, varv: 7 });
  return [
    mask.del,
    ...["M11 11 Q16 6 21 11", "M39 11 Q44 6 49 11"].map((d) => black("huvud", pa(streck(bana(B.d(d), 8), TUNN * B.s), mask.yta, 0.5))),
    ...[10, 50].flatMap((x) => rund("huvud", B.x(x), B.y(17), 2.6 * B.s, mask.yta, "#FFB1B8", { lyft: 0.5 })),
  ];
}

export const recept = { plats: "ansikte", delar: gladMask };
