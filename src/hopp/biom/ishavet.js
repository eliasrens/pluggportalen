// ============================================================================
// Havshoppet (#968): Ishavet – isflak, mörkblått vatten och isberg långt bort.
// Vad ett biom innehåller står i registret, index.js.
// ============================================================================

import { skala, skivor, svgAv } from "./former.js";

const SNO = 0xf6fbff, IS = 0x9fd2ea, DJUP_IS = 0x6fb0d4;

const FLAK = [[-0.94, -0.18], [-0.62, -0.68], [0.12, -0.75], [0.76, -0.6], [0.95, 0.06], [0.7, 0.64], [-0.1, 0.75], [-0.74, 0.58]];
const PLATTFORM = [[-2.8, -0.2], [-2.1, -1.15], [-0.5, -1.45], [1.3, -1.35], [2.6, -0.75], [2.85, 0.35], [1.9, 1.3], [0.1, 1.6], [-1.9, 1.35]];

const isflak = (kant) => [
  { kant: skala(kant, 0.96), botten: -0.6, topp: -0.14, farg: DJUP_IS },
  { kant, botten: -0.14, topp: 0, farg: IS },
  { kant: skala(kant, 0.95), botten: 0, topp: 0.1, farg: SNO },
];

/** Ett isbergs toppar: [x, z, radie, höjd, vridning]. */
const TOPPAR = [[0, 0, 2.4, 4.4, 0.3], [1.9, 0.5, 1.6, 2.6, 1.1], [-1.8, 0.7, 1.5, 2, 0.7]];

const isberg = (T, x, z, s) => TOPPAR.flatMap(([dx, dz, r, h, vrid]) => [
  { geo: new T.ConeGeometry(r * s, h * s, 5), farg: IS, pos: [x + dx * s, (h * s) / 2 - 0.6, z + dz * s], vrid: [0, vrid, 0] },
  { geo: new T.ConeGeometry(r * s * 0.52, h * s * 0.52, 5), farg: SNO, pos: [x + dx * s, h * s * 0.745 - 0.6, z + dz * s], vrid: [0, vrid, 0] },
]);

const isbergPlatt = (x, s) => TOPPAR.flatMap(([dx, , r, h]) => {
  const topp = (k) => [[x + (dx - r * k) * s, -h * s * (1 - k)], [x + dx * s, -h * s], [x + (dx + r * k) * s, -h * s * (1 - k)]];
  return [{ form: topp(1), farg: IS }, { form: topp(0.5), farg: SNO }];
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
  dekor: (T) => [
    ...isberg(T, -15, -30, 1.3), ...isberg(T, 13, -36, 1.7), ...isberg(T, -34, -46, 2.1),
    ...isberg(T, 36, -44, 1.6), ...isberg(T, -2, -54, 1.5),
  ],
  plask: { farg: 0xeaf7ff, toner: [300, 210, 150, 240] },
  platt: {
    block: svgAv(isflak(FLAK)),
    o: svgAv([
      ...isflak(PLATTFORM),
      { klot: [2.05, 0.2, 0.1], radie: [0.5, 0.3, 0.4], farg: SNO },
      { klot: [-2.2, 0.2, 0.35], radie: [0.34, 0.24, 0.3], farg: IS },
    ]),
    dekor: svgAv([...isbergPlatt(-17, 1.3), ...isbergPlatt(12, 1.6), ...isbergPlatt(-31, 1.7), ...isbergPlatt(32, 1.4)], false),
  },
};
