// ============================================================================
// Figurerna i 3D (#1038): det som ryggsakerna delar. De hänger utanpå allt som figuren har på ryggen: bakhuvudet, svansen,
// skalet, egna vingar, och det den bär om halsen och på huvudet.
//
//   ryggkarta(matt, sallskap)    bak(x, y) = så långt bakåt figuren når där. sallskap = { figur, klader } från skapaFigur
//   vingyta(bak, nat)            hur långt bak ett par vingar sitter, bak(x): nästan platta, och närmast ryggraden in mot kroppen
//   fall(bak, …)                 hur ett tyg hänger över det som är bakom det, bak(x, y)
//   vingar(…), tyg(…)            formerna
//   ligglage(recept, delar, matt, over) hur saken läggs platt i sängen, till satLage i skelett.js. over = så högt över figurens rygg madrassen är
//
// Allt är i bildens mått. Avstånd bakåt är positiva: z = −bak.
// ============================================================================

import { LINJE, black, del } from "./delar.js";
import { krage } from "./halsar.js";
import { bana, kudde } from "./bildform.js";
import { klam, kurva, medDetalj, minus, normaler, ror, rutnat, antal, utat } from "./nat.js";
import { SJUNK } from "./rorelser.js";

const B = 101, H = 118, TOMT = -40, LUFT = 2; // kartans storlek, inget där, och så brett runt varje punkt kartan räknar
const TACKE = 77; // höjden på figuren där täcket börjar, ungefär
const UNDER_HUVUDET = { upp: 16, lut: 26 }; // i en mjuk säng med täcke: så långt upp mot kudden flyttas saken, och så mycket lutar den minst, upp på kudden
const VAGG = 1; // radianer: så långt svänger armen när figuren springer

/** Trianglarnas största avstånd bakåt i varje ruta. */
function rita(karta, pos, tri) {
  for (const t of tri) {
    const [p, q, r] = t.map((i) => pos[i]), yta = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (const [x, y, z] of [p, q, r]) { const i = Math.round(x), j = Math.round(y); if (i >= 0 && i < B && j >= 0 && j < H) karta[j * B + i] = Math.max(karta[j * B + i], -z); }
    if (Math.abs(yta) < 1e-9) continue;
    const span = (k, n) => [Math.max(0, Math.ceil(Math.min(p[k], q[k], r[k]))), Math.min(n - 1, Math.floor(Math.max(p[k], q[k], r[k])))];
    const [x0, x1] = span(0, B), [y0, y1] = span(1, H);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((q[0] - x) * (r[1] - y) - (q[1] - y) * (r[0] - x)) / yta, v = ((r[0] - x) * (p[1] - y) - (r[1] - y) * (p[0] - x)) / yta;
      if (u >= 0 && v >= 0 && u + v <= 1) karta[y * B + x] = Math.max(karta[y * B + x], -(u * p[2] + v * q[2] + (1 - u - v) * r[2]));
    }
  }
}
const ledFor = ({ led }) => (typeof led === "function" ? "bal" : led);
/** Huvudet nickar och vrider sig, så där behövs mer luft ju längre från halsen det är. */
const luften = ([x, y, z]) => [x, y, z - 1 - 0.05 * Math.max(0, 57 - y) - 0.06 * Math.abs(x - 50)];
function ritaDelar(karta, delar) {
  for (const d of delar) {
    const led = ledFor(d);
    if (!["bal", "huvud", "svans"].includes(led) || d.genom !== undefined) continue;
    const n = normaler(d.nat), ut = (i) => d.kanter?.[i] ?? d.kant, pos = d.nat.pos.map((p, i) => p.map((v, k) => v + n[i][k] * ut(i)));
    rita(karta, led === "huvud" ? pos.map(luften) : pos, d.nat.tri);
  }
}
/** Armarna svänger bakåt när figuren går, och det som är bakom måste gå fritt från dem. */
function ritaArmar(karta, { hand, leder, vila }) {
  for (const [s, dir] of [["V", -1], ["H", 1]]) {
    const [hx, hy] = hand[s], [ax, ay, az] = leder[`arm${s}`].vid, ut = (vila.ga * Math.PI) / 180, r = hand.r + LINJE * 0.7;
    for (let v = 0; v <= VAGG * vila.sving + 0.01; v += 0.1) for (const del of [0.4, 0.6, 0.8, 1]) for (let a = 0; a < 6.3; a += 0.4) for (const k of [0, 0.5, 1]) {
      const langd = Math.hypot(hx - ax, hy - ay) * del, ner = langd * Math.cos(ut);
      const x = Math.round(ax + dir * langd * Math.sin(ut) + r * k * Math.cos(a)), y = Math.round(ay + ner * Math.cos(v) + r * k * Math.sin(a));
      if (x >= 0 && x < B && y >= 0 && y < H) karta[y * B + x] = Math.max(karta[y * B + x], ner * Math.sin(v) - az + r * Math.sqrt(1 - k * k));
    }
  }
}

