// ============================================================================
// Recept i 3D: maten på fat. Så skrivs ett recept: delar.js.
//
// Varje rätt ritas av en funktion av hur många fjärdedelar som är KVAR (4 = hel … 1), i samma ordning som shoppens
// bilder (art-mat.js). `delar` är hela rätten och `steg` är efter en, två och tre tuggor.
//
//   matDelar(id, steg)  → delarna för rättens tuggsteg 0–3. Steget kommer från matSteg(sd, id) i data-room.js
// ============================================================================

import { INK, ROD, GUL, ROSA, BLA, LILA, cyl, kula, lada } from "./delar.js";
import { bojtRor, medKant, ror, skiva } from "./former-hem.js";
import { FAT, KANT, TUNN, VIT, fat, ring, sektor, skal, smulor, snitt, solfjader } from "./former-mat.js";

const GRONT = "#6fc66f", ORANGE = "#f49e4c", BRUN = "#6b4226", DEG = "#f3d9a4", SKORPA = "#d9a45e", SYLT = "#d7354a";
/** Det som ligger framme äts först, så det står sist i listorna. */
const bitar = (lista, antal, rita) => lista.slice(0, antal).flatMap((p) => rita(...p));

const kaka = (x, z, y = FAT) => [
  cyl([0.045, 0.05, 0.022], "#e0a85e", [x, y + 0.011, z], { sidor: 14, kant: TUNN }),
  ...[[-0.02, 0.012], [0.017, 0.02], [0.004, -0.02], [-0.024, -0.016], [0.028, -0.008]].map(([dx, dz]) =>
    cyl([0.007, 0.009, 0.008], BRUN, [x + dx, y + 0.025, z + dz], { sidor: 6, kant: 0 })),
];
const KAKOR = [[-0.11, -0.055], [0, -0.055], [0.11, -0.055], [-0.155, 0.065], [-0.052, 0.065], [0.052, 0.065], [0.155, 0.065], [0, 0.005, 0.054]];
const kakor = (kvar) => [...fat(0.23), ...smulor(kvar), ...bitar(KAKOR, kvar * 2, kaka)];

/** Snurran på bullen följer den runda ovansidan. */
const SNURRA = Array.from({ length: 11 }, (_, i) => [0.05 * (1 - i / 11), i * 0.95]);
const bulle = (x, z) => {
  const pa = (r, v) => [x + Math.sin(v) * r, FAT + 0.036 + 0.054 * Math.sqrt(1 - (r / 0.076) ** 2), z + Math.cos(v) * r];
  return [
    kula(0.076, "#d08a43", [x, FAT + 0.036, z], { skala: [1, 0.72, 1], kant: TUNN }),
    ...bojtRor(SNURRA.map(([r, v]) => pa(r, v)), 0.006, "#9a5b2a", { sidor: 6, kant: 0 }),
    ...[[0.058, 0.4], [0.06, 1.9], [0.056, 3.3], [0.06, 4.7], [0.03, 2.6], [0.034, 5.6]].map(([r, v]) =>
      lada([0.013, 0.011, 0.013], VIT, pa(r, v), { runda: 0, kant: 0, vrid: [0, v, 0] })),
  ];
};
const BULLAR = [[0, -0.115], [-0.125, 0], [0.125, 0], [0, 0.115]];
const bullar = (kvar) => [...fat(0.23), ...smulor(kvar), ...bitar(BULLAR, kvar, bulle)];

const KULOR = [["#fff4d6", 0, 0.2, -0.065], [ROSA, -0.072, 0.195, 0.04], ["#8a5a3c", 0.072, 0.195, 0.04], ["#9bd88a", 0, 0.28, 0]];
const glass = (kvar) => [
  cyl([0.05, 0.075, 0.03], KANT, [0, 0.015, 0], { kant: TUNN }),
  cyl([0.022, 0.022, 0.05], KANT, [0, 0.05, 0], { sidor: 10, kant: TUNN }),
  ...skal({ r: 0.17, bas: 0.115, y: 0.075, h: 0.1, djup: 0.035, farg: "#bfe3f5", inre: "#e3f3fb" }),
  ...bitar(KULOR, kvar, (farg, x, y, z) => [kula(0.067, farg, [x, y, z], { kant: TUNN })]),
  ...(kvar >= 3 ? [ror([0.1, 0.17, -0.05], [0.18, 0.33, -0.07], 0.016, "#f3c97a", { andar: true, kant: TUNN })] : []),
  ...(kvar === 4 ? [
    kula(0.026, "#ef4e5a", [0, 0.362, 0], { kant: TUNN }),
    ...bojtRor([[0, 0.38, 0], [0.01, 0.405, 0], [0.032, 0.42, 0]], 0.006, GRONT, { sidor: 6, kant: 0 }),
  ] : []),
];

