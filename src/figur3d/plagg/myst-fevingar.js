// Févingarna i 3D. Måtten kommer ur art-mystery.js: runda mintgröna vingar med en böjd linje och en stjärna på var sida.

import { LINJE, TUNN, black } from "../delar.js";
import { bana, pa, streck } from "../bildform.js";
import { malad, stjarna, urBild } from "../plaggbild.js";
import { ryggkarta, vingar } from "../ryggsaker.js";

const B = urBild("smavingar", 56, 46), STJARNA = [B.x(11), B.y(19)];
const VINGE = B.d("M28 8 Q6 2 4 20 Q6 34 24 30 Q20 18 28 12 Z"), PENNA = B.d("M12 14 Q18 20 20 27");

export const recept = {
  plats: "rygg", sover: { lut: 14 },
  delar: (matt, sallskap) => vingar(ryggkarta(matt, sallskap), VINGE, [B.x(15), B.y(17)], "#C9F0DC", {
    streck: LINJE * B.s, glod: 0.3, faste: B.y(10), upp: 0,
    mal: (led, yta, sida) => [
      black(led, pa(streck(bana(PENNA, 6), TUNN * B.s), yta, 0.4, sida)),
      ...malad(led, stjarna(...STJARNA, 2.6, 1.1), STJARNA, yta, "#F7C948", { sida, lyft: 0.8, streck: 1.6 }),
    ],
  }),
};