const figurkartor = new WeakMap(); // figurens del av kartan är likadan för alla kläder
export function ryggkarta(matt, { figur, klader = [] }) {
  let egen = figurkartor.get(figur);
  if (!egen) {
    egen = new Float32Array(B * H).fill(TOMT);
    medDetalj(1, () => ritaDelar(egen, figur.delar(matt)));
    ritaArmar(egen, matt);
    figurkartor.set(figur, egen);
  }
  const karta = egen.slice();
  for (const plagg of klader) if (plagg.plats !== "rygg" && plagg.plats !== "hand") ritaDelar(karta, plagg.delar(matt));
  return (x, y) => {
    let m = TOMT;
    for (let j = Math.max(0, Math.round(y) - LUFT); j <= Math.min(H - 1, Math.round(y) + LUFT); j++) {
      for (let i = Math.max(0, Math.round(x) - LUFT); i <= Math.min(B - 1, Math.round(x) + LUFT); i++) m = Math.max(m, karta[j * B + i]);
    }
    return m;
  };
}

/** Den lägsta mjuka bågen som går över alla [x, h] i ordning: ett snöre spänt över topparna. Svarar med h(x). */
function snore(p) {
  const hull = [];
  for (const q of p) {
    while (hull.length > 1) {
      const [a, b] = hull.slice(-2);
      if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) < 0) break;
      hull.pop();
    }
    hull.push(q);
  }
  return (x) => {
    const i = Math.max(1, hull.findIndex((q) => q[0] >= x)), [a, b] = [hull[i - 1], hull[i]];
    return b ? a[1] + ((b[1] - a[1]) * klam((x - a[0]) / (b[0] - a[0] || 1))) : a[1];
  };
}

/** kant = vingens kant till vänster i bilden, [[x, y] …]. luft = från figuren till vingens mitt. */
export function vingyta(bak, kant, luft) {
  const ut = Math.ceil(50 - Math.min(...kant.map(([x]) => x))), h = [];
  for (let d = 0; d <= ut; d++) {
    // Vingens höjd där: alla ställen där kanten korsar linjen x = 50 − d.
    const ys = kant.flatMap(([x0, y0], i) => { const [x1, y1] = kant[(i + 1) % kant.length], t = (50 - d - x0) / (x1 - x0); return t >= 0 && t <= 1 ? [y0 + (y1 - y0) * t] : []; });
    let m = 4;
    if (ys.length) for (let y = Math.min(...ys); y <= Math.max(...ys) + 1; y++) m = Math.max(m, bak(50 - d, y), bak(50 + d, y));
    h.push([d, m]);
  }
  const topp = h.reduce((a, b) => (b[1] > a[1] ? b : a)), b = snore(h.filter(([d]) => d <= topp[0]).concat([[ut + 1, topp[1]]]));
  return (x) => b(Math.abs(x - 50)) + luft;
}

/**
 * Ett tyg som hänger från höjden `fran` till `till`. halv(y) = halva bredden. Det spänns över det som är bakom och faller
 * rakt ner därifrån. kanten = så långt bak sidorna är som minst.
 */
