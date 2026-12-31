// Recept i 3D: äggen. Så skrivs ett recept: delar.js. Nycklarna är äggets bild-id i 2D (eggSvg i art-pets.js, och
// registerPetArt för säsongernas). Ett ägg ser likadant ut tills det kläcks. Djurdelen avgör vilket ägg som visas.

import { cyl, kula, GUL, LILA } from "./delar.js";
import { bojtRor, stjarna } from "./former-hem.js";
import { TUNN, bakfram, band, prick, varv } from "./former-sasong.js";

const VIT = "#ffffff", KRAM = "#fff3dc", GULM = "#d9a72e", GRON = "#6fc66f", GRONM = "#4e9b5e";
// Skalet är tre klot i varandra: runt nertill och avlångt mot spetsen.
const KLOT = [[0.15, 0.145, 0.145], [0.19, 0.14, 0.189], [0.235, 0.12, 0.205]].map(([y, r, h]) => ({ mitt: [0, y, 0], r: [r, h, r] }));
const skal = (farg) => KLOT.map(({ mitt, r }) => kula(r[0], farg, mitt, { skala: [1, r[1] / r[0], 1], kant: TUNN }));
const radieI = ({ mitt, r }, y) => r[0] * Math.sqrt(Math.max(0, 1 - ((y - mitt[1]) / r[1]) ** 2));
const ytterst = (y) => KLOT.reduce((a, b) => (radieI(b, y) > radieI(a, y) ? b : a));
const radie = (y) => radieI(ytterst(y), y);
const PROFIL = [0.02, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.39, 0.42, 0.436].map((y) => [radie(y), y]);

/** En prick på skalet i höjden y, i riktningen a. */
const flack = (a, y, r, farg, val) => {
  const klot = ytterst(y);
  return prick(klot, a, Math.asin((y - klot.mitt[1]) / klot.r[1]), r, farg, val);
};
const glans = (a) => flack(a, 0.33, 0.026, VIT, { form: [1, 1.7] });
const runt = (antal, fn, start = 0) => Array.from({ length: antal }, (_, i) => fn(start + (i * 2 * Math.PI) / antal, i)).flat();
const STJARNA = stjarna(0.05, GUL, [0, 0.2, 0.141], { tjock: 0.012, kant: 0 });

export const AGG = {
  "mystery-egg": {
    yta: [0.5, 0.5], hojd: 0.45, sort: "smasak",
    delar: [
      ...skal("#eadff7"),
      ...runt(2, (v) => [...glans(v - 0.55), ...flack(v + 0.6, 0.29, 0.03, LILA), ...flack(v - 0.75, 0.19, 0.024, LILA), ...flack(v + 0.45, 0.1, 0.02, LILA), ...flack(v + 1.4, 0.2, 0.026, LILA)]),
      ...STJARNA, ...bakfram(STJARNA),
    ],
  },
  "hw-pumpaagg": {
    yta: [0.5, 0.5], hojd: 0.5, sort: "smasak",
    delar: [
      ...skal("#f49e4c"),
      ...runt(8, (v) => bojtRor(PROFIL.slice(1).map(([r, y]) => [Math.sin(v) * r, y, Math.cos(v) * r]), 0.008, "#f08a3c", { sidor: 6, kant: 0 }), Math.PI / 8),
      ...runt(2, (v) => [...glans(v - 0.5), ...flack(v + 0.45, 0.23, 0.02, LILA), ...flack(v - 0.35, 0.13, 0.016, LILA), ...flack(v + 0.5, 0.09, 0.013, LILA)]),
      ...bojtRor([[0, 0.425, 0], [-0.004, 0.47, 0], [0.016, 0.495, 0]], 0.014, GRONM, { sidor: 8, kant: 0.011 }),
      kula(0.045, GRON, [0.055, 0.475, 0.005], { skala: [1.15, 0.25, 0.6], vrid: [0, 0, 0.3], kant: 0.01 }),
      ...bojtRor([[0, 0.445, 0], [-0.04, 0.46, 0], [-0.058, 0.485, 0], [-0.045, 0.5, 0]], 0.007, GRONM, { sidor: 6, kant: 0.006 }),
    ],
  },
  "jul-julklappsagg": {
    yta: [0.5, 0.5], hojd: 0.5, sort: "smasak",
    delar: [
      ...skal("#d94f4f"),
      ...[0, Math.PI / 2].flatMap((v, i) => varv([...band(PROFIL, GULM, { bredd: 0.064, ut: 0.001 + i * 0.001 }), ...band(PROFIL, GUL, { bredd: 0.05, ut: 0.004 + i * 0.001 })], v)),
      cyl([0.146, 0.146, 0.058], GULM, [0, 0.165, 0], { sidor: 24, kant: 0 }),
      cyl([0.15, 0.15, 0.046], GUL, [0, 0.165, 0], { sidor: 24, kant: 0 }),
      ...runt(4, (v) => [...flack(v + 0.7, 0.28, 0.014, KRAM), ...flack(v + 0.95, 0.09, 0.013, KRAM), ...flack(v + 0.5, 0.36, 0.01, KRAM)]),
      ...[-1, 1].map((s) => cyl([0.04, 0.012, 0.085], GUL, [s * 0.048, 0.468, 0], { sidor: 10, vrid: [0, 0, -s * 1.15], skala: [1, 1, 0.6], kant: 0.011 })),
      kula(0.021, GULM, [0, 0.452, 0], { kant: 0.009 }),
      ...glans(-0.42),
    ],
  },
};
