// Kockmössan i 3D. Måtten kommer ur art-wearables-hatt.js: en vit puff med bulor över ett rakt band.

import { black, del } from "../delar.js";
import { STRECK, fotstreck, hattrecept, kupa } from "../hattar.js";
import { antal, ror, rutnat, utat } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 56, 46), MITT = B.y(19), R = 14.2, HOG = 11.4;

/** Puffen: en kula med sju bulor runt om, som är störst upptill. */
const puff = (a, b) => {
  const bula = 1 + 0.1 * Math.cos(7 * a) * Math.sin(b) ** 2 + 0.05 * Math.cos(5 * a + 1) * Math.sin(2 * b), r = R * bula * Math.sin(b) ** 0.8 * (1 - 0.2 * Math.max(0, -Math.cos(b)));
  return [50 + r * Math.sin(a), MITT - HOG * Math.cos(b) * (1 + 0.08 * Math.cos(5 * a) * Math.sin(b)), r * Math.cos(a)];
};
const veck = (grader) => black("huvud", ror([0.32, 0.42, 0.52, 0.62, 0.72, 0.8].map((t) => { const [x, y, z] = puff((grader * Math.PI) / 180, t * Math.PI); return [50 + (x - 50) * 1.01, y, z * 1.01]; }), 0.75, { nu: 5, nv: 7 }));

const kockmossa = () => [
  del("huvud", utat(rutnat(antal(42, 21), antal(14, 8), (u, v) => puff(u * 2 * Math.PI, v * Math.PI))), "#ffffff", { kant: STRECK, glod: 0.6 }),
  ...[-42, 0, 42, 138, 180, 222].map(veck),
  fotstreck(12.4),
  kupa([[0, B.y(32.5)], [11.4, B.y(32.5)], [12.2, B.y(33.5)], [12.2, 19.6], [11.6, 20.4], [11, 23.5], [0, 23.5]], "#FFF3DC").del,
];

export const recept = hattrecept(kockmossa, 19.6);
