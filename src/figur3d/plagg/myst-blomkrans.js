// Blomkransen i 3D. Måtten kommer ur art-mystery.js: en grön ranka runt hjässan med åtta blommor, fyra syns framifrån.

import { BLACK, del, ritat } from "../delar.js";
import { STRECK, hattrecept } from "../hattar.js";
import { agg, antal, kryss, slinga } from "../nat.js";

const GRON = "#6FC66F", MITT = "#F7C948", FARGER = ["#F7C948", "#EF6F6C", "#B79BE0", "#F890B7"];
const G = Math.PI / 180, LUT = 32 * G; // blommorna är vända utåt och lite uppåt
/** Rankan ligger på huvudet: högre fram och bak än vid sidorna, som bildens båge. ut = utanför huvudet. */
const vid = (a, ut) => { const s = Math.sin(a) ** 2, y = 17.6 + 3.4 * s, r = Math.sqrt(1 - ((36 - y) / 20.5) ** 2); return [50 + (20.5 * r + ut) * Math.sin(a), y - ut * (0.75 - 0.25 * s), (19.5 * r + ut) * Math.cos(a)]; };

/** En blomma i bildens storlek: fyra blad och en gul mitt med en svart ring. r = avståndet från huvudets mitt, rakt utåt. */
function blomma(grader, r, y, farg) {
  const a = grader * G, c = [50 + r * Math.sin(a), y, r * Math.cos(a)];
  const n = [Math.sin(a) * Math.cos(LUT), -Math.sin(LUT), Math.cos(a) * Math.cos(LUT)], u = [Math.cos(a), 0, -Math.sin(a)], w = kryss(n, u);
  /** En platt kula, vänd som blomman: x åt sidan, y uppåt längs blomman, z = hur långt ut. */
  const kula = (x, h, ut, rad, tjock, nu = 10) => {
    const { pos, tri } = agg([0, 0, 0], [rad, rad, tjock], nu, 6);
    return { tri, pos: pos.map(([p, q, s]) => c.map((v, k) => v + (x + p) * u[k] + (h + q) * w[k] + (ut + s) * n[k])) };
  };
  return [
    ...[[1, 0], [0, 1], [-1, 0], [0, -1]].map(([k, m]) => ritat("huvud", kula(4.1 * k, 4.1 * m, 0, 3.5, 1.7), farg, { glod: 0.6 })),
    ritat("huvud", kula(0, 0, 0.9, 4.1, 1.5, 14), BLACK, { glod: 2 }),
    ritat("huvud", kula(0, 0, 1.6, 2.2, 1.5), MITT, { glod: 0.6 }),
  ];
}

function blomkrans() {
  const N = antal(32, 18);
  return [
    del("huvud", slinga(Array.from({ length: N + 1 }, (_, i) => vid((i / N) * 2 * Math.PI, 1.6)), 2.1, 7), GRON, { kant: STRECK * 0.7 }),
    // Öronen kommer upp mellan de främre och de bakre blommorna.
    ...[-60, -23, 23, 60, 120, 157, 203, 240].flatMap((g, i) => blomma(g, i % 4 === 1 || i % 4 === 2 ? 14.5 : 19.6, i % 4 === 1 || i % 4 === 2 ? 13.6 : 18.6, FARGER[(i + 3) % 4])),
  ];
}

export const recept = hattrecept(blomkrans, 18);