const FRUKT = [
  () => [
    ...[[-0.14, 0.15, -0.045], [-0.1, 0.15, -0.1], [-0.08, 0.155, -0.03], [-0.045, 0.15, -0.09], [-0.1, 0.2, -0.06]].map((p) => kula(0.034, LILA, p, { kant: TUNN })),
    ...bojtRor([[-0.1, 0.225, -0.06], [-0.09, 0.25, -0.06], [-0.065, 0.262, -0.06]], 0.006, GRONT, { sidor: 6, kant: 0 }),
  ],
  () => [
    ...bojtRor([[-0.035, 0.215, -0.08], [0.01, 0.178, -0.085], [0.07, 0.168, -0.085], [0.125, 0.19, -0.08], [0.165, 0.235, -0.07]], 0.025, "#f7d046", { kant: TUNN }),
    ror([0.163, 0.232, -0.07], [0.178, 0.258, -0.067], 0.011, BRUN, { sidor: 8, kant: 0.005 }),
    kula(0.026, "#f7d046", [-0.035, 0.215, -0.08], { kant: 0 }),
  ],
  () => [kula(0.064, ORANGE, [0.085, 0.175, 0.045], { kant: TUNN }), cyl([0.006, 0.008, 0.006], "#4fa05a", [0.085, 0.239, 0.045], { sidor: 6, kant: 0 })],
  () => [
    kula(0.064, ROD, [-0.058, 0.175, 0.075], { skala: [1.02, 0.95, 1], kant: TUNN }),
    ror([-0.058, 0.225, 0.075], [-0.048, 0.265, 0.075], 0.007, BRUN, { sidor: 6, kant: 0 }),
    lada([0.042, 0.008, 0.024], GRONT, [-0.026, 0.257, 0.075], { runda: 0.012, kant: 0.005, vrid: [0, 0, 0.35] }),
  ],
];
const frukt = (kvar) => [
  cyl([0.1, 0.105, 0.04], "#5fa8d3", [0, 0.02, 0], { kant: TUNN }),
  ...skal({ r: 0.21, bas: 0.135, y: 0.042, h: 0.113, djup: 0.055, farg: BLA, inre: "#5fa8d3" }),
  ...FRUKT.slice(0, kvar).flatMap((rita) => rita()),
];

const macka = (x, z) => [
  lada([0.155, 0.028, 0.115], SKORPA, [x, FAT + 0.014, z], { runda: 0.03, kant: TUNN }),
  lada([0.135, 0.006, 0.096], DEG, [x, FAT + 0.029, z], { runda: 0, kant: 0 }),
  ...[-0.048, -0.02, 0.008].flatMap((dx) => [-1, 1].map((s) => cyl([0.021, 0.021, 0.006], "#9bd88a", [x + dx, FAT + 0.034, z + s * 0.028], { sidor: 10, kant: 0 }))),
  lada([0.085, 0.008, 0.066], GUL, [x - 0.008, FAT + 0.04, z], { runda: 0, kant: 0 }),
  ...medKant(cyl([0.026, 0.026, 0.012], ROD, [x + 0.04, FAT + 0.045, z + 0.004]), 0.006, 0.004),
  ...medKant(cyl([0.023, 0.023, 0.01], GRONT, [x - 0.018, FAT + 0.048, z + 0.002]), 0.006, 0.004),
  cyl([0.014, 0.014, 0.004], "#e3f6d9", [x - 0.018, FAT + 0.054, z + 0.002], { sidor: 10, kant: 0 }),
];
const MACKOR = [[-0.088, -0.066], [0.088, -0.066], [-0.088, 0.066], [0.088, 0.066]];
const mackor = (kvar) => [...fat(0.23), ...smulor(kvar), ...bitar(MACKOR, kvar, macka)];

