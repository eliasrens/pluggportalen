// Kockmössan i 3D. Måtten kommer ur art-wearables-hatt.js: en vit puff med bulor över ett rakt band.

import { black, del } from "../delar.js";
import { fotstreck, hattrecept, kupa } from "../hattar.js";
import { agg, ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 56, 46), VIT = { kant: 1.8, glod: 0.6 };
/** Mössan under bulorna: smal vid bandet och bred upptill. */
const SKAFT = [[11.4, 14.4], [13.4, 11], [15.4, 7], [15, 3], [12, -0.5], [0, -1.5]];
const vid = (grader, r, y) => { const a = (grader * Math.PI) / 180; return [50 + r * Math.sin(a), y, r * Math.cos(a)]; };
const radie = (y) => { const i = SKAFT.findIndex(([, b]) => b <= y), [r0, y0] = SKAFT[i - 1], [r1, y1] = SKAFT[i]; return r0 + ((r1 - r0) * (y0 - y)) / (y0 - y1); };

const kockmossa = () => [
  kupa([...SKAFT].reverse(), "#ffffff", VIT).del,
  ...[0, 60, 120, 180, 240, 300].map((g) => del("huvud", agg(vid(g + 30, 9.6, 1.6), [6.6, 6.4, 6.6], 13, 8), "#ffffff", VIT)),
  del("huvud", agg([50, B.y(9.5), 0], [7, 5.4, 7], 13, 8), "#ffffff", VIT),
  // vecken
  ...[-38, 0, 38, 142, 180, 218].map((g) => black("huvud", ror([12.4, 10.2, 8, 6.2].map((y) => vid(g, radie(y) + 0.1, y)), 0.75, { nu: 5, nv: 5 }))),
  // bandet: hela är ovanför hjässan, för pannan i 3D är rund och hade dolt det på bildens plats
  { ...kupa([[0, 13.6], [12, 13.6], [12.8, 14.6], [12.8, 19.6], [12, 20.4], [11.4, 23.5], [0, 23.5]], "#FFF3DC").del, glod: 0.5 },
  fotstreck(12.8),
];

export const recept = hattrecept(kockmossa, 19.6, { ut: 3 });
