// Halsduken i 3D. Måtten kommer ur art-wearables-hals.js, och änden på ryggen ur bak-plagg.js.

import { black } from "../delar.js";
import { halsduk, rand } from "../halsar.js";
import { pa, streck } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hals", 48, 42), ROD = "#EF6F6C";
const FRAM = [B.d("M27 14 L38 14 Q40 28 36 37 L28 37 Q25 26 27 14"), [B.x(32.6), B.y(26)]];
const BAK = [B.d("M35 13 L24 13 Q25 26 24 34 L33 35 Q37 26 35 13"), [B.x(30), B.y(24)]]; // spegelvänd: figurens egen vänstra sida

export const recept = {
  plats: "hals",
  delar: (matt) => halsduk(matt, ROD, {
    fram: FRAM, bak: BAK,
    kant: (vid, tjock) => [rand(vid, tjock, 0.4, 1.5, "#D95550")],
    // fransarna
    mal: (yta, sida, upp = 0) => (sida > 0 ? [29, 32.5, 36] : [25, 28.6, 32]).map((x) => black("bal", pa(streck([36.6, 38.4, 40.4].map((v) => [B.x(x), B.y(v) + upp]), 1.4), (a, b) => yta(a, b) - 0.9, 0, sida))),
  }),
};
