// Snorkelmasken i 3D. Måtten kommer ur art-wearables-ansikte.js. Glaset är täckande, som i bilden, och röret sitter till höger.

import { TUNN, ritat } from "../delar.js";
import { lins, skal } from "../ansikten.js";
import { bana, pa, streck } from "../bildform.js";
import { ror } from "../nat.js";
import { malad, rekt, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 30), MITT = [B.x(30), B.y(12.5)];

function snorkelmask(matt) {
  const yta = skal(matt, [B.y(3), B.y(22)], 1.6), mask = lins(B.d(rekt(9, 3, 42, 19, 9)), MITT, yta, "#58C6A9", 3 * B.s, { tjock: 1.8, varv: 6 });
  return [
    mask.del,
    ...malad("huvud", bana(B.d(rekt(14, 7, 32, 11, 5)), 6), MITT, mask.yta, "#D9F0FA", { streck: TUNN * B.s, lyft: 0.6, ringar: 6, glod: 0.6 }),
    ritat("huvud", pa(streck(bana(B.d("M17 10 Q22 7 28 9"), 6), 2.2 * B.s), mask.yta, 0.9), "#ffffff", { glod: 0.8 }),
    ritat("huvud", ror(bana(B.d("M49 9 L56 9 L56 17 L56 25 Q56 28 53 28 Q50 28 50 25 L50 20"), 5).map(([x, y]) => [x, y, yta(Math.min(x, 65), B.y(16)) - 0.4]), 2.25 * B.s, { nu: 8, nv: 22 }), "#EF6F6C", { glod: 0.5 }),
  ];
}

export const recept = { plats: "ansikte", delar: snorkelmask };