export function fall(bak, { fran, till, halv, luft, kanten = 8 }) {
  const Y0 = Math.floor(fran), N = Math.ceil(till) - Y0 + 1, M = 24; // M steg åt sidan, lika många på varje rad
  let g = Array.from({ length: N }, (_, j) => {
    const y = Y0 + j, w = halv(y), p = Array.from({ length: M + 1 }, (_, i) => { const x = 50 + w * ((2 * i) / M - 1); return [x, Math.max(kanten, bak(x, y))]; }), b = snore(p);
    return p.map(([x]) => b(x) + luft);
  });
  // Inget hopp på höjden: det hänger som ett tält ovanför det som sticker ut, och nästan rakt ner under det.
  for (let j = N - 2; j >= 0; j--) g[j] = g[j].map((v, i) => Math.max(v, g[j + 1][i] - 0.6));
  for (let j = 1; j < N; j++) g[j] = g[j].map((v, i) => Math.max(v, g[j - 1][i] - 0.12));
  for (let n = 0; n < 3; n++) g = g.map((rad, j) => rad.map((v, i) => {
    const runt = [g[j - 1]?.[i], g[j + 1]?.[i], rad[i - 1], rad[i + 1]].filter((q) => q !== undefined);
    return (v + runt.reduce((s, q) => s + q, 0) / runt.length) / 2;
  }));
  return (x, y) => {
    const j = klam(y - Y0, 0, N - 1), i = klam(((x - 50) / halv(y) + 1) / 2) * M, a = Math.min(N - 2, Math.floor(j)), c = Math.min(M - 1, Math.floor(i)), t = j - a, s = i - c;
    return (g[a][c] * (1 - s) + g[a][c + 1] * s) * (1 - t) + (g[a + 1][c] * (1 - s) + g[a + 1][c + 1] * s) * t;
  };
}

/** Ett tunt tyg: punkt(u, v) = [x, y] med u från −1 till 1 och v uppifrån och ner, bak(x, y) = tygets mitt. */
export function tyg(led, punkt, bak, farg, { tjock = 0.8, kant = LINJE / 2, nu = 22, nv = 12 } = {}) {
  const n = antal(nu, 10), m = 2 * n; // framsidan från vänster till höger och baksidan tillbaka
  return del(led, utat(rutnat(m, antal(nv, 6) + 2, (u, _v, _i, j) => {
    const NV = antal(nv, 6), a = u * 2 * Math.PI, inne = j === 0 || j === NV + 2, v = klam((j - 1) / NV), [x, y] = punkt(-Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8, v);
    return [x, y, -bak(x, y) + (inne ? 0 : tjock * Math.sin(a))];
  })), farg, { kant });
}

/** Nacken bakom en mantel: nacke(u) = punkten på halsen eller kroppen, u från −1 till 1. Halva bredden är aldrig mer än `bred`.
 * ut = så långt utanför kroppen, minus inne i den. */
export function nacken(matt, bred = 17, ut = -3) {
  const vid = krage(matt), punkt = (a) => vid(Math.PI - a, ut);
  let slut = 1.35;
  while (slut > 0.3 && punkt(slut)[0] - 50 > bred) slut -= 0.05;
  return (u) => punkt(u * slut);
}
/** Oket: tyget från nacken ut till mantelns överkant, så att den inte hänger löst. kant(u) = mitten av överkanten, som nacke(u). */
export function oket(nacke, kant, farg, { tjock = 0.8, streck = LINJE / 2 } = {}) {
  return del("ryggF", utat(rutnat(antal(10, 6), antal(14, 6) + 2, (s, _v, _i, j) => {
    const N = antal(14, 6), u = 2 * klam((j - 1) / N) - 1, a = s * 2 * Math.PI, inne = j === 0 || j === N + 2, t = inne ? 0.5 : (1 - Math.cos(a)) / 2, p = nacke(u), q = kant(u);
    return p.map((v, k) => v + (q[k] - v) * t + (k === 1 ? (inne ? 0 : tjock * Math.sin(a)) + 1.2 * Math.sin(t * Math.PI) : 0));
  })), farg, { kant: streck, faste: true });
}
/** Ett platt band genom punkterna, på högkant. halv(t) = [halva höjden, halva tjockleken]. */
export function hogkant(led, punkter, halv, farg, { kant = LINJE, nv = 26 } = {}) {
  const n = antal(nv, 12);
  return del(led, utat(rutnat(antal(10, 6), n + 2, (s, _v, _i, j) => {
    const t = klam((j - 1) / n), a = s * 2 * Math.PI, [h, d] = j === 0 || j === n + 2 ? [0, 0] : halv(t), p = kurva(punkter, t);
    const [fx, , fz] = minus(kurva(punkter, Math.min(1, t + 0.02)), kurva(punkter, Math.max(0, t - 0.02))), l = Math.hypot(fx, fz) || 1;
    const c = Math.cos(a), k = Math.sin(a), runt = (v) => Math.sign(v) * Math.abs(v) ** 0.7;
    return [p[0] + (d * runt(c) * -fz) / l, p[1] + h * runt(k), p[2] + (d * runt(c) * fx) / l];
  })), farg, { kant });
}

