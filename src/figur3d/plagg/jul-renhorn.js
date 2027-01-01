// Renhornen i 3D. Måtten kommer ur jul-art-kostymer.js: två horn på en bygel, med en grankvist och bär på mitten.

import { TUNN, del, ritat } from "../delar.js";
import { STRECK, bygel, framOchBak, hattrecept } from "../hattar.js";
import { bana } from "../bildform.js";
import { agg, ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 30), ROD = "#D94F4F";
const HORN = [["M15 26 Q10 17 12 5", 2], ["M12.4 15 Q6 13 4 7", 1.7], ["M12 9 Q16 5 20 6", 1.7]];
const spegel = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${60 - x} ${y}`);

const renhorn = (hatt) => [
  bygel("#B23A3F", hatt, { kant: 1 }),
  ...[0, 1].flatMap((i) => HORN.map(([d, r]) => del("huvud", ror(bana(B.d(i ? spegel(d) : d), 6).map(([x, y]) => [x, y, 0]), r, { nu: 8, nv: 8 }), "#B0805A", { kant: STRECK * 0.85 }))),
  ...framOchBak((s) => [
    ritat("huvud", ror(bana(B.d("M20 24 Q26 25.4 30 22.5 Q34 25.4 40 24"), 6).map(([x, y]) => [x, y, s * (5.4 - 0.05 * (x - 50) ** 2 * 0.4)]), 1.6, { nu: 7, nv: 14 }), "#3F8C6B", { kant: 0.9 }),
    ...[24.5, 35.5].map((x) => ritat("huvud", agg([B.x(x), B.y(24), s * 6.3], [1.5, 1.5, 1.5], 8, 5), ROD)),
    del("huvud", agg([50, B.y(22.5), s * 6.6], [2.3, 2.3, 2.3], 10, 6), ROD, { kant: TUNN * 0.7 }),
  ]),
];

export const recept = hattrecept(renhorn, 15, { upp: 2 });
