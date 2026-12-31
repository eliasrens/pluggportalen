// Polkagrisstaven i 3D. Måtten kommer ur jul-art-kostymer.js.

import { del, ritat } from "../delar.js";
import { handrecept } from "../handsaker.js";
import { bana } from "../bildform.js";
import { ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 44, 62), R = 3 * B.s, RANDER = 10;

function polkagrisstav() {
  // Lika långt mellan punkterna, så att ränderna blir lika breda.
  const p = [58, 48, 38, 28, 18].map((y) => [B.x(20), B.y(y), 0]);
  p.push(...bana(B.d("M20 18 Q20 7 29 7 Q37 7 37 16"), 2).slice(1).map(([x, y]) => [x, y, 0]));
  return [
    del("handH", ror(p, R, { nu: 10, nv: 26 }), "#ffffff", { kant: 2.25 * B.s, glod: 0.6 }),
    ...Array.from({ length: RANDER }, (_, i) => ritat("handH", ror(p, R + 0.2, { nu: 10, nv: 2, fran: Math.max(0.001, (i + 0.05) / RANDER), till: (i + 0.5) / RANDER, tagg: 0.012 }), "#D94F4F", { glod: 0.5 })),
  ];
}

export const recept = handrecept(polkagrisstav);