const pannkakor = (kvar) => {
  const topp = FAT + kvar * 0.034;
  return [
    ...fat(0.21), ...smulor(kvar),
    ...bitar([[0, 0], [0.006, 0.004], [-0.005, 0.005], [0.003, -0.004]].map(([x, z], i) => [x, FAT + i * 0.034, z]), kvar, (x, y, z) => [
      cyl([0.145, 0.145, 0.028], SKORPA, [x, y + 0.015, z], { sidor: 24, kant: TUNN }),
      cyl([0.138, 0.142, 0.006], "#f3c97a", [x, y + 0.031, z], { sidor: 24, kant: 0 }),
    ]),
    ...[[-0.02, 0.005, 0.062], [0.025, 0.035, 0.048]].map(([x, z, r]) => kula(r, SYLT, [x, topp, z], { skala: [1, 0.36, 0.9], kant: TUNN })),
    kula(0.036, VIT, [0.07, topp + 0.014, -0.022], { skala: [1, 0.85, 1], kant: TUNN }),
  ];
};

/** Så långt under kanten står soppan. */
const SOPPA = { 4: 0.012, 3: 0.026, 2: 0.04, 1: 0.056 };
const ANGA = Array.from({ length: 9 }, (_, i) => [-0.016 * Math.sin((i * Math.PI) / 4), 0.29 + i * 0.015]);
const soppa = (kvar) => {
  const yta = 0.25 - SOPPA[kvar];
  return [
    ...skal({ r: 0.165, bas: 0.15, y: 0, h: 0.25, djup: 0.085, farg: ROD, inre: "#b8475a" }),
    cyl([0.151, 0.15, yta - 0.17], "#f4a340", [0, (yta + 0.17) / 2, 0], { sidor: 28, kant: 0 }),
    ...[[GRONT, -0.05, 0.02], ["#f7d046", 0.04, -0.03], [ROD, -0.01, 0.075], [GRONT, 0.03, 0.05], ["#f7d046", -0.09, -0.03], [ROD, -0.03, -0.08]].map(([farg, x, z]) =>
      cyl([0.014, 0.016, 0.008], farg, [x, yta + 0.002, z], { sidor: 10, kant: 0 })),
    ...[-1, 1].flatMap((s) => bojtRor([[s * 0.155, 0.2, -0.035], [s * 0.2, 0.205, -0.025], [s * 0.2, 0.205, 0.025], [s * 0.155, 0.2, 0.035]], 0.012, INK, { sidor: 8, kant: 0 })),
    ...[0, 1, 2].flatMap((i) => [[-0.12, 0.1], [0.32, 0.15], [0.62, 0.09]].map(([v, y]) => {
      const a = v + (i * 2 * Math.PI) / 3, r = 0.154 + y * 0.06;
      return ror([Math.sin(a) * (r - 0.01), y, Math.cos(a) * (r - 0.01)], [Math.sin(a) * r, y, Math.cos(a) * r], 0.013, "#fbdcdb", { kant: 0 });
    })),
    ror([0.06, yta - 0.02, -0.03], [0.17, 0.36, -0.05], 0.013, "#a9c2de", { andar: true, kant: TUNN }),
    ...(kvar >= 2 ? [-0.06, 0.03].flatMap((x) => bojtRor(ANGA.map(([dx, y]) => [x + dx, y, 0]), 0.008, "#c6d6e8", { sidor: 6, kant: 0 })) : []),
  ];
};

/** Två halvrunda skal med fyllningen emellan. En lite större mörk halvcirkel mitt i varje skal är konturen. */
const taco = (x, z) => {
  const y = FAT + 0.078;
  return [
    ...[-0.024, 0.024].flatMap((dz) => [
      ...solfjader(0.082, 0.005, INK, [x, y + 0.004, z + dz]),
      ...solfjader(0.072, 0.012, GUL, [x, y, z + dz]),
      lada([0.04, 0.007, 0.0135], "#fde9a8", [x - 0.028, y - 0.032, z + dz], { runda: 0, kant: 0, vrid: [0, 0, -0.9] }),
    ]),
    lada([0.11, 0.024, 0.034], "#8a5a3c", [x, y, z], { runda: 0, kant: 0 }),
    ...[-0.04, 0, 0.04].map((dx) => skiva(0.026, 0.026, GRONT, [x + dx, y + 0.012, z], { sidor: 10, kant: TUNN })),
    ...[-0.022, 0.022].map((dx) => skiva(0.015, 0.036, ROD, [x + dx, y + 0.022, z], { sidor: 8, kant: 0 })),
  ];
};
const TACOS = [[-0.142, 0.036], [-0.05, -0.036], [0.05, 0.036], [0.142, -0.036]];
const tacos = (kvar) => [...fat(0.23), ...smulor(kvar), ...bitar(TACOS, kvar, taco)];

