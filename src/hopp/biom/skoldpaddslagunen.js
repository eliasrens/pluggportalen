// ============================================================================
// Havshoppet (#970): Sköldpaddslagunen – sköldpaddsryggar, turkost vatten, sol och
// palmöar långt bort. Sköldpaddan tittar upp när eleven landar och dyker med huvudet
// före vid fel svar. Vad ett biom innehåller står i registret, index.js.
// ============================================================================

import { platt, rundel, skala, skivor, svgAv } from "./former.js";

const SKAL = 0xc48c5c, SKAL_KANT = 0x8a6242, SKAL_TOPP = 0xdcb27c, HUD = 0x8fd06f, OGA = 0x3b3350;
const SAND = 0xf7e2ae, SAND_KANT = 0xe3c283, STAM = 0x9a6b43, BLAD = 0x4fae5c, SOL = 0xffd95a;

const HALL = 0.5; // huvudet pekar snett framåt mot kameran, radianer från höger
const mot = (r, vinkel, y) => [r * Math.cos(vinkel), y, r * Math.sin(vinkel)];

const atta = (r, rz = r * 0.8) => Array.from({ length: 8 }, (_, i) => {
  const v = ((i + 0.5) / 8) * 2 * Math.PI;
  return [r * Math.cos(v), rz * Math.sin(v)];
});
const FENOR = [HALL + 0.95, HALL - 0.95, HALL + Math.PI + 0.7, HALL + Math.PI - 0.7].map((v) => {
  const [x, y, z] = mot(0.72, v, -0.25);
  return [x, y, z * 0.82];
});
const FENA = [0.24, 0.08, 0.17];
const LED = mot(0.72, HALL, -0.12), HUVUD = mot(0.93, HALL, -0.04), HUVUD_R = 0.17;
const OGON = [-0.5, 0.5].map((v) => {
  const [x, y, z] = mot(0.15, HALL + v, 0.09);
  return [HUVUD[0] + x, HUVUD[1] + y, HUVUD[2] + z];
});

const O = [[-2.85, 0.1], [-2.3, -0.95], [-0.9, -1.45], [0.9, -1.4], [2.3, -1], [2.9, 0], [2.2, 1.1], [0.6, 1.55], [-1.2, 1.5], [-2.4, 0.95]];
const sando = [
  { kant: O, botten: -0.6, topp: -0.08, farg: SAND_KANT },
  { kant: skala(O, 0.92), botten: -0.08, topp: 0.1, farg: SAND },
];
const STENAR = [
  { klot: [2.05, 0.16, 0.1], radie: [0.42, 0.34, 0.36], farg: STAM },   // en kokosnöt
  { klot: [-2.15, 0.14, 0.35], radie: [0.36, 0.2, 0.3], farg: 0xf49e4c }, // en snäcka
];

/** En palmö: sandkulle, böjd stam och hängande blad. */
function palmo(T, x, z, s) {
  const p = (dx, y, dz = 0) => [x + dx * s, y * s - 0.5, z + dz * s];
  const blad = Array.from({ length: 7 }, (_, i) => {
    const v = (i / 7) * 2 * Math.PI;
    return { geo: new T.ConeGeometry(0.42 * s, 2.5 * s, 4), farg: BLAD, pos: p(0.9 + 1.05 * Math.cos(v), 4.35, -1.05 * Math.sin(v)), vrid: [0, v, -1.95], skala: [0.45, 1, 1] };
  });
  return [
    { geo: new T.IcosahedronGeometry(3.4 * s, 1), farg: SAND, pos: p(0, 0), skala: [1, 0.24, 0.6] },
    ...[0, 1, 2].map((i) => ({ geo: new T.CylinderGeometry((0.2 - i * 0.03) * s, (0.24 - i * 0.03) * s, 1.6 * s, 6), farg: STAM, pos: p(0.1 + i * 0.32, 1.2 + i * 1.35), vrid: [0, 0, -0.16 - i * 0.08] })),
    ...blad,
  ];
}

