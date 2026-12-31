// ============================================================================
// Prov: figurerna i 3D (#1030). Den gemensamma kroppen: leder, armar, ben, ögon och kinder.
//
// Ett recept (rav.js, katt.js, pingvin.js) är { matt, delar }. Varje del är
//   { led, nat, farg, kant, glod, fram }
//   led   vilken led delen följer, eller y → [[led, vikt] …] när ytan ska böja sig
//   kant  konturens tjocklek, 0 = ingen. fram = hur långt framåt konturen är flyttad
//   glod  0–1 = hur mycket delen lyser själv (1 = ögonvitan), 2 = bläck, lika mörkt i allt ljus
//
// Bildens streck är 3 brett med mitten på formens kant. Kroppen görs därför 1,5 mindre än bildens form och
// konturen går 1,5 utanför, så att figuren får samma mått som bilden.
// ============================================================================

import { O } from "../../src/art-style.js";
import { agg, bana, buckla, fyll, langsYtan, oval, pa, ror, streck } from "./nat.js";

export const BLACK = O;
export const LINJE = 3; // LINE i art-style.js
export const TUNN = 2.2; // THIN
const KIND = "#FFB1B8";

/** Lederna: förälder och vridpunkt i bildens mått. Recepten får flytta dem (matt.leder). */
export const LEDER = {
  rot: { i: null, vid: [50, 116, 0] },
  bal: { i: "rot", vid: [50, 100, 0] },
  huvud: { i: "bal", vid: [50, 57, 0] },
  ogon: { i: "huvud", vid: [50, 34, 12] },
  blund: { i: "huvud", vid: [50, 35, 12] },
  armV: { i: "bal", vid: [37, 66, 11] },
  armH: { i: "bal", vid: [63, 66, 11] },
  benV: { i: "rot", vid: [43, 98, -1] },
  benH: { i: "rot", vid: [57, 98, -1] },
  lagV: { i: "benV", vid: [43, 98, -1] },
  lagH: { i: "benH", vid: [57, 98, -1] },
  svans: { i: "bal", vid: [50, 92, -13] },
};

export const del = (led, nat, farg, val = {}) => ({ led, nat, farg, kant: LINJE, glod: 0, ...val });
/** Det som är ritat på en yta: ingen kontur. */
export const ritat = (led, nat, farg, val = {}) => del(led, nat, farg, { kant: 0, ...val });
export const black = (led, nat) => ritat(led, nat, BLACK, { glod: 2 });

/** Halva siluetten [[radie, y] …] ur en path i bilden, `in` innanför kanten. */
export function profilUr(d, steg = 14, inn = LINJE / 2) {
  const p = bana(d, steg).map(([x, y]) => [Math.abs(50 - x), y]);
  return p.map(([r, y], i) => {
    const [r0, y0] = p[Math.max(0, i - 1)], [r1, y1] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(r1 - r0, y1 - y0) || 1;
    const andar = i === 0 || i === p.length - 1;
    return [andar ? 0 : Math.max(0, r - (inn * (y1 - y0)) / l), y + (andar ? (i ? -inn : inn) : (inn * (r1 - r0)) / l)];
  });
}
/** Standardkroppen, stdBody i art-style.js. */
export const STDKROPP = profilUr("M50 58.5 Q42 58.5 35 62 C29 82 29 104 50 104", 9);

/** Arm med rund hand. d = armens path i bilden, hand = [x, y]. */
export function arm(led, d, hand, farg, z = 11) {
  const p = bana(d, 4).map(([x, y], i, alla) => [x, y, z - (2 * i) / alla.length]);
  // Konturen ligger lite framåt: annars syns den inte där armen ligger mot magen, som den gör i bilden.
  return [del(led, ror(p, 4, { nu: 10, nv: 6 }), farg, { kant: 2.25, fram: 2 }), del(led, agg([...hand, z - 1.4], [4.4, 4.4, 4.4], 12, 8), farg, { kant: 2 })];
}

/**
 * Kort ben med fot. I bilden syns bara foten, så benet har en egen led (lagV, lagH) och växer fram först när foten
 * lämnar kroppen (figur.js).
 */
export function ben(led, x, farg, { benfarg = farg, y = 109, ry = 3.7 } = {}) {
  const ut = x < 50 ? 1 : -1;
  return [
    del(led.replace("ben", "lag"), ror([[x + 3 * ut, 98, -1], [x + 1.5 * ut, 102, 0], [x, 107, 1]], 4.5, { nu: 10, nv: 3 }), benfarg, { kant: 2.5 }),
    del(led, agg([x, y, 3], [6.5, ry, 9], 14, 8), farg),
  ];
}

/**
 * Ögonen på dagens plats: vita, lite kupiga, med pupill och glimt. Och de slutna ögonen, som visas när figuren blundar.
 */
export function ogon(yta) {
  const r = 6;
  return [-9, 9].flatMap((dx) => {
    const x = 50 + dx, y = 34, kupa = buckla(yta, x, y, r + 1.1, 1.8);
    const skiva = (cx, cy, rad) => fyll(oval(cx, cy, rad, rad, 20), [cx, cy], 3);
    return [
      black("ogon", pa(skiva(x, y, r + 1.1), kupa, 0.3)),
      ritat("ogon", pa(skiva(x, y, r - 1.1), kupa, 0.6), "#ffffff", { glod: 1 }),
      black("ogon", pa(skiva(x + 0.8, y + 0.9, 3.3), kupa, 0.85)),
      ritat("ogon", pa(skiva(x + 2.1, y - 1, 1.2), kupa, 1.1), "#ffffff", { glod: 1 }),
      black("blund", pa(streck(bana(`M${x - 5.5} 34 Q${x} 40 ${x + 5.5} 34`), TUNN + 0.3), yta, 0.5)),
    ];
  });
}

/** Rosiga kinder. palsen = färgen under, för kinderna är lite genomskinliga i bilden. */
export const kinder = (yta, y = 43, dx = 16) =>
  [-dx, dx].map((d) => ritat("huvud", pa(langsYtan(fyll(oval(50 + d, y, 5, 2.8, 18), [50 + d, y], 3), yta, 50 + d), yta, 0.9), KIND, { glod: 0.7 }));

/** Svans: ett rör som kan byta färg vid tipp (0–1), med taggig gräns som päls. */
export function svans(punkter, radie, farg, { tipp = 1, tippfarg = farg, tagg = 0, kant = LINJE, nu = 12, nv = 14 } = {}) {
  if (tipp === 1) return [del("svans", ror(punkter, radie, { nu, nv }), farg, { kant })];
  const n = Math.round(nv * tipp);
  return [
    del("svans", ror(punkter, radie, { nu, nv: n, till: tipp, tagg }), farg, { kant }),
    del("svans", ror(punkter, radie, { nu, nv: nv - n, fran: tipp, tagg }), tippfarg, { kant }),
  ];
}
