// ============================================================================
// Figurerna i 3D (#1032): delarna som figurer och plagg byggs av: leder, armar, ben, ögon, kinder och svans.
//
// Ett recept svarar med en lista av delar. Varje del är { led, nat, farg, kant, glod, genom, fram }:
//   led    vilken led delen följer, eller y → [[led, vikt] …] när ytan ska böja sig
//   kant   konturens tjocklek, 0 = ingen. fram = hur långt framåt konturen är flyttad
//   glod   0–1 = hur mycket delen lyser själv (1 = ögonvitan), 2 = bläck, lika mörkt i allt ljus
//   genom  0–1 = genomskinlig, så här mycket färg är kvar. Alltid utan kontur: den hade synts genom delen
//
// Bildens streck är 3 brett med mitten på formens kant. Kroppen görs därför 1,5 mindre än bildens form och
// konturen går 1,5 utanför, så att figuren får samma mått som bilden.
// ============================================================================

import { O } from "../art-style.js";
import { bana, buckla, fyll, langsYtan, oval, pa, streck } from "./bildform.js";
import { agg, radieVid, ror, rutnat, slinga, utat } from "./nat.js";

/** 1 meter = 80 av bildens mått: bilden är 120 hög och figuren i rummen 1,5 meter (HOJD i tre/figur.js). */
export const PER_METER = 80;
export const BLACK = O;
export const LINJE = 3; // LINE i art-style.js
export const TUNN = 2.2; // THIN
const KIND = "#FFB1B8";

/**
 * Lederna: förälder och vridpunkt i bildens mått. Ett recept får flytta dem (matt.leder i fasten.js).
 * rygg är det som sitter på ryggen, ryggV och ryggH vingarna, ryggN det som hänger fritt nertill.
 * ryggF är det som håller fast en mantel i halsen. Det syns inte i sängen, där manteln ligger under figuren. ryggL syns bara där.
 * handV och handH sitter i handen och hålls upprätta när armen svänger, så att en ballong pekar uppåt.
 */
export const LEDER = {
  rot: { i: null, vid: [50, 116, 0] },
  bal: { i: "rot", vid: [50, 100, 0] },
  huvud: { i: "bal", vid: [50, 57, 0] },
  ogon: { i: "huvud", vid: [50, 34, 12] },
  blund: { i: "huvud", vid: [50, 35, 12] },
  armV: { i: "bal", vid: [35, 66, 0] },
  armH: { i: "bal", vid: [65, 66, 0] },
  handV: { i: "armV", vid: [27, 81, 1.5] },
  handH: { i: "armH", vid: [80, 77, 1.5] },
  benV: { i: "rot", vid: [43, 98, -1] },
  benH: { i: "rot", vid: [57, 98, -1] },
  lagV: { i: "benV", vid: [43, 98, -1] },
  lagH: { i: "benH", vid: [57, 98, -1] },
  svans: { i: "bal", vid: [50, 92, -13] },
  rygg: { i: "bal", vid: [50, 62, -13] },
  ryggV: { i: "rygg", vid: [49, 62, -13] },
  ryggH: { i: "rygg", vid: [51, 62, -13] },
  ryggN: { i: "rygg", vid: [50, 62, -13] },
  ryggF: { i: "rygg", vid: [50, 60, -6] },
  ryggL: { i: "rygg", vid: [50, 55, -13] },
};

export const del = (led, nat, farg, val = {}) => ({ led, nat, farg, kant: LINJE, glod: 0, ...val });
/** Det som är ritat på en yta: ingen kontur. */
export const ritat = (led, nat, farg, val = {}) => del(led, nat, farg, { kant: 0, ...val });
export const black = (led, nat) => ritat(led, nat, BLACK, { glod: 2 });
/** Genomskinligt, till exempel ett glas i glasögonen. styrka = hur mycket färg som är kvar. */
export const glas = (led, nat, farg, styrka = 0.5, val = {}) => ritat(led, nat, farg, { genom: styrka, ...val });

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

