// ============================================================================
// Havshoppet (#968): Ishavet – isflak, mörkblått vatten och isberg långt bort.
// Ett biom är bara data: färger, former (delar till slaIhop i tre/geometri.js) och
// plaskets ljud. Reglerna och rörelsen är gemensamma. Se registret i index.js.
//
//   block  ryms i 2 × 1,6 (BLOCK_BREDD × BLOCK_DJUP) med ovansidan på 0,1
//   o      startplattformen och ön efter tio rätt, ryms i 6 × 3,4 med ovansidan på 0,1
//   dekor  står långt bort, försvinner på nivå Låg. [x, z] räknas från kamerans mål
// ============================================================================

import { skala, skiva } from "./former.js";

const SNO = 0xf6fbff, IS = 0x9fd2ea, DJUP_IS = 0x6fb0d4;

const FLAK = [[-0.94, -0.18], [-0.62, -0.68], [0.12, -0.75], [0.76, -0.6], [0.95, 0.06], [0.7, 0.64], [-0.1, 0.75], [-0.74, 0.58]];
const PLATTFORM = [[-2.8, -0.2], [-2.1, -1.15], [-0.5, -1.45], [1.3, -1.35], [2.6, -0.75], [2.85, 0.35], [1.9, 1.3], [0.1, 1.6], [-1.9, 1.35]];

function isflak(T, kant) {
  return [
    { geo: skiva(T, skala(kant, 0.96), -0.6, -0.14), farg: DJUP_IS },
    { geo: skiva(T, kant, -0.14, 0), farg: IS },
    { geo: skiva(T, skala(kant, 0.95), 0, 0.1), farg: SNO },
  ];
}

/** Ett isberg: några kantiga toppar i samma klump. */
function isberg(T, x, z, s) {
  const topp = (dx, dz, r, h, vrid) => [
    { geo: new T.ConeGeometry(r * s, h * s, 5), farg: IS, pos: [x + dx * s, (h * s) / 2 - 0.6, z + dz * s], vrid: [0, vrid, 0] },
    { geo: new T.ConeGeometry(r * s * 0.52, h * s * 0.52, 5), farg: SNO, pos: [x + dx * s, h * s * 0.745 - 0.6, z + dz * s], vrid: [0, vrid, 0] },
  ];
  return [...topp(0, 0, 2.4, 4.4, 0.3), ...topp(1.9, 0.5, 1.6, 2.6, 1.1), ...topp(-1.8, 0.7, 1.5, 2, 0.7)];
}

export const ishavet = {
  id: "ishavet",
  namn: "Ishavet",
  himmel: 0xcfe8f5,
  vatten: 0x2b6c9e,
  vag: "#4a8dbd",
  block: (T) => isflak(T, FLAK),
  o: (T) => [
    ...isflak(T, PLATTFORM),
    { geo: new T.IcosahedronGeometry(0.55, 0), farg: SNO, pos: [2.05, 0.1, 0.1], skala: [1, 0.7, 0.8] },
    { geo: new T.IcosahedronGeometry(0.38, 0), farg: IS, pos: [-2.2, 0.1, 0.35], skala: [1, 0.8, 0.9] },
  ],
  dekor: (T) => [
    ...isberg(T, -15, -30, 1.3), ...isberg(T, 13, -36, 1.7), ...isberg(T, -34, -46, 2.1),
    ...isberg(T, 36, -44, 1.6), ...isberg(T, -2, -54, 1.5),
  ],
  plask: { farg: 0xeaf7ff, toner: [300, 210, 150, 240] },
};
