// Solglasögonen i 3D. Måtten kommer ur art-wearables-ansikte.js.

import { ritat } from "../delar.js";
import { lins, skal, skalmar, trad } from "../ansikten.js";
import { bana, pa, streck } from "../bildform.js";
import { rekt, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 22), KANT = 3 * B.s;

function glasogon(matt) {
  const yta = skal(matt, [B.y(3), B.y(19)], 1.2);
  return [
    ...[7, 33].flatMap((x, i) => {
      const glas = lins(B.d(rekt(x, 3, 20, 16, 7)), [B.x(x + 10), B.y(11)], yta, "#46405C", KANT);
      return [glas.del, ritat("huvud", pa(streck(bana(B.d(i ? "M38 8 Q41 5 45 6" : "M12 8 Q15 5 19 6"), 5), 2.4 * B.s), glas.yta, 0.4), "#8f89a6", { glod: 0.5 })];
    }),
    trad(bana(B.d("M26 7 Q30 4 34 7"), 6), yta, KANT),
    ...skalmar(matt, { x: 22 * B.s, y: B.y(6), ner: B.y(5), yta, r: KANT / 2 }),
  ];
}

export const recept = { plats: "ansikte", delar: glasogon };
