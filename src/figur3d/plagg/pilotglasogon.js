// Pilotglasögonen i 3D. Måtten kommer ur art-wearables-ansikte.js. Glasen är täckande, som i bilden.

import { del, ritat } from "../delar.js";
import { lins, skal, skalmar, trad } from "../ansikten.js";
import { bana, oval, pa, streck } from "../bildform.js";
import { slinga } from "../nat.js";
import { path, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 24), GULD = "#F2A93B", BAGE = 3 * B.s, R = 9 * B.s;

function pilotglasogon(matt) {
  const yta = skal(matt, [B.y(3), B.y(21)], 1);
  return [
    ...[16, 44].flatMap((x, i) => {
      const mitt = [B.x(x), B.y(12)], glas = lins(path(oval(...mitt, R, R, 26)), mitt, yta, "#D9F0FA", 0);
      return [
        { ...glas.del, glod: 0.6 },
        del("huvud", slinga(oval(...mitt, R, R, 28).map(([u, v]) => [u, v, yta(u, v)]), BAGE / 2, 7), GULD, { kant: 0, glod: 0.5 }),
        ritat("huvud", pa(streck(bana(B.d(i ? "M39 9 Q42 6 46 8" : "M11 9 Q14 6 18 8"), 5), 2.2 * B.s), glas.yta, 0.35), "#ffffff", { glod: 0.8 }),
      ];
    }),
    trad(bana(B.d("M24.6 10 Q30 7 35.4 10"), 6), yta, BAGE, GULD),
    ...skalmar(matt, { x: 22.6 * B.s, y: B.y(9.6), ner: B.y(8.4), yta, r: BAGE / 2, farg: GULD }),
  ];
}

export const recept = { plats: "ansikte", delar: pilotglasogon };