/** Fjärdedelarna i samma ordning som de blir kvar: bak till vänster, bak till höger, fram till vänster, fram till höger. */
const FJARDEDEL = [5, 3, 7, 1].map((v) => (v * Math.PI) / 4);

const pizza = (kvar) => [
  ror([0.2, 0.031, -0.04], [0.272, 0.031, -0.06], 0.018, "#b0805a", { andar: true, kant: TUNN }),
  cyl([0.23, 0.225, 0.02], "#b0805a", [0, 0.01, 0], { sidor: 28, kant: 0.01 }),
  cyl([0.222, 0.226, 0.01], "#e0b98c", [0, 0.025, 0], { sidor: 28, kant: 0 }),
  ...smulor(kvar),
  sektor(0.19, 0.022, "#c98a4b", [0, 0.041, 0], kvar, { kant: TUNN }),
  sektor(0.172, 0.006, GUL, [0, 0.053, 0], kvar),
  ...ring(0.177, 0.014, "#e0a85e", [0, 0.052, 0], kvar),
  ...snitt(0.17, [[0.043, 0.024, GUL]], kvar, 0.056),
  ...FJARDEDEL.slice(0, kvar).flatMap((v) => [
    ...[[-0.31, 0.085], [0.28, 0.13]].flatMap(([dv, r]) =>
      medKant(cyl([0.024, 0.024, 0.008], SYLT, [Math.sin(v + dv) * r, 0.059, Math.cos(v + dv) * r], { sidor: 14 }), 0.006, 0.003)),
    lada([0.034, 0.005, 0.018], "#4fa05a", [Math.sin(v - 0.3) * 0.135, 0.059, Math.cos(v - 0.3) * 0.135], { runda: 0.008, kant: 0, vrid: [0, v, 0] }),
  ]),
];

const jordgubbe = (x, z) => [
  kula(0.03, "#ef4e5a", [x, 0.255, z], { skala: [1, 1.1, 1], kant: TUNN }),
  cyl([0.006, 0.022, 0.01], "#4fa05a", [x, 0.288, z], { sidor: 5, kant: 0.004 }),
];
const ljus = (x, z) => [
  cyl([0.016, 0.016, 0.1], BLA, [x, 0.28, z], { sidor: 12, kant: TUNN }),
  kula(0.019, GUL, [x, 0.352, z], { skala: [1, 1, 1], kant: TUNN }),
  cyl([0.001, 0.0175, 0.036], GUL, [x, 0.376, z], { sidor: 12, kant: TUNN }),
];
const tarta = (kvar) => [
  cyl([0.045, 0.065, 0.055], KANT, [0, 0.0275, 0], { kant: TUNN }),
  cyl([0.23, 0.22, 0.018], VIT, [0, 0.062, 0], { sidor: 28, kant: 0.01 }),
  ...smulor(kvar, 0.071),
  sektor(0.17, 0.145, "#fdebf2", [0, 0.1435, 0], kvar, { kant: 0.01 }),
  sektor(0.176, 0.016, "#fdbbd4", [0, 0.222, 0], kvar, { kant: TUNN }),
  ...snitt(0.17, [[0.1435, 0.145, DEG], [0.18, 0.018, VIT], [0.147, 0.018, "#e8577a"], [0.114, 0.018, VIT], [0.222, 0.016, "#fdbbd4"]], kvar, 0.23),
  ...FJARDEDEL.slice(0, kvar).flatMap((v, i) => (i ? jordgubbe : ljus)(Math.sin(v) * 0.1, Math.cos(v) * 0.1)),
];

const ratt = (hojd, rita) => ({ yta: [0.5, 0.5], hojd, sort: "smasak", delar: rita(4), steg: [rita(3), rita(2), rita(1)] });

export const MAT = {
  "mat-kakor": ratt(0.1, kakor),
  "mat-bullar": ratt(0.15, bullar),
  "mat-glass": ratt(0.4, glass),
  "mat-frukt": ratt(0.25, frukt),
  "mat-mackor": ratt(0.1, mackor),
  "mat-pannkakor": ratt(0.2, pannkakor),
  "mat-soppa": ratt(0.4, soppa),
  "mat-tacos": ratt(0.15, tacos),
  "mat-pizza": ratt(0.1, pizza),
  "mat-tarta": ratt(0.4, tarta),
};

/** Rättens delar vid tuggsteg 0–3, där 0 är hel. */
export const matDelar = (id, steg = 0) => (steg ? MAT[id].steg[steg - 1] : MAT[id].delar);
