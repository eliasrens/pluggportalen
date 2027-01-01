// Godispåsen i 3D. Måtten kommer ur hw-art-kostymer.js: en pumpapåse med godis som sticker upp. Ansiktet finns på båda sidor.

import { TUNN, black, del, ritat } from "../delar.js";
import { bada, flytt, handrecept, kula, penna, skiva, stang } from "../handsaker.js";
import { bana, kroppYta } from "../bildform.js";
import { antal, rutnat, slinga, svarvad } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 36, 62), KANT = 3 * B.s, SMAL = TUNN * B.s, MORK = "#2F2B3A", UT = B.x(18) - 50, DJUP = 0.62;
const UPPE = 12 * B.s - KANT / 2, NERE = 14 * B.s - KANT / 2;
const PASE = [[0, B.y(35)], [UPPE, B.y(35)], [UPPE + 0.35, B.y(39)], [UPPE + 0.85, B.y(45)], [UPPE + 1.35, B.y(52)], [NERE, B.y(57.4)], [NERE * 0.7, B.y(58.8)], [0, B.y(59.4)]];

function godispase() {
  const yta = kroppYta(PASE, DJUP), pasen = (x, y) => yta(x - UT, y), M = antal(24, 14);
  const varv = (y, r) => Array.from({ length: M + 1 }, (_, i) => { const a = (i / M) * 2 * Math.PI; return [B.x(18) + r * Math.sin(a), y, r * DJUP * Math.cos(a)]; });
  return [
    del("handH", flytt(svarvad(PASE, DJUP, 24), UT), "#F49E4C", { kant: KANT }),
    // den mörkare kanten upptill, med ett streck under
    ritat("handH", rutnat(M, 1, (u, v) => { const a = u * 2 * Math.PI, r = UPPE + 0.45 + 0.35 * v; return [B.x(18) + r * Math.sin(a), B.y(35 + 3.4 * v), r * DJUP * Math.cos(a)]; }), "#F08A3C"),
    black("handH", slinga(varv(B.y(38.9), UPPE + 0.3), SMAL / 2, 5)),
    ...bada((sida) => ["M10 47 Q13 43.5 16 47", "M20 47 Q23 43.5 26 47", "M13.5 52 Q18 56.5 22.5 52"].map((d) => penna(bana(B.d(d), 6), 2 * B.s, pasen, MORK, sida))),
    // handtaget och godiset
    ...stang(bana(B.d("M10 35 Q18 21 26 35"), 10), 1.3 * B.s, MORK, { nu: 6, nv: 12 }),
    ...stang([[B.x(18), B.y(35)], [B.x(18), B.y(19)]], B.s, "#ffffff", { nu: 6, nv: 2 }),
    ...(() => {
      const klubba = kula([B.x(18), B.y(17)], 5 * B.s, "#F890B7", SMAL, { platt: [1, 1, 0.6], nu: 14, nv: 8 });
      return [klubba.del, ...bada((sida) => penna(bana(B.d("M15.5 16 Q18 13.5 20.5 16.5 Q18 19.5 16.5 17.5"), 5), 1.4 * B.s, klubba.yta, "#ffffff", sida))];
    })(),
    kula([B.x(11.5), B.y(31), 1.5], 4 * B.s, "#7FC7E8", SMAL, { nu: 12, nv: 8 }).del,
    skiva(B.d("M22 28.5 L28 32 L22 35.5 L22 28.5"), [B.x(24), B.y(32)], 1.8, "#6FC66F", SMAL, { z: 1 }).del,
  ];
}

export const recept = handrecept(godispase, { lut: 0, fram: 8.5, ut: 1.5 });
