// Fladdermusvingarna i 3D. Måtten kommer ur hw-art-kostymer.js: breda vingar från nacken, med fyra ljusa ben.

import { LINJE, ritat } from "../delar.js";
import { bana, pa, streck } from "../nat.js";
import { urBild } from "../plaggbild.js";
import { ryggkarta, vingar } from "../ryggsaker.js";

const B = urBild("vingar", 100, 60), VINGE = B.d("M50 40 Q30 8 6 6 Q12 18 8 30 Q17 26 21 38 Q30 33 33 46 Q42 40 50 50 Z");
const BEN = [[50, 41, 10, 9], [49, 43, 12, 28], [49, 45, 24, 37], [49, 47, 34, 44]];

export const recept = {
  plats: "rygg", sover: { lut: 16, vik: 24 },
  delar: (matt, sallskap) => vingar(ryggkarta(matt, sallskap), VINGE, [B.x(27), B.y(27)], "#5E5679", {
    kant: LINJE / 2, varv: 6, faste: B.y(44),
    // Benen är raka i bilden och delas upp, så att de följer vingens yta.
    mal: (led, yta, sida) => BEN.map(([x0, y0, x1, y1]) => ritat(led, pa(streck(Array.from({ length: 7 }, (_, i) => { const t = 0.04 + (0.96 * i) / 6; return [B.x(x0 + (x1 - x0) * t), B.y(y0 + (y1 - y0) * t)]; }), 1.8), yta, 0.5, sida), "#8A7FB0", { glod: 0.5 })),
  }),
};
