// ============================================================================
// Figurerna i 3D (#1036): det som sticker ut genom en hatt. Öron, horn, antenner och tofsar som syns bredvid hatten i dagens
// bild ska göra det i 3D också. Rena tal, som nat.js.
//
//   genomHatten(delar, hatten, stick)   delar = de av figurens delar som är märkta `uppstick`. Svaret ritas med kläderna, i
//                                       stället för delarna i kroppen: samma delar flyttade, och strecket där de möter hatten.
//
// Huvudet och hatten är runda i 3D, så hatten når längre ut än i den platta bilden. Delen flyttas därför lika mycket som
// hatten har vuxit. stick = { ut, upp } i bildens mått står i hattens recept.
// ============================================================================

import { BLACK, black } from "./delar.js";
import { HATT } from "./fasten.js";
import { antal, klam, normaler, ror } from "./nat.js";

const FOT = 5; // så långt ovanför delens nederkant är hela flytten gjord: foten sitter kvar i huvudet

function flytta({ nat, uppstick }, stick, fot) {
  if (uppstick.kvar) return nat.pos;
  const mer = (!stick.ut && stick.upp && uppstick.krona) || uppstick, ut = stick.ut + (mer.ut ?? 0), upp = stick.upp + (mer.upp ?? 0);
  return nat.pos.map(([x, y, z]) => {
    const k = klam((fot - y) / FOT), d = x - 50;
    return [x + ut * k * klam(d / 3, -1, 1), y - upp * k, z];
  });
}

const kryss = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const prick = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Trianglarna som en lista av hörn, med lådan runt var och en. */
const trianglar = ({ pos, tri }) => tri.map((t) => {
  const h = t.map((i) => pos[i]);
  return { h, min: [0, 1, 2].map((k) => Math.min(h[0][k], h[1][k], h[2][k])), max: [0, 1, 2].map((k) => Math.max(h[0][k], h[1][k], h[2][k])) };
});

/** Där kanten p–q går genom triangeln, eller null. Kanten räknas alltid åt samma håll, så att grannarna får samma punkt. */
function traff(p, q, [a, b, c]) {
  if (p[0] > q[0] || (p[0] === q[0] && (p[1] > q[1] || (p[1] === q[1] && p[2] > q[2])))) [p, q] = [q, p];
  const ab = minus(b, a), ac = minus(c, a), n = kryss(ab, ac), d = minus(q, p), nd = prick(n, d);
  if (Math.abs(nd) < 1e-12) return null;
  const t = prick(n, minus(a, p)) / nd;
  if (t < 0 || t > 1) return null;
  const x = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t], ax = minus(x, a), nn = prick(n, n);
  const v = prick(kryss(ax, ac), n) / nn, w = prick(kryss(ab, ax), n) / nn;
  return v >= -1e-9 && w >= -1e-9 && v + w <= 1 + 1e-9 ? x : null;
}

/** Linjerna där två nät skär varandra, som listor av punkter. */
export function skarningar(a, b) {
  const A = trianglar(a), B = trianglar(b), min = [0, 1, 2].map((k) => Math.min(...A.map((t) => t.min[k]))), max = [0, 1, 2].map((k) => Math.max(...A.map((t) => t.max[k])));
  const nara = B.filter((t) => t.min.every((v, k) => v <= max[k]) && t.max.every((v, k) => v >= min[k])), bitar = [];
  for (const s of A) for (const t of nara) {
    if (s.min[0] > t.max[0] || s.max[0] < t.min[0] || s.min[1] > t.max[1] || s.max[1] < t.min[1] || s.min[2] > t.max[2] || s.max[2] < t.min[2]) continue;
    const p = [];
    for (const [x, y] of [[s.h, t.h], [t.h, s.h]]) for (let i = 0; i < 3; i++) { const q = traff(x[i], x[(i + 1) % 3], y); if (q) p.push(q); }
    if (p.length < 2) continue;
    let langst = [p[0], p[1], -1];
    for (const u of p) for (const v of p) { const l = Math.hypot(...minus(u, v)); if (l > langst[2]) langst = [u, v, l]; }
    if (langst[2] > 1e-4) bitar.push(langst);
  }
  // Bitarna läggs ihop till linjer: närmaste lösa ände först.
  const linjer = [];
  while (bitar.length) {
    const [p, q] = bitar.pop(), linje = [p, q];
    for (const lagg of ["push", "unshift"]) for (;;) {
      const ande = lagg === "push" ? linje.at(-1) : linje[0];
      const i = bitar.findIndex(([u, v]) => Math.hypot(...minus(u, ande)) < 1e-3 || Math.hypot(...minus(v, ande)) < 1e-3);
      if (i < 0) break;
      const [[u, v]] = bitar.splice(i, 1);
      linje[lagg](Math.hypot(...minus(u, ande)) < 1e-3 ? v : u);
    }
    linjer.push(linje);
  }
  return linjer;
}

