// Häxstaven i 3D. Måtten kommer ur hw-art-kostymer.js: en lila stav med gula band och en månskära.

import { del, ritat } from "../delar.js";
import { handrecept, kors, stang } from "../handsaker.js";
import { strimma } from "../bildform.js";
import { agg, ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 44, 62), GUL = "#F7C948", KANT = 3 * B.s, G = Math.PI / 180;
/** Bågen runt (cx, cy) i bilden, moturs mellan två vinklar. */
const bage = (cx, cy, r, fran, till, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = (fran + ((till - fran) * i) / n) * G; return [B.x(cx + r * Math.cos(a)), B.y(cy + r * Math.sin(a))]; });

const haxstav = () => [
  ...stang([[B.x(20), B.y(22)], [B.x(20), B.y(40)], [B.x(20), B.y(58)]], 2 * B.s, "#7E62B8", { kontur: [1.5 * B.s, "#2F2B3A"] }),
  ...[30, 37, 44].map((y) => ritat("handH", ror([-1, -0.5, 0, 0.5, 1].flatMap((t) => [[B.x(20 + 2.2 * t), B.y(y + 1.5 + 1.5 * t), 2.2 * B.s * Math.sqrt(1 - t * t)]]), 0.8 * B.s, { nu: 5, nv: 6 }), GUL)),
  ...[30, 37, 44].map((y) => ritat("handH", ror([-1, -0.5, 0, 0.5, 1].flatMap((t) => [[B.x(20 + 2.2 * t), B.y(y + 1.5 + 1.5 * t), -2.2 * B.s * Math.sqrt(1 - t * t)]]), 0.8 * B.s, { nu: 5, nv: 6 }), GUL)),
  del("handH", strimma(bage(22.5, 14, 11, -87, -321), bage(27, 12, 9.85, -114, -294), { fram: 2.2, inn: KANT / 2, nu: 26 }), GUL, { kant: KANT }),
  ...kors(B.x(35), B.y(10), 3 * B.s, 2.2 * B.s, "#F49E4C"),
  // närmast kroppen: som på trollstaven
  ...kors(B.x(11), B.y(33), 3 * B.s, 2.2 * B.s, "#6FC66F", 4),
  ritat("handH", agg([B.x(33), B.y(27), 0], [1.6 * B.s, 1.6 * B.s, 1.6 * B.s], 8, 5), "#B79BE0"),
];

export const recept = handrecept(haxstav);
