// ============================================================================
// Havshoppet (#968): Ishavet – isflak, mörkblått vatten och isberg.
// Vad ett biom innehåller står i registret, index.js.
// ============================================================================

import { platt, skala, skivor, skum, skumPlatt, svgAv } from "./former.js";

const SNO = 0xf6fbff, IS = 0x9fd2ea, DJUP_IS = 0x6fb0d4;

const FLAK = [[-0.94, -0.18], [-0.62, -0.68], [0.12, -0.75], [0.76, -0.6], [0.95, 0.06], [0.7, 0.64], [-0.1, 0.75], [-0.74, 0.58]];
const PLATTFORM = [[-2.8, -0.2], [-2.1, -1.15], [-0.5, -1.45], [1.3, -1.35], [2.6, -0.75], [2.85, 0.35], [1.9, 1.3], [0.1, 1.6], [-1.9, 1.35]];

const isflak = (kant) => [
  { kant: skala(kant, 0.96), botten: -0.6, topp: -0.14, farg: DJUP_IS },
  { kant, botten: -0.14, topp: 0, farg: IS },
  { kant: skala(kant, 0.95), botten: 0, topp: 0.1, farg: SNO },
];

/** Isbergets toppar: [x, z, radie, höjd, vridning]. */
const TOPPAR = [[0, -0.05, 1.3, 2.9, 0.3], [1, 0.2, 0.85, 1.6, 1.1], [-0.95, 0.3, 0.8, 1.2, 0.7]];
const UNDER = 0.3; // så djupt går foten
const SNOGRANS = 0.52;
const SKUM = [2, 1.65, 0xd8eefa, 0x5b9cc9];

const kon = (T, r, h, farg, x, y, z, vrid) => ({ geo: new T.ConeGeometry(r, h, 5, 1, true), farg, pos: [x, y + h / 2, z], vrid: [0, vrid, 0] });
const isberg = (T) => TOPPAR.flatMap(([x, z, r, h, vrid]) => [
  kon(T, r, h + UNDER, IS, x, -UNDER, z, vrid),
  kon(T, r * (SNOGRANS + 0.02), (h + UNDER) * SNOGRANS, SNO, x, h - (h + UNDER) * SNOGRANS + 0.03, z, vrid),
]);

/** Sidan mot solen är ljusare, som i 3D. */
const isbergPlatt = TOPPAR.flatMap(([x, z, r, h]) => {
  const topp = platt(x, h, z), fot = platt(x, 0, z + r * 0.75);
  const del = (k) => [topp, [topp[0] - r * k, topp[1] + (fot[1] - topp[1]) * k * 0.86], [topp[0] + r * 0.2 * k, topp[1] + (fot[1] - topp[1]) * k], [topp[0] + r * k, topp[1] + (fot[1] - topp[1]) * k * 0.86]];
  const skugga = (k) => { const [a, , c, d] = del(k); return [a, c, d]; };
  return [{ form: del(1), farg: IS }, { form: skugga(1), farg: DJUP_IS }, { form: del(SNOGRANS), farg: SNO }, { form: skugga(SNOGRANS), farg: 0xd6e9f5 }];
});

export const ishavet = {
  id: "ishavet",
  namn: "Ishavet",
  himmel: 0xcfe8f5,
  vatten: 0x2b6c9e,
  vag: "#4a8dbd",
  block: (T) => skivor(T, isflak(FLAK)),
  o: (T) => [
    ...skivor(T, isflak(PLATTFORM)),
    { geo: new T.IcosahedronGeometry(0.55, 0), farg: SNO, pos: [2.05, 0.1, 0.1], skala: [1, 0.7, 0.8] },
    { geo: new T.IcosahedronGeometry(0.38, 0), farg: IS, pos: [-2.2, 0.1, 0.35], skala: [1, 0.8, 0.9] },
  ],
  sak: (T) => [...skum(T, ...SKUM), ...isberg(T)],
  plask: { farg: 0xeaf7ff, toner: [300, 210, 150, 240] },
  platt: {
    block: svgAv(isflak(FLAK)),
    o: svgAv([
      ...isflak(PLATTFORM),
      { klot: [2.05, 0.2, 0.1], radie: [0.5, 0.3, 0.4], farg: SNO },
      { klot: [-2.2, 0.2, 0.35], radie: [0.34, 0.24, 0.3], farg: IS },
    ]),
    sak: svgAv([...skumPlatt(...SKUM), ...isbergPlatt], false),
  },
};
