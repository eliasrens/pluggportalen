// Den glada masken i 3D. Måtten kommer ur art-wearables-ansikte.js.

import { TUNN, black } from "../delar.js";
import { lins, skal } from "../ansikten.js";
import { bana, pa, streck } from "../bildform.js";
import { normaler, slinga } from "../nat.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26);

const FORM = "M30 2 Q56 2 57 9 Q58 24 44 24 Q36 24 30 19 Q24 24 16 24 Q2 24 3 9 Q4 2 30 2";
/** Nederkanten går runt en näbb som sitter så högt att den annars hade stuckit ut genom masken. */
const RUNT_NABBEN = "M30 2 Q56 2 57 9 Q58 24 44 24 Q38 24 36.5 20 Q33 17 30 17 Q27 17 23.5 20 Q22 24 16 24 Q2 24 3 9 Q4 2 30 2";

function gladMask(matt) {
  const { ansikte, huvud } = matt, hog = ansikte.yta(50, 40.5) - huvud.yta(50, 40.5) > 4;
  const form = B.d(hog ? RUNT_NABBEN : FORM), yta = skal(matt, [B.y(4), B.y(22)], 1, !hog), KANT = 3 * B.s;
  const mask = lins(form, [B.x(30), B.y(11.5)], yta, "#F7C948", KANT, { steg: 7, varv: 7 });
  // Konturskalet blir en svart kil i urringningen. Där följer ett eget streck kanten i stället, och skalet finns bara utanför den.
  const skalet = ({ pos, tri }) => {
    const n = normaler({ pos, tri }), utanfor = ([x, y]) => Math.abs(x - 50) > 9 * B.s || y < B.y(10);
    return black("huvud", { pos: pos.map((p, i) => p.map((v, k) => v + n[i][k] * KANT)), tri: tri.filter((t) => t.every((i) => utanfor(pos[i]))).map(([a, b, c]) => [c, b, a]) });
  };
  const streckad = () => { const kant = bana(form, 7); return black("huvud", slinga([...kant, kant[0]].map(([x, y]) => [x, y, yta(x, y)]), KANT / 2, 6)); };
  return [
    ...(hog ? [{ ...mask.del, kant: 0 }, skalet(mask.del.nat), streckad()] : [mask.del]),
    ...["M11 11 Q16 6 21 11", "M39 11 Q44 6 49 11"].map((d) => black("huvud", pa(streck(bana(B.d(d), 8), TUNN * B.s), mask.yta, 0.5))),
    ...[10, 50].flatMap((x) => rund("huvud", B.x(x), B.y(17), 2.6 * B.s, mask.yta, "#FFB1B8", { lyft: 0.5 })),
  ];
}

export const recept = { plats: "ansikte", delar: gladMask };
