// Änglavingarna i 3D. Måtten kommer ur art-mystery.js: vita vingar i tre fjäderrader och en stjärna där de möts.

import { LINJE, TUNN, black, del } from "../delar.js";
import { bana, kudde, pa, streck } from "../bildform.js";
import { path, stjarna, urBild } from "../plaggbild.js";
import { ryggkarta, vingar, vingyta } from "../ryggsaker.js";

const B = urBild("smavingar", 56, 46);
const VINGE = B.d("M28 10 Q12 4 6 14 Q2 22 12 22 Q4 28 14 30 Q8 36 20 36 Q26 28 28 16 Z"), PENNA = B.d("M14 16 Q20 20 22 26");

export const recept = {
  plats: "rygg", sover: { lut: 14 },
  delar(matt, sallskap) {
    const bak = ryggkarta(matt, sallskap), z = vingyta(bak, bana(VINGE, 5), 3)(50);
    return [
      ...vingar(bak, VINGE, [B.x(24.5), B.y(19.6)], "#ffffff", {
        streck: LINJE * B.s, steg: 7, glod: 0.6, faste: B.y(14.5),
        mal: (led, yta, sida) => [black(led, pa(streck(bana(PENNA, 6), TUNN * B.s), yta, 0.4, sida))],
      }),
      del("rygg", kudde(path(stjarna(B.x(28), B.y(6), 3 * B.s, 1.5)), [B.x(28), B.y(6)], { z: -z, fram: 1, inn: 0.4 }), "#F7C948", { kant: 1.6 }),
    ];
  },
};