/** Så mycket längre fram än axeln handen är. */
export const HANDFRAM = 1.5;
/**
 * Arm med rund hand. Axeln sitter vid kroppens sida, mitt i djupet. d = armens path framifrån, hand = [x, y]. z = axelns
 * djup, 0 = mitt i kroppen: samma tal i matt.leder, och z + HANDFRAM i matt.hand. Resten är för den som inte har
 * standardarmar: tjock och nave = radier, nave 0 = ingen hand.
 */
export function arm(led, d, hand, farg, z = 0, { tjock = 4, nave = 4.4, handfarg = farg, handkant = 2 } = {}) {
  const p = bana(d, 4).map(([x, y], i, alla) => [x, y, z + (HANDFRAM * i) / (alla.length - 1)]);
  return [
    del(led, ror(p, tjock, { nu: 10, nv: 6 }), farg, { kant: 2.25 }),
    ...(nave ? [del(led, agg([...hand, z + HANDFRAM], [nave, nave, nave], 12, 8), handfarg, { kant: handkant })] : []),
  ];
}
/** Standardkroppens båda armar, limb i art-style.js. Axlarna är 2 längre ut än i bilden. ner = längre ner på kroppen. */
export const armar = (farg, { ner = 0, z = 0, handfarg = farg } = {}) => [
  ...arm("armV", `M35 ${66 + ner} Q28.5 ${71 + ner} 27 ${80 + ner}`, [27, 81 + ner], farg, z, { handfarg }),
  ...arm("armH", `M65 ${66 + ner} Q76 ${67.5 + ner} 79 ${75 + ner}`, [80, 77 + ner], farg, z, { handfarg }),
];

/**
 * Båda benen med fötter. I bilden syns bara foten, så benet har en egen led (lagV, lagH) och växer fram först när
 * foten lämnar kroppen (skelett.js). fot = matt.fot i fasten.js. form(led, fx) = fotens delar när den inte är oval.
 */
export function benen({ x, y, z, r }, farg, benfarg = farg, { tjock = 4, kant = 2.5, form = (led, fx) => [del(led, agg([fx, y, z], r, 14, 8), farg)] } = {}) {
  return [["V", 1], ["H", -1]].flatMap(([sida, inat]) => {
    const fx = 50 - inat * x;
    return [
      del(`lag${sida}`, ror([[fx + 3 * inat, 98, -1], [fx + 1.5 * inat, 102, 0], [fx, 105.5, 1]], tjock, { nu: 10, nv: 3 }), benfarg, { kant }),
      ...form(`ben${sida}`, fx),
    ];
  });
}

/**
 * Vinge som en arm, ur bildens löv. ut och inn = lövets två kanter till vänster i bilden, från axeln till spetsen.
 * dir = −1 vänster, 1 höger. kropp = { profil, djup }: vingen ligger utanpå kroppen och går så långt runt den (bred) att
 * den syns som ett löv också framifrån. Ett streck följer vingens kant, så att konturen är hel från alla håll.
 */
