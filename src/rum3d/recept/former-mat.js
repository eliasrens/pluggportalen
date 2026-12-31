// ============================================================================
// Rummet i 3D (#1015): formerna till maten. Ren data, byggd av delarna i delar.js. Alla ger en lista med delar.
//
//   fat(r)                         tallrik med blå kant. Maten står på höjden FAT
//   skal({ r, bas, y, h, djup, farg, inre })   ihålig skål eller gryta: radie upptill och nertill, underkant, höjd,
//                                  hur djupt den är urgröpt, och färgen på insidan
//   sektor(r, h, farg, pos, kvar)  rund platta där `kvar` fjärdedelar finns kvar (4 = hel). Snittytorna är öppna
//   snitt(r, [[y, h, farg], …], kvar, topp)    snittytorna till en sektor, i lager, och mörka linjer på höjden `topp`
//   ring(r, tjock, farg, pos, kvar)            liggande ring
//   solfjader(r, tjock, farg, pos)             stående halvcirkel med den raka sidan uppåt
//   smulor(kvar, y)                            två till för varje tugga
// ============================================================================

import { INK, cyl, lada } from "./delar.js";
import { bojtRor, lutad, ror } from "./former-hem.js";

export const VIT = "#ffffff";
export const KANT = "#dce7f2";
/** Konturen på maten: tunnare än på möblerna, som i shoppens bilder. */
export const TUNN = 0.008;
/** Så högt upp är fatets ovansida. */
export const FAT = 0.03;

const KVART = Math.PI / 2;
/** Fjärdedelarna äts i samma ordning som i shoppens bild: fram till höger, fram till vänster, bak till höger. */
const START = { 4: 0, 3: 1, 2: 1, 1: 2 };
const UT = 1.0005; // `skala` som vänder en form ut och in: då syns den bara inifrån

export const fat = (r) => [
  cyl([r, r * 0.9, 0.022], KANT, [0, 0.011, 0], { sidor: 28, kant: 0.01 }),
  cyl([r * 0.96, r * 0.96, 0.005], VIT, [0, 0.022, 0], { sidor: 28, kant: 0 }),
  cyl([r * 0.74, r * 0.74, 0.005], "#c6d6e8", [0, 0.0245, 0], { sidor: 28, kant: 0 }),
  cyl([r * 0.66, r * 0.66, 0.005], VIT, [0, FAT - 0.0025, 0], { sidor: 28, kant: 0 }),
];

const utochin = (matt, farg, pos) => cyl(matt, farg, pos, { sidor: 28, kant: 0, skala: [-UT, 1, 1] });

export function skal({ r, bas, y, h, djup, farg, inre, tjock = 0.012, kant = 0.011 }) {
  const n = 28, golv = y + h - djup, rg = r - ((r - bas) * djup) / h; // rg = radien där urgröpningen börjar
  const ut = Math.atan((r - rg) / djup), mitt = ((r + rg) / 2) * Math.cos(Math.PI / n) - tjock / 2;
  return [
    utochin([r + kant, bas + kant, h + 2 * kant], INK, [0, y + h / 2, 0]),
    cyl([rg, bas, h - djup], farg, [0, y + (h - djup) / 2, 0], { sidor: n, kant: 0 }),
    ...Array.from({ length: n }, (_, i) => ((i + 0.5) * 2 * Math.PI) / n).map((v) =>
      lada([2 * r * Math.tan(Math.PI / n), djup / Math.cos(ut), tjock], farg, [Math.sin(v) * mitt, golv + djup / 2, Math.cos(v) * mitt],
        { runda: 0, kant: 0, vrid: lutad(v, ut) })),
    utochin([r - tjock - 0.002, rg - tjock - 0.002, djup - 0.006], inre, [0, golv + djup / 2, 0]),
    cyl([rg - tjock, rg - tjock, 0.006], inre, [0, golv + 0.003, 0], { sidor: n, kant: 0 }),
  ];
}

/** Måtten efter höjden går vidare till CylinderGeometry: antal sidor, antal lager, öppen, första vinkeln och bågen. */
export const sektor = (r, h, farg, pos, kvar, val = {}) =>
  cyl(kvar === 4 ? [r, r, h] : [r, r, h, 6 * kvar, 1, false, START[kvar] * KVART, kvar * KVART], farg, pos, { sidor: 24, kant: 0, ...val });

export function snitt(r, lager, kvar, topp) {
  if (kvar === 4) return [];
  const langd = (i) => r * (i ? 0.975 : 1); // lagren slutar strax innanför kanten
  const botten = lager[0][0] - lager[0][1] / 2;
  return [
    ...[START[kvar], START[kvar] + kvar].map((q) => q * KVART).flatMap((v) => {
      const [x, z] = [Math.sin(v), Math.cos(v)];
      return [
        ...lager.map(([y, h, farg], i) => lada([langd(i), h, 0.006 + i * 0.004], farg, [(x * langd(i)) / 2, y, (z * langd(i)) / 2],
          { runda: 0, kant: 0, vrid: [0, v - KVART, 0] })),
        ror([0, topp, 0], [x * r, topp, z * r], 0.005, INK, { sidor: 6, kant: 0 }),
      ];
    }),
    ...(kvar === 2 ? [] : [ror([0, botten, 0], [0, topp, 0], 0.006, INK, { sidor: 6, kant: 0 })]), // halva: snittet är rakt, utan hörn i mitten
  ];
}

export const ring = (r, tjock, farg, [x, y, z], kvar = 4, val = {}) => {
  const antal = 5 * kvar, slut = kvar === 4 ? 2 : 1; // hel: den sista biten ligger över den första, så att skarven inte syns
  return bojtRor(Array.from({ length: antal + slut }, (_, i) => START[kvar] * KVART + (i * kvar * KVART) / antal)
    .map((v) => [x + Math.sin(v) * r, y, z + Math.cos(v) * r]), tjock, farg, { sidor: 8, kant: 0, ...val });
};

const BITAR = 8;
/** Smala trekanter med spetsen i mitten. */
export const solfjader = (r, tjock, farg, [x, y, z], val = {}) => Array.from({ length: BITAR }, (_, i) => {
  const v = Math.PI + ((i + 0.5) * Math.PI) / BITAR, langs = (r * Math.cos(KVART / BITAR)) / 1.5;
  return cyl([1, 1, tjock], farg, [x + Math.cos(v) * langs, y + Math.sin(v) * langs, z],
    { sidor: 3, vrid: [KVART, v - KVART, 0], skala: [(r * Math.sin(KVART / BITAR)) / 0.866, 1, langs], kant: 0, ...val });
});

const SMULOR = [[0.15, 0.1], [0.07, 0.17], [-0.04, 0.175], [0.12, 0.145], [-0.1, 0.15], [0.015, 0.155]];
export const smulor = (kvar, y = FAT) => SMULOR.slice(0, (4 - kvar) * 2).map(([x, z]) =>
  cyl([0.009, 0.012, 0.012], "#c98a4b", [x, y + 0.004, z], { sidor: 7, kant: 0 }));
