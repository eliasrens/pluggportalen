// Drakvingarna i 3D. Måtten kommer ur art-mystery.js: gröna taggiga vingar med en böjd linje.

import { LINJE, TUNN, black } from "../delar.js";
import { bana, pa, streck } from "../bildform.js";
import { urBild } from "../plaggbild.js";
import { ryggkarta, vingar } from "../ryggsaker.js";

const B = urBild("smavingar", 56, 46);
const VINGE = B.d("M28 10 Q8 3 1.5 18.5 L14 16 L8 26 L18 24 L14 32 Q24 30 28 16 Z"), PENNA = B.d("M16 15 Q21 19 22.5 24");

export const recept = {
  plats: "rygg", sover: { lut: 14 },
  delar: (matt, sallskap) => vingar(ryggkarta(matt, sallskap), VINGE, [B.x(27.1), B.y(11.6)], "#6FC66F", {
    streck: LINJE * B.s * 0.75, steg: 5, varv: 4, faste: B.y(13),
    mal: (led, yta, sida) => [black(led, pa(streck(bana(PENNA, 6), TUNN * B.s), yta, 0.5, sida))],
  }),
};
