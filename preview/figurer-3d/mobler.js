// En pall, en stol och en säng att prova rörelserna på, i möblernas stil. Bara till förhandsvisningen: de riktiga möblerna finns i
// 3D-rummet. Måtten är enkelsängens (1 meter = 80 av bildens mått). byggSak(T, delar) → en mesh.

import { rutnat, utat } from "../../src/figur3d/nat.js";
import { byggGeo, byggMaterial } from "../../src/figur3d/bygg.js";
import { del } from "../../src/figur3d/delar.js";
import { HOJDER } from "../../src/figur3d/rorelser.js";

const { sitta: SITS, sova: MADRASS } = HOJDER;

const TRA = "#b0805a", TRAM = "#8f6242", KRAM = "#fff4dd", ROSA = "#f890b7", GRON = "#58c6a9", BLA = "#7fc7e8";
const KANT = 2.2; // möblernas kontur, 0,028 meter
const y = (upp) => 116 - upp;

/** Låda med runda hörn: en kula som har dragits ut. */
function lada([b, h, d], farg, [x, upp, z], r = 3, val = {}) {
  const ut = (v, halv) => Math.sign(v) * Math.max(0, halv - r);
  const n = rutnat(20, 10, (u, v) => {
    const a = (u + 1 / 40) * 2 * Math.PI, w = v * Math.PI, k = [Math.sin(w) * Math.cos(a), -Math.cos(w), Math.sin(w) * Math.sin(a)];
    const p = v === 0 || v === 1 ? 0 : 1;
    return [50 + x + ut(k[0], b / 2) * p + r * k[0], y(upp) + (Math.abs(k[1]) < 1e-6 ? 0 : ut(k[1], h / 2)) + r * k[1], z + ut(k[2], d / 2) * p + r * k[2]];
  });
  return del("rot", utat(n), farg, { kant: KANT, ...val });
}
const cylinder = (r0, r1, h, farg, [x, upp, z], sidor = 18) => del("rot", utat(rutnat(sidor, 5, (u, _v, _i, j) => {
  const a = u * 2 * Math.PI, [k, t] = [[0, 0], [0.92, 0], [1, 0.06], [1, 0.94], [0.92, 1], [0, 1]][j], r = (r0 + (r1 - r0) * t) * k;
  return [50 + x + r * Math.cos(a), y(upp + h / 2 - h * t), z + r * Math.sin(a)];
})), farg, { kant: KANT });

export const PALL = [
  ...[[-12, -12], [12, -12], [-12, 12], [12, 12]].map(([x, z]) => cylinder(3, 2.4, 30, TRAM, [x, 15, z], 8)),
  cylinder(21, 21, 6, TRA, [0, SITS - 7, 0], 24),
  cylinder(20, 21, 6, GRON, [0, SITS - 2.5, 0], 24),
];

/** Så långt bakom gruppens mitt ryggstödet börjar, med sin kontur, i bildens mått: 0,55 meter, strax utanför det som når längst bakåt
 * när figuren sitter (tabellen i docs/FIGURER-3D.md). */
export const RYGGSTOD = 44;
const BAKOM = -(RYGGSTOD + KANT + 2.5);
export const STOL = [
  ...PALL,
  ...[-19, 19].flatMap((x) => [
    lada([5, 5, -BAKOM - 8], TRAM, [x * 0.7, SITS - 9, (BAKOM - 8) / 2], 2), // stången under sitsen
    cylinder(2.4, 3, 88, TRAM, [x, 44, BAKOM], 8),
  ]),
  lada([48, 12, 5], TRA, [0, SITS + 45, BAKOM], 2.4), lada([48, 12, 5], TRA, [0, SITS + 25, BAKOM], 2.4),
];

/** Täcket: högt över magen och benen, lågt mot kanterna. Så brett att robotens senare steg ryms under det. */
function tacke() {
  const B = 78, FRAM = 5, BAK = 78, bas = MADRASS - 6;
  const hojd = (x, z) => {
    const kring = Math.exp(-((Math.abs(x) / 36) ** 4)), langs = z < 48 ? 1 : 1 - 0.35 * Math.min(1, (z - 48) / 20);
    return bas + 11 + 33 * kring * langs;
  };
  return utat(rutnat(28, 16, (u, v) => {
    const a = u * 2 * Math.PI, w = v * Math.PI, r = Math.sin(w), c = Math.cos(a), s = Math.sin(a), k = Math.max(Math.abs(c), Math.abs(s)) || 1;
    const rund = 1 / k ** 0.86, ut = Math.min(1, r ** 0.35), x = (B / 2) * c * rund * ut, z = (FRAM + BAK) / 2 + ((BAK - FRAM) / 2) * s * rund * ut;
    return [50 + x, y(v < 0.5 ? hojd(x, z) - (1 - Math.min(1, 2 * v < 0.7 ? 1 : (1 - 2 * v) / 0.3)) * (hojd(x, z) - bas) * 0.5 : bas), z];
  }));
}

export const SANG = [
  ...[[-32, -72], [32, -72], [-32, 72], [32, 72]].map(([x, z]) => cylinder(4.5, 3.5, 18, TRAM, [x, 9, z], 8)),
  lada([76, 16, 152], TRA, [0, 22, 0]),
  lada([78, 70, 10], TRA, [0, 44, -76], 5),
  lada([78, 40, 10], TRA, [0, 32, 78], 5),
  lada([70, 16, 140], KRAM, [0, MADRASS - 8, 0], 6),
  lada([56, 12, 34], ROSA, [0, MADRASS + 1, -40], 6),
  del("rot", tacke(), BLA, { kant: KANT }),
];

export const byggSak = (T, delar) => new T.Mesh(byggGeo(T, delar, { rot: 0 }, 116), byggMaterial(T).tat);
