// Fjärilsvingarna i 3D. Måtten kommer ur art-mystery.js: rosa vingar med en stor och en liten flik och två prickar.

import { LINJE } from "../delar.js";
import { rund, urBild } from "../plaggbild.js";
import { ryggkarta, vingar } from "../ryggsaker.js";

const B = urBild("smavingar", 56, 46), VINGE = B.d("M28 12 Q10 0 4 12 Q0 22 14 24 Q10 34 22 38 Q28 30 28 20 Z");

export const recept = {
  plats: "rygg", sover: { lut: 14 },
  delar: (matt, sallskap) => vingar(ryggkarta(matt, sallskap), VINGE, [B.x(20.5), B.y(20)], "#F890B7", {
    streck: LINJE * B.s, faste: B.y(16),
    mal: (led, yta, sida) => [
      ...rund(led, B.x(12), B.y(12), 3.4 * B.s, yta, "#FDE9A8", { sida, lyft: 0.6 }),
      ...rund(led, B.x(16), B.y(30), 2.6 * B.s, yta, "#ffffff", { sida, lyft: 0.6, glod: 0.7 }),
    ],
  }),
};
