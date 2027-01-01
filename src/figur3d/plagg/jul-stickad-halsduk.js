// Den stickade halsduken i 3D. Måtten kommer ur jul-art-kostymer.js. Änden på ryggen är som halsdukens.

import { ritat } from "../delar.js";
import { halsduk, rand } from "../halsar.js";
import { bana, pa, streck } from "../bildform.js";
import { ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hals", 48, 42), GRAN = "#3F8C6B", ROD = "#D94F4F";
const FRAM = [B.d("M27 14 L38 14 Q40 28 36 37 L28 37 Q25 26 27 14"), [B.x(32.6), B.y(26)]];
const BAK = [B.d("M35 13 L24 13 Q25 26 24 34 L33 35 Q37 26 35 13"), [B.x(30), B.y(24)]];
/** Stickningen: små vita vinklar på varvet, i hållet grader. */
const maska = (vid, [hog, tjock]) => (grader) => {
  const punkt = (g, dy) => { const [x, y, z] = vid((g * Math.PI) / 180, tjock + tjock * Math.sqrt(1 - (dy / hog) ** 2) + 0.25); return [x, y + dy, z]; };
  return [[-3.4, -1.9], [0, -0.9], [3.4, -1.9]].map(([g, dy]) => punkt(grader + g, dy));
};

export const recept = {
  plats: "hals",
  delar: (matt) => halsduk(matt, GRAN, {
    fram: FRAM, bak: BAK,
    kant: (vid, tjock) => [
      rand(vid, tjock, 0.5, 1.7, ROD),
      ...[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180].map((g) => ritat("bal", ror(maska(vid, tjock)(g), 0.4, { nu: 4, nv: 4 }), "#ffffff", { glod: 0.7 })),
    ],
    mal: (yta, sida, upp = 0) => {
      const linje = (p, bredd, farg) => ritat("bal", pa(streck(p, bredd), yta, 0.25, sida), farg, { glod: 0.6 }), [v, h] = sida > 0 ? [27, 38.2] : [24.6, 35];
      return [
        ...[22, 30].map((y) => linje([v + 0.6, (v + h) / 2, h - 0.6].map((x) => [B.x(x), B.y(y) + upp]), 1.6, ROD)),
        linje(bana(B.d(sida > 0 ? "M30 25.4 L31.5 26.9 L33 25.4 L34.5 26.9" : "M27 25.4 L28.5 26.9 L30 25.4 L31.5 26.9")).map(([x, y]) => [x, y + upp]), 0.9, "#ffffff"),
        ...(sida > 0 ? [29, 32.5, 36] : [25, 28.6, 32]).map((x) => ritat("bal", pa(streck([36.8, 38.4, 40.4].map((v) => [B.x(x), B.y(v) + upp]), 1.5), (a, b) => yta(a, b) - 0.9, 0, sida), ROD)),
      ];
    },
  }),
};
