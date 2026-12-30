// ============================================================================
// Havshoppet (#970): Näckrosdammen – näckrosblad, grönt vatten, kväll, vass och
// eldflugor. Vad ett biom innehåller står i registret, index.js.
// ============================================================================

import { platt, skala, skivor, svgAv } from "./former.js";

const BLAD = 0x9ad662, RAND = 0x6fb04a, UNDER = 0x4d8a45, ROSA = 0xf890b7, LJUSROSA = 0xffc6da, GUL = 0xf7c948;
const VASS = 0x6f9b4e, KOLV = 0x8a6242, STRAND = 0x35584f, ELDFLUGA = 0xfff08a, MANE = 0xfff3dc;

/** Ett runt blad med ett jack in mot mitten, som ett riktigt näckrosblad. */
function blad(rx, rz, jack = 0.62) {
  const n = 14, halv = 0.2;
  const runt = Array.from({ length: n }, (_, i) => {
    const v = jack + halv + (i / (n - 1)) * (2 * Math.PI - 2 * halv);
    return [rx * Math.cos(v), rz * Math.sin(v)];
  });
  return [...runt, [rx * 0.5 * Math.cos(jack), rz * 0.5 * Math.sin(jack)]];
}
const nackrosblad = (kant) => [
  { kant: skala(kant, 0.8), botten: -0.6, topp: -0.12, farg: UNDER },
  { kant, botten: -0.12, topp: 0.04, farg: RAND },
  { kant: skala(kant, 0.9), botten: 0.04, topp: 0.1, farg: BLAD },
];
const BLOCK = nackrosblad(blad(0.95, 0.76)), PLATTFORM = nackrosblad(blad(2.85, 1.6, 0.9));

/** En näckros: två kransar av kronblad runt en gul mitt. */
function blomma(T, x, z, s) {
  const krans = (n, r, lut, farg, h) => Array.from({ length: n }, (_, i) => {
    const v = ((i + (n % 2) / 2) / n) * 2 * Math.PI;
    return { geo: new T.ConeGeometry(0.16 * s, h * s, 4), farg, pos: [x + r * s * Math.cos(v), 0.1 + 0.2 * s, z - r * s * Math.sin(v)], vrid: [0, v, -lut], skala: [0.6, 1, 1] };
  });
  return [...krans(8, 0.3, 1.1, ROSA, 0.6), ...krans(5, 0.14, 0.5, LJUSROSA, 0.55), { geo: new T.IcosahedronGeometry(0.12 * s, 0), farg: GUL, pos: [x, 0.1 + 0.28 * s, z] }];
}
function blommaPlatt(x, z, s) {
  const [mx, my] = platt(x, 0.1, z);
  const kronblad = (v, l, farg) => {
    const p = (r, dv) => [mx + r * s * Math.cos(v + dv), my - r * s * Math.sin(v + dv) * 0.8];
    return { form: [[mx, my], p(l * 0.6, 0.3), p(l, 0), p(l * 0.6, -0.3)], farg };
  };
  return [
    ...[0.1, 0.62, 1.14, 1.57, 2, 2.52, 3.04].map((v) => kronblad(v, 0.62, ROSA)),
    ...[0.8, 1.57, 2.34].map((v) => kronblad(v, 0.42, LJUSROSA)),
  ];
}

/** Strån i en vassrugge: [x, z, höjd, lutning]. */
const STRAN = [[-1.6, 0.3, 3.2, 0.12], [-1, -0.4, 4.4, 0.05], [-0.4, 0.5, 3.7, -0.04], [0.2, -0.2, 5, 0.02], [0.8, 0.4, 3.9, -0.08], [1.4, -0.3, 4.5, -0.05], [1.9, 0.2, 3, -0.16]];