function palmoPlatt(x, s) {
  const p = (dx, y) => [x + dx * s, -y * s];
  const blad = [[-2.2, 3.7], [-1.7, 4.9], [0.9, 5.5], [3.4, 4.9], [4, 3.7]].map(([dx, y]) => (
    { form: [p(0.9, 4.75), p((dx + 0.9) / 2, (y + 5.3) / 2), p(dx, y), p((dx + 0.9) / 2, (y + 4.4) / 2)], farg: BLAD }));
  return [
    { form: [p(-3.4, 0), p(-2.2, 0.55), p(0, 0.8), p(2.2, 0.55), p(3.4, 0)], farg: SAND },
    { form: [p(-0.2, 0.6), p(0.2, 0.6), p(0.75, 3), p(1.05, 4.7), p(0.75, 4.7), p(0.45, 3)], farg: STAM },
    ...blad,
  ];
}

export const skoldpaddslagunen = {
  id: "skoldpaddslagunen",
  namn: "Sköldpaddslagunen",
  himmel: 0xbdeaf7,
  vatten: 0x22a6b3,
  vag: "#62cdd3",
  block: (T) => [
    { geo: new T.CylinderGeometry(0.92, 0.92, 0.1, 8), farg: SKAL_KANT, pos: [0, -0.27, 0], vrid: [0, Math.PI / 8, 0], skala: [1, 1, 0.8] },
    { geo: new T.CylinderGeometry(0.6, 0.87, 0.28, 8), farg: SKAL, pos: [0, -0.08, 0], vrid: [0, Math.PI / 8, 0], skala: [1, 1, 0.8] },
    { geo: new T.CylinderGeometry(0.54, 0.6, 0.04, 8), farg: SKAL_TOPP, pos: [0, 0.08, 0], vrid: [0, Math.PI / 8, 0], skala: [1, 1, 0.8] },
    ...FENOR.map((pos) => ({ geo: new T.IcosahedronGeometry(1, 0), farg: HUD, pos, skala: FENA })),
  ],
  rorlig: {
    delar: (T) => [
      { geo: new T.IcosahedronGeometry(HUVUD_R, 1), farg: HUD, pos: HUVUD },
      ...OGON.map((pos) => ({ geo: new T.IcosahedronGeometry(0.045, 0), farg: OGA, pos })),
    ],
    led: LED,
    axel: [-Math.sin(HALL), 0, Math.cos(HALL)],
    vinkel: 0.9,
  },
  dyk: -0.7,
  o: (T) => [...skivor(T, sando), ...STENAR.map(({ klot, radie, farg }) => ({ geo: new T.IcosahedronGeometry(1, 0), farg, pos: klot, skala: radie }))],
  dekor: (T) => [
    ...palmo(T, -15, -32, 1.25), ...palmo(T, 17, -40, 1.5), ...palmo(T, 42, -52, 1.3), ...palmo(T, -40, -50, 1.4),
    rundel(T, -6.8, 5.6, -30, 1.5, SOL),
  ],
  plask: { farg: 0xe6fffb, toner: [392, 262, 196, 330] },
  platt: {
    block: svgAv([
      ...FENOR.map((klot) => ({ klot, radie: FENA, farg: HUD })),
      { kant: atta(0.92), botten: -0.34, topp: -0.22, farg: SKAL_KANT },
      { kant: atta(0.6), fot: atta(0.87), botten: -0.22, topp: 0.06, farg: SKAL },
      { kant: atta(0.54), botten: 0.06, topp: 0.1, farg: SKAL_TOPP, sida: SKAL },
    ]),
    rorlig: {
      svg: svgAv([{ klot: HUVUD, radie: [HUVUD_R, HUVUD_R, HUVUD_R], farg: HUD }])
        + svgAv(OGON.map((klot) => ({ klot, radie: [0.04, 0.05, 0.04], farg: OGA })), false),
      led: platt(...LED),
      vinkel: -0.8,
    },
    o: svgAv([...sando, ...STENAR]),
    dekor: svgAv([{ klot: [-8, 7, 0], radie: [1.8, 1.8, 1.8], farg: SOL }, ...palmoPlatt(-17, 1.15), ...palmoPlatt(15, 1.35), ...palmoPlatt(-34, 1.1), ...palmoPlatt(35, 1.1)], false),
  },
};