export const spegla = (nat) => ({ pos: nat.pos.map(([x, y, z]) => [100 - x, y, z]), tri: nat.tri.map(([a, b, c]) => [c, b, a]) });

/**
 * Ett par vingar ur den vänstra i bilden. d = hela pathen i figurens mått, mitt = en punkt som hela kanten syns från.
 * mal(led, yta, sida) = det som är ritat på vingen, likadant fram och bak: yta(x, y) som i pa().
 */
export function vingar(bak, d, mitt, farg, { tjock = 1.5, streck = LINJE, steg = 5, varv = 4, mal = () => [], faste = null, upp = 4, glod = 0 } = {}) {
  const inn = streck / 2, kant = Math.min(LINJE, streck), z = vingyta(bak, bana(d, steg), tjock + 1.2), nat = kudde(d, mitt, { z: (x) => -z(x), fram: tjock, inn, steg, varv, jamn: 3 });
  const ytor = [[nat.yta, 1], [(x, y) => nat.yta(x, y) + 2 * z(x), -1]]; // baksidan är framsidan speglad i vingens mitt
  const vanster = [del("ryggV", { pos: nat.pos, tri: nat.tri }, farg, { kant, glod }), ...ytor.flatMap(([yta, sida]) => mal("ryggV", yta, sida))];
  const hoger = vanster.map((v) => ({ ...v, led: "ryggH", nat: spegla(v.nat) }));
  // Fästet mellan ryggen och vingarna syns bara från sidan. Det är svart som strecket mellan vingarna, så att det inte lyser igenom där.
  // upp = så mycket lägre det sitter i kroppen än i vingarna. 0 där det annars syns i skåran mellan dem.
  return [...vanster, ...hoger, ...(faste === null ? [] : [{ ...black("rygg", ror([[50, faste + upp, -8], [50, faste + upp / 4, -(8 + z(50)) / 2 - 1], [50, faste, tjock + 0.6 - z(50)]], 2, { nu: 8, nv: 3 })), faste: true }])];
}

/**
 * I sängen läggs saken platt på madrassen, under figuren. recept.sover:
 *   tjock  så tjock den är som mest när den ligger
 *   lut    grader som den lutar upp mot kudden, vik = grader som vingarna är vikta uppåt, sida = så långt åt sidan den flyttas
 *   bred   [upptill, nertill] så mycket bredare tyget breds ut på madrassen, så att kanten syns bredvid figuren, eller matt → samma
 * Med over ligger saken på en madrass som figuren har sjunkit ner i, med ett täcke över kroppen. Då sticker den fram bredvid huvudet, på kudden.
 * Svaret: { platt, fram, upp, lut, vik, sida, bred } platt = så mycket av tjockleken som är kvar.
 */
export function ligglage({ sover = {} }, delar, matt, over = 0) {
  const upp = over && UNDER_HUVUDET.upp, { tjock = 3, lut: egen = 0, vik = 0, sida = 0, bred: utbredd = [1, 1] } = sover, lut = over ? Math.max(egen, UNDER_HUVUDET.lut) : egen, { rygg, leder } = matt, [, y0, z0] = leder.rygg.vid, G = Math.PI / 180, c = Math.cos(lut * G), s = Math.sin(lut * G);
  const p = delar.filter((d) => d.kant && !d.faste).flatMap((d) => { const n = normaler(d.nat); return d.nat.pos.map((q, i) => [q[1] + n[i][1] * d.kant, q[2] + n[i][2] * d.kant]); });
  const bred = typeof utbredd === "function" ? utbredd(matt) : utbredd, platt = Math.min(1, tjock / (Math.max(...p.map(([, z]) => z)) - Math.min(...p.map(([, z]) => z))));
  // Det lägsta som ligger ovanför täcket vilar på madrassen, också när saken lutar.
  const lagst = Math.min(...p.filter(([y]) => y < TACKE + upp).map(([y, z]) => platt * (z - z0) * c + (y0 - y) * s));
  return { platt, fram: -(rygg.djup + LINJE - SJUNK - rygg.sjunk) + 0.3 + over - z0 - lagst, upp, lut: lut * G, vik: vik * G, sida, bred };
}