const vass = (T, x, z, s) => STRAN.flatMap(([dx, dz, h, lut], i) => {
  const pos = (del) => [x + (dx - Math.sin(lut) * h * del) * s, h * del * s - 0.4, z + dz * s];
  return [
    { geo: new T.CylinderGeometry(0.05 * s, 0.12 * s, h * s, 4), farg: VASS, pos: pos(0.5), vrid: [0, 0, lut] },
    ...(i % 2 ? [{ geo: new T.CylinderGeometry(0.17 * s, 0.17 * s, 0.9 * s, 6), farg: KOLV, pos: pos(0.88), vrid: [0, 0, lut] }] : []),
  ];
});
const vassPlatt = (x, s) => STRAN.flatMap(([dx, , h, lut], i) => {
  const p = (del, ut) => [x + (dx - Math.sin(lut) * h * del + ut) * s, -h * del * s];
  return [
    { form: [p(0, -0.12), p(1, -0.03), p(1, 0.03), p(0, 0.12)], farg: VASS },
    ...(i % 2 ? [{ form: [p(0.78, -0.15), p(0.98, -0.15), p(0.98, 0.15), p(0.78, 0.15)], farg: KOLV }] : []),
  ];
});

const ELDFLUGOR = [[-12, 3.2, -22], [-9.5, 4.6, -27], [-6, 2.8, -24], [-3.6, 4, -30], [2.2, 3.1, -25], [5, 4.7, -29], [7.6, 2.7, -22], [10.4, 4.1, -26], [14.5, 3.3, -27], [-16, 4.4, -28]];

export const nackrosdammen = {
  id: "nackrosdammen",
  namn: "Näckrosdammen",
  himmel: 0x7f7fb8,
  vatten: 0x2c6a52,
  vag: "#4c8f6d",
  ljus: { himmel: 0xe4e0ff, vatten: 0x5b8a68, styrka: 2, sol: 0xffd0a6, solstyrka: 1.1 },
  block: (T) => skivor(T, BLOCK),
  o: (T) => [...skivor(T, PLATTFORM), ...blomma(T, 2.05, -0.1, 1.1), ...blomma(T, -2.15, 0.35, 0.8)],
  dekor: (T) => [
    ...[[-30, -52, 16], [4, -58, 20], [34, -54, 15]].map(([x, z, r]) => ({ geo: new T.IcosahedronGeometry(r, 1), farg: STRAND, pos: [x, -0.6, z], skala: [1.3, 0.2, 0.4] })),
    ...vass(T, -14, -24, 1), ...vass(T, -21, -30, 1.3), ...vass(T, 13, -25, 1.05), ...vass(T, 22, -32, 1.4), ...vass(T, -34, -40, 1.5), ...vass(T, 36, -42, 1.5),
    ...ELDFLUGOR.map((pos) => ({ geo: new T.OctahedronGeometry(0.16, 0), farg: ELDFLUGA, pos })),
    { geo: new T.IcosahedronGeometry(1.7, 2), farg: MANE, pos: [8.5, 7, -40] },
  ],
  plask: { farg: 0xd9f7d0, toner: [247, 185, 131, 196] },
  platt: {
    block: svgAv(BLOCK),
    o: svgAv([...PLATTFORM, ...blommaPlatt(2.05, -0.1, 1.1), ...blommaPlatt(-2.15, 0.35, 0.85)]),
    dekor: svgAv([
      { klot: [8, 8, 0], radie: [1.7, 1.7, 1.7], farg: MANE },
      ...[[-24, 17, 2.4], [6, 20, 3], [30, 15, 2.2]].map(([x, b, h]) => ({ form: [[x - b, 0], [x - b * 0.6, -h * 0.75], [x, -h], [x + b * 0.6, -h * 0.75], [x + b, 0]], farg: STRAND })),
      ...vassPlatt(-19, 1.2), ...vassPlatt(-28, 1.4), ...vassPlatt(18, 1.2), ...vassPlatt(28, 1.5),
      ...ELDFLUGOR.map(([x, y]) => ({ klot: [x * 1.3, y * 1.3, 0], radie: [0.2, 0.2, 0.2], farg: ELDFLUGA })),
    ], false),
  },
};
