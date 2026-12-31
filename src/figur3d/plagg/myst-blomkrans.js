// Blomkransen i 3D. Måtten kommer ur art-mystery.js: en grön ranka runt hjässan med åtta blommor, fyra syns framifrån.

import { TUNN, del } from "../delar.js";
import { STRECK, hattrecept } from "../hattar.js";
import { agg, antal, slinga } from "../nat.js";

const GRON = "#6FC66F", MITT = "#F7C948", FARGER = ["#F7C948", "#EF6F6C", "#B79BE0", "#F890B7"];
/** Rankan ligger på huvudet: högre fram och bak än vid sidorna, som bildens båge. ut = utanför huvudet. */
const vid = (a, ut) => { const s = Math.sin(a) ** 2, y = 17.6 + 3.4 * s, r = Math.sqrt(1 - ((36 - y) / 20.5) ** 2); return [50 + (20.5 * r + ut) * Math.sin(a), y - ut * (0.75 - 0.25 * s), (19.5 * r + ut) * Math.cos(a)]; };

function blomma(grader, farg) {
  const a = (grader * Math.PI) / 180, c = vid(a, 4), upp = 0.6, ut = [Math.sin(a) * 0.8, -upp, Math.cos(a) * 0.8], l = Math.hypot(...ut), n = ut.map((v) => v / l);
  const u = [Math.cos(a), 0, -Math.sin(a)], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  return [
    ...[0, 1, 2, 3].map((i) => { const [k, m] = [[1, 0], [0, 1], [-1, 0], [0, -1]][i]; return del("huvud", agg(c.map((v, j) => v + 3.9 * (k * u[j] + m * w[j])), [2.9, 2.9, 2.9], 9, 6), farg, { kant: 0, glod: 0.5 }); }),
    del("huvud", agg(c.map((v, j) => v + 2.3 * n[j]), [2.2, 2.2, 2.2], 10, 6), MITT, { kant: TUNN * 0.6 }),
  ];
}

function blomkrans() {
  const N = antal(32, 18);
  return [
    del("huvud", slinga(Array.from({ length: N + 1 }, (_, i) => vid((i / N) * 2 * Math.PI, 1.6)), 2.1, 7), GRON, { kant: STRECK * 0.7 }),
    ...[-72, -24, 24, 72, 108, 156, 204, 252].flatMap((g, i) => blomma(g, FARGER[(i + 3) % 4])),
  ];
}

export const recept = hattrecept(blomkrans, 18);
