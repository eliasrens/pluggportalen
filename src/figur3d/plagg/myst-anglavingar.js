// Änglavingarna i 3D. Måtten kommer ur art-mystery.js: vita vingar i tre fjäderrader och en stjärna där de möts.

import { LINJE, TUNN, black } from "../delar.js";
import { bana, pa, streck } from "../nat.js";
import { malad, stjarna, urBild } from "../plaggbild.js";
import { ryggkarta, vingar, vingyta } from "../ryggsaker.js";

const B = urBild("rygg", 56, 46);
const VINGE = B.d("M28 10 Q12 4 6 14 Q2 22 12 22 Q4 28 14 30 Q8 36 20 36 Q26 28 28 16 Z"), PENNA = B.d("M14 16 Q20 20 22 26");

export const recept = {
  plats: "rygg", sover: { lut: 14 },
  delar(matt, sallskap) {
    const bak = ryggkarta(matt, sallskap), z = vingyta(bak, bana(VINGE, 5), 3)(50);
    const stjarnan = [1, -1].flatMap((sida) => malad("rygg", stjarna(B.x(28), B.y(6), 2.6, 1.1), [B.x(28), B.y(6)], () => (sida > 0 ? -z + 1 : z + 1), "#F7C948", { sida, streck: 1.6 }));
    return [
      ...vingar(bak, VINGE, [B.x(20), B.y(20)], "#ffffff", {
        kant: (LINJE * B.s) / 2, glod: 0.6, faste: B.y(14.5),
        mal: (led, yta, sida) => [black(led, pa(streck(bana(PENNA, 6), TUNN * B.s), yta, 0.4, sida))],
      }),
      ...stjarnan,
    ];
  },
};
