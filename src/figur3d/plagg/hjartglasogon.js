// Hjärtglasögonen i 3D. Måtten kommer ur art-wearables-ansikte.js.

import { ritat } from "../delar.js";
import { lins, skal, skalmar, trad } from "../ansikten.js";
import { bana, pa, streck } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26), KANT = 3 * B.s;
const HJARTA = (x, y) => "M0 3 C-1 -3 -9 -2 -9 4 C-9 9 -2 12 0 15 C2 12 9 9 9 4 C9 -2 1 -3 0 3".replace(/(-?\d+) (-?\d+)/g, (_, a, b) => `${+a + x} ${+b + y}`);

function hjartglasogon(matt) {
  const yta = skal(matt, [B.y(9), B.y(24)], 1.2);
  return [
    ...[15, 45].flatMap((x, i) => {
      const glas = lins(B.d(HJARTA(x, 12)), [B.x(x), B.y(17.6)], yta, "#F890B7", KANT, { steg: 7 });
      return [glas.del, ritat("huvud", pa(streck(bana(B.d(i ? "M39 14.6 Q41 12.6 44 13.8" : "M9 14.6 Q11 12.6 14 13.8"), 5), 2 * B.s), glas.yta, 0.35), "#ffffff", { glod: 0.8 })];
    }),
    trad(bana(B.d("M22 11 Q30 6.4 38 11"), 8), yta, KANT),
    ...skalmar(matt, { x: 23 * B.s, y: B.y(12), ner: B.y(8), yta, r: KANT / 2 }),
  ];
}

export const recept = { plats: "ansikte", delar: hjartglasogon };
