// Häxhatten i 3D. Måtten kommer ur hw-art-kostymer.js: toppen är böjd åt höger i bilden.

import { TUNN, del } from "../delar.js";
import { STRECK, bratte, framOchBak, hattrecept, vulst } from "../hattar.js";
import { kudde } from "../bildform.js";
import { ror } from "../nat.js";
import { malad, rund, stjarna, urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 50), GUL = "#F7C948";
/** Hattens mitt och radie nerifrån och upp, ur bildens form. */
const MITT = [[30, 43], [29.8, 36], [29.8, 28], [30.4, 21], [32.4, 14.5], [36, 9.8], [41, 7.8], [45.4, 7.6]], RADIE = [14.6, 12.6, 10, 7.6, 5.2, 3.4, 1.9, 0.7];
const radie = (t) => { const s = t * (RADIE.length - 1), i = Math.min(RADIE.length - 2, Math.floor(s)); return B.s * (RADIE[i] + (RADIE[i + 1] - RADIE[i]) * (s - i)); };
/** Hattens framsida, för det som är målat på den. */
const yta = (x, y) => {
  const n = MITT.findIndex(([, v]) => B.y(v) <= y), i = Math.max(1, n < 0 ? MITT.length - 1 : n), t = (y - B.y(MITT[i - 1][1])) / (B.y(MITT[i][1]) - B.y(MITT[i - 1][1]));
  const mitt = B.x(MITT[i - 1][0] + (MITT[i][0] - MITT[i - 1][0]) * t), r = B.s * (RADIE[i - 1] + (RADIE[i] - RADIE[i - 1]) * t);
  return Math.sqrt(Math.max(0, r * r - (x - mitt) ** 2));
};

const haxhatt = () => [
  del("huvud", ror(MITT.map(([x, y]) => [B.x(x), B.y(y), 0]), radie, { nu: 22, nv: 16 }), "#5E5679", { kant: STRECK }),
  ...framOchBak((sida) => [
    ...malad("huvud", stjarna(50, B.y(26.6), 3, 1.35), [50, B.y(26.6)], yta, GUL, { sida, lyft: 0.6 }),
    ...rund("huvud", B.x(35.4), B.y(15.4), 0.95, yta, GUL, { sida, lyft: 0.6 }),
  ]),
  vulst(8.7, 15.9, [1.7, 0.9], "#F49E4C"),
  del("huvud", kudde("M47.6 13.8 L52.4 13.8 L52.4 18 L47.6 18 L47.6 13.8", [50, 15.9], { z: 9.8, fram: 0.9, inn: 0 }), GUL, { kant: TUNN * 0.6 }),
  ...bratte(18.3, 16.6, "#4C4661", { tjock: 1.3 }),
];

export const recept = hattrecept(haxhatt, 18.8, { ut: 4 });
