// Pumpahuvudet i 3D. Måtten kommer ur hw-art-kostymer.js: en liten pumpa på hjässan. Den täcker pannan som i bilden, inte ansiktet.

import { TUNN, black, del, ritat } from "../delar.js";
import { STRECK, fotstreck, hattrecept } from "../hattar.js";
import { bana, kudde, kulYta, oval, pa, streck } from "../bildform.js";
import { antal, ror, rutnat, utat } from "../nat.js";
import { malad, urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 46), PUMPA = "#F49E4C", ANSIKTE = "#2F2B3A", MITT = [50, B.y(30), 0], R = [16.4, 9.6, 14.6], KLYFTOR = 8;

/** Pumpan: en platt kula med räfflor. a = 0 rakt fram, mitt på en klyfta. */
const skal = (a, b, ut = 0) => {
  const k = 1 - 0.09 * Math.abs(Math.sin((a * KLYFTOR) / 2)) ** 3, s = Math.sin(b) ** 0.85;
  return [MITT[0] + (R[0] * k + ut) * s * Math.sin(a), MITT[1] - (R[1] + ut) * Math.cos(b) * (1 - 0.14 * (1 - s)), (R[2] * k + ut) * s * Math.cos(a)];
};
const framsida = kulYta(MITT, [R[0] * 1.06, R[1] * 1.12, R[2] * 1.01]);
const linje = (d, bredd) => ritat("huvud", pa(streck(bana(B.d(d), 6), bredd), framsida, 0.5), ANSIKTE, { glod: 0.6 });

const pumpahuvud = () => [
  del("huvud", utat(rutnat(antal(KLYFTOR * 6, KLYFTOR * 3), antal(14, 8), (u, v) => skal(u * 2 * Math.PI, v * Math.PI))), PUMPA, { kant: STRECK }),
  fotstreck(12.2),
  // räfflorna mellan klyftorna
  ...Array.from({ length: KLYFTOR }, (_, i) => black("huvud", ror([0.12, 0.25, 0.4, 0.55, 0.7, 0.85].map((t) => skal(((i + 0.5) / KLYFTOR) * 2 * Math.PI, t * Math.PI, 0.1)), 0.85, { nu: 5, nv: 8 }))),
  linje("M21 28 Q24 24.5 27 28", 1.5), linje("M33 28 Q36 24.5 39 28", 1.5), linje("M24 33 Q30 39 36 33", 1.5),
  ...[20, 40].flatMap((x) => malad("huvud", oval(B.x(x), B.y(34), 2, 1.4, 12), [B.x(x), B.y(34)], framsida, "#F890B7")),
  del("huvud", ror([[50, B.y(17), 0], [B.x(29.6), B.y(11), 0], [B.x(32.4), B.y(5), 0]], (t) => 1.9 - 0.5 * t, { nu: 8, nv: 6 }), "#6E9B4E", { kant: TUNN * 0.8 }),
  del("huvud", kudde(B.d("M33 10 Q42 3 48 8 Q41 14 33 10"), [B.x(41), B.y(8.8)], { inn: 0.3, fram: 1.2 }), "#6FC66F", { kant: TUNN * 0.8 }),
];

export const recept = hattrecept(pumpahuvud, 20.5, { ut: 3 });
