// Snöängelvingarna i 3D. Måtten kommer ur jul-art-kostymer.js: breda vita vingar med isblå fjädrar, en snöflinga och glitter.

import { LINJE, ritat } from "../delar.js";
import { bana, pa, streck } from "../nat.js";
import { urBild } from "../plaggbild.js";
import { ryggkarta, vingar } from "../ryggsaker.js";

const B = urBild("vingar", 100, 60), IS = "#BFE3F2", IS_MORK = "#8CC3DD";
const VINGE = B.d("M50 42 Q38 8 12 6 Q4 8 6 15 Q1 19 5 25 Q1 31 8 35 Q6 41 15 43 Q16 49 26 49 Q38 51 50 52 Z");
const FJADRAR = ["M44 44 Q30 30 9 15", "M44 46 Q28 38 8 26", "M45 48 Q30 44 15 39"].map((d) => bana(B.d(d), 8));
/** Streck genom en punkt: n = 3 för snöflingan och 2 för glittret. */
const kors = (x, y, r, n) => Array.from({ length: n }, (_, i) => { const v = (i * Math.PI) / n, [dx, dy] = [r * Math.cos(v), r * Math.sin(v)]; return [[B.x(x - dx), B.y(y - dy)], [B.x(x + dx), B.y(y + dy)]]; });

export const recept = {
  plats: "rygg", sover: { lut: 16, vik: 34 },
  delar: (matt, sallskap) => vingar(ryggkarta(matt, sallskap), VINGE, [B.x(26), B.y(31)], "#EEF3F8", {
    kant: LINJE / 2, varv: 5, glod: 0.6, faste: B.y(46),
    mal: (led, yta, sida) => [
      ...[...FJADRAR, ...kors(16, 22, 3.2, 3)].map((p) => ritat(led, pa(streck(p, 1.6), yta, 0.5, sida), IS_MORK, { glod: 0.6 })),
      ...[...kors(25, 12, 2.2, 2), ...kors(10, 34, 1.6, 2)].map((p) => ritat(led, pa(streck(p, 1.2), yta, 0.5, sida), IS, { glod: 0.6 })),
    ],
  }),
};