export function vingarm(led, dir, ut, inn, farg, { profil, djup: platt }, bred = 10) {
  const kroppen = (y, z) => { const r = radieVid(profil, y); return r * Math.sqrt(Math.max(0, 1 - (z / (r * platt)) ** 2)); };
  const a0 = bana(ut, 10), b0 = bana(inn, 10), NV = a0.length - 1;
  const djup = (j) => (j === 0 || j === NV ? 0 : bred * Math.sin(Math.PI * (0.16 + (0.84 * j) / NV)) ** 0.8);
  const nat = rutnat(12, NV, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, c = Math.cos(a), [x0, y0] = a0[j], [x1, y1] = b0[j];
    if (!djup(j)) { const y = y0 + (y1 - y0) * 0.3; return [50 + dir * (kroppen(y, 0) - 1), y, 0]; } // spetsarna sitter i kroppen
    // Kanten ligger tätt mot kroppen och mitten buktar ut till bildens ytterkant. Insidan följer kroppen.
    const y = (y0 + y1) / 2 + ((y1 - y0) / 2) * c, z = djup(j) * Math.sin(a), bukt = Math.max(1, 48.7 - x0 - kroppen(y, 0));
    return [50 + dir * (kroppen(y, z) + (c > 0.1 ? 0.3 : 0.6 + bukt * Math.max(0, -c) ** 0.7)), y, z];
  });
  // Strecket ligger på kroppen precis utanför kanten, där vingens egen kontur annars sticker fram ojämnt.
  const kant = [3, 9].flatMap((i) => a0.map((_, k) => nat.pos[(i === 3 ? k : NV - k) * 13 + i]).slice(0, -1));
  const runt = kant.map(([, y, z], k) => {
    const [, y0, z0] = kant.at(k - 1), [, y1, z1] = kant[(k + 1) % kant.length], l = Math.hypot(y1 - y0, z1 - z0), [ny, nz] = [y - (1.4 * (z1 - z0)) / l, z + (1.4 * (y1 - y0)) / l];
    return [50 + dir * (kroppen(ny, nz) + 0.8), ny, nz];
  });
  return [del(led, utat(nat), farg, { glod: 0.6 }), black(led, slinga([...runt, runt[0]], 1.5))];
}

/** Ögonen när receptet inte säger något annat: eyes() i art-style.js. */
export const OGON = { y: 34, dx: 9, r: 6 };

/**
 * Ögonen på dagens plats: vita, lite kupiga, med pupill och glimt. Och de slutna ögonen, som visas när figuren blundar.
 * Andra mått än OGON skrivs också i matt (ogon i skapaMatt), så att ögonen blinkar runt sin egen mitt.
 */
export function ogon(yta, { y, dx: ut, r } = OGON) {
  return [-ut, ut].flatMap((dx) => {
    const x = 50 + dx, kupa = buckla(yta, x, y, r + 1.1, 1.8);
    const skiva = (cx, cy, rad) => fyll(oval(cx, cy, rad, rad, 20), [cx, cy], 3);
    return [
      black("ogon", pa(skiva(x, y, r + 1.1), kupa, 0.3)),
      ritat("ogon", pa(skiva(x, y, r - 1.1), kupa, 0.6), "#ffffff", { glod: 1 }),
      black("ogon", pa(skiva(x + 0.8, y + 0.9, r * 0.55), kupa, 0.85)),
      ritat("ogon", pa(skiva(x + 2.1, y - 1, r * 0.2), kupa, 1.1), "#ffffff", { glod: 1 }),
      black("blund", pa(streck(bana(`M${x - r + 0.5} ${y} Q${x} ${y + r} ${x + r - 0.5} ${y}`), TUNN + 0.3), yta, 0.5)),
    ];
  });
}

/** Rosiga kinder. palsen = färgen under, för kinderna är lite genomskinliga i bilden. */
export const kinder = (yta, y = 43, dx = 16) =>
  [-dx, dx].map((d) => ritat("huvud", pa(langsYtan(fyll(oval(50 + d, y, 5, 2.8, 18), [50 + d, y], 3), yta, 50 + d), yta, 0.9), KIND, { glod: 0.7 }));

/**
 * Svans: ett rör som kan byta färg vid tipp (0–1), med taggig gräns som päls. De två färgerna ligger utanpå ett helt rör, så att
 * konturen är ett enda skal utan skarv.
 */
export function svans(punkter, radie, farg, { tipp = 1, tippfarg = farg, tagg = 0, kant = LINJE, nu = 12, nv = 14 } = {}) {
  if (tipp === 1) return [del("svans", ror(punkter, radie, { nu, nv }), farg, { kant })];
  const n = Math.round(nv * tipp), r = typeof radie === "function" ? radie : () => radie;
  return [
    del("svans", ror(punkter, (t) => r(t) - 1, { nu, nv }), farg, { kant: kant + 1 }),
    ritat("svans", ror(punkter, radie, { nu, nv: n, till: tipp, tagg }), farg),
    ritat("svans", ror(punkter, radie, { nu, nv: nv - n, fran: tipp, tagg }), tippfarg),
  ];
}