/** Ett streck längs linjen, med jämna steg. */
function streck(linje) {
  const vag = [0];
  for (let i = 1; i < linje.length; i++) vag.push(vag[i - 1] + Math.hypot(...minus(linje[i], linje[i - 1])));
  const hel = vag.at(-1), n = Math.max(4, Math.min(antal(24, 10), Math.round(hel / 1.5)));
  if (hel < 1.5) return null;
  const punkter = Array.from({ length: n + 1 }, (_, i) => {
    const s = (hel * i) / n, j = Math.max(1, vag.findIndex((v) => v >= s - 1e-9)), t = (s - vag[j - 1]) / (vag[j] - vag[j - 1] || 1);
    return linje[j].map((v, k) => linje[j - 1][k] + (v - linje[j - 1][k]) * t);
  });
  return black("huvud", ror(punkter, 0.95, { nu: antal(5, 3), nv: n }));
}

/** Är punkten inne i nätet? Räknar hur många gånger en linje rakt ut åt sidan går igenom det. */
function inne([x, y, z], nat) {
  const ut = [x + (x < 50 ? -200 : 200), y + 0.0137, z + 0.0219];
  let n = 0;
  for (const { h, min, max } of nat) if (min[1] <= y + 0.02 && max[1] >= y - 0.01 && min[2] <= z + 0.03 && max[2] >= z - 0.01 && traff([x, y, z], ut, h)) n++;
  return n % 2 === 1;
}

export function genomHatten(delar, hatten, stick) {
  const fot = Math.max(...delar.flatMap((d) => d.nat.pos.map((p) => p[1])));
  const flyttade = delar.map((d) => ({ ...d, nat: { tri: d.nat.tri, pos: flytta(d, stick, fot) } }));
  // Det som är målat på delen har inget eget streck, det svarta behöver inget, och på hatten räcker formerna som har kontur.
  const former = flyttade.filter((d) => d.glod !== 0.5 && d.farg !== BLACK), hinder = hatten.filter((d) => d.kant > 0 && d.led === "huvud");
  // Konturen är större än delen. Den dras in där delen är inne i hatten, annars skymtar den runt strecket.
  const nat = hinder.map((h) => trianglar(h.nat));
  for (const d of former) if (d.kant) {
    const n = normaler(d.nat), dold = (p) => nat.some((h) => inne(p, h));
    d.kanter = d.nat.pos.map((p, i) => (dold(p) || dold(p.map((v, k) => v + n[i][k] * d.kant)) ? 0 : d.kant));
  }
  return [...flyttade, ...former.flatMap((d) => hinder.flatMap((h) => skarningar(d.nat, h.nat))).map(streck).filter(Boolean)];
}

/** Hattens delar, och det av figuren som går genom den. */
export function medUppstick({ delar }, hatt, matt) {
  const hatten = hatt.delar(matt), uppe = delar(matt).filter((d) => d.uppstick), { ut = 0, upp = 0 } = hatt.stick ?? {};
  // På ett platt huvud sitter hatten högre än i bilden, och där delarna kommer ut är den som bredast.
  const stick = matt.hatt.platt && hatt.stick ? { ut: upp ? ut : Math.max(ut, 4), upp: upp + (HATT.kant - matt.hatt.kant) / 2 } : { ut, upp };
  return uppe.length ? [...hatten, ...genomHatten(uppe, hatten, stick)] : hatten;
}
