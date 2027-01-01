// ============================================================================
// Figurerna i 3D (#1036): det som sticker ut genom en hatt. Öron, horn, antenner och tofsar som syns bredvid hatten i dagens
// bild ska göra det i 3D också, och de som inte syns där ska vara borta. Rena tal, som nat.js.
//
//   medUppstick(figuren, hatt, matt)   hattens delar och det av figuren som går genom den. Ritas med kläderna, i stället för
//                                      delarna i kroppen. hatt = plaggets recept med sitt id
//   stickUt(del, hatt, matt)           { ut, upp, bak, over } så långt delen flyttas, eller false när hatten gömmer den
//
// Huvudet och hatten är runda i 3D, så hatten når längre ut än i den platta bilden. Delen flyttas därför lika mycket som hatten
// har vuxit (hattens `stick`). Figurens uppstick(…) i standard.js säger vad som skiljer för just den.
// ============================================================================

import { BLACK, black } from "./delar.js";
import { HATT } from "./fasten.js";
import { antal, klam, normaler, ror } from "./nat.js";

const FOT = 5; // så långt ovanför delens nederkant är hela flytten gjord: foten sitter kvar i huvudet
const RING = 1.25; // konturens tjocklek där delen möter hatten

export function stickUt({ uppstick: { ut = 0, upp = 0, kvar = false, hattar = {} } }, hatt, matt) {
  const egen = hattar[hatt.id];
  if (egen !== undefined) return egen && { ut: 0, upp: 0, bak: 0, ...egen };
  if (kvar) return { ut: 0, upp: 0, bak: 0 };
  const s = { ut: 0, upp: 0, ...hatt.stick };
  // På ett platt huvud sitter hatten högre än i bilden, och där delarna kommer ut är den som bredast.
  if (matt.hatt.platt && hatt.stick) { s.ut = s.upp ? s.ut : Math.max(s.ut, 4); s.upp += (HATT.kant - matt.hatt.kant) / 2; }
  return { ut: s.ut + ut, upp: s.upp + upp, bak: 0 };
}

const flytta = ({ pos }, { ut, upp, bak }, fot) => pos.map(([x, y, z]) => {
  const k = klam((fot - y) / FOT), d = x - 50;
  return [x + ut * k * klam(d / 3, -1, 1), y - upp * k, z - bak * k];
});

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

/** Dit strecket ska: bort från den första triangeln längs den andra, och rakt ut från den andra. */
function utat(a, b) {
  const [na, nb] = [a, b].map(([p, q, r]) => { const n = kryss(minus(q, p), minus(r, p)), l = Math.hypot(...n) || 1; return n.map((v) => v / l); });
  const over = prick(na, nb), d = na.map((v, k) => v - over * nb[k]), l = Math.hypot(...d);
  return [l > 0.05 ? d.map((v) => v / l) : [0, 0, 0], nb];
}

/** Linjerna där två nät skär varandra: { linje: punkterna, hall: bort från a längs b och rakt ut från b, bit för bit }. */
function skarningar(a, b) {
  const A = trianglar(a), B = trianglar(b), min = [0, 1, 2].map((k) => Math.min(...A.map((t) => t.min[k]))), max = [0, 1, 2].map((k) => Math.max(...A.map((t) => t.max[k])));
  const nara = B.filter((t) => t.min.every((v, k) => v <= max[k]) && t.max.every((v, k) => v >= min[k])), bitar = [];
  for (const s of A) for (const t of nara) {
    if (s.min[0] > t.max[0] || s.max[0] < t.min[0] || s.min[1] > t.max[1] || s.max[1] < t.min[1] || s.min[2] > t.max[2] || s.max[2] < t.min[2]) continue;
    const p = [];
    for (const [x, y] of [[s.h, t.h], [t.h, s.h]]) for (let i = 0; i < 3; i++) { const q = traff(x[i], x[(i + 1) % 3], y); if (q) p.push(q); }
    if (p.length < 2) continue;
    let langst = [p[0], p[1], -1];
    for (const u of p) for (const v of p) { const l = Math.hypot(...minus(u, v)); if (l > langst[2]) langst = [u, v, l]; }
    if (langst[2] > 1e-4) bitar.push([langst[0], langst[1], utat(s.h, t.h)]);
  }
  // Bitarna läggs ihop till linjer: närmaste lösa ände först.
  const linjer = [], hall = bitar.map(([u, v, ut]) => ({ mitt: u.map((x, k) => (x + v[k]) / 2), langs: ut[0], rakt: ut[1] }));
  while (bitar.length) {
    const [p, q] = bitar.pop(), linje = [p, q];
    for (const lagg of ["push", "unshift"]) for (;;) {
      const ande = lagg === "push" ? linje.at(-1) : linje[0];
      const i = bitar.findIndex(([u, v]) => Math.hypot(...minus(u, ande)) < 1e-3 || Math.hypot(...minus(v, ande)) < 1e-3);
      if (i < 0) break;
      const [[u, v]] = bitar.splice(i, 1);
      linje[lagg](Math.hypot(...minus(u, ande)) < 1e-3 ? v : u);
    }
    linjer.push({ linje, hall });
  }
  return linjer;
}

/** Ett streck längs linjen, med jämna steg och utan nätens hörn. Det når lika långt utanför delen som dess kontur. */
function streck({ linje, hall }, kant) {
  const vag = [0];
  for (let i = 1; i < linje.length; i++) vag.push(vag[i - 1] + Math.hypot(...minus(linje[i], linje[i - 1])));
  const r = kant ? Math.max(1.1, kant / 2 + 0.25) : 0.9, ut = Math.max(0.5, r - 0.15);
  const hel = vag.at(-1), n = Math.max(6, Math.min(antal(28, 12), Math.round(hel / 1.4)));
  if (hel < 1.5) return null;
  let punkter = Array.from({ length: n + 1 }, (_, i) => {
    const s = (hel * i) / n, j = Math.max(1, vag.findIndex((v) => v >= s - 1e-9)), t = (s - vag[j - 1]) / (vag[j] - vag[j - 1] || 1);
    return linje[j].map((v, k) => linje[j - 1][k] + (v - linje[j - 1][k]) * t);
  });
  // En linje som inte går runt slutar inne i hatten: där räknas ändarna som sina egna grannar.
  const sluten = Math.hypot(...minus(punkter[0], punkter[n])) < 0.01;
  if (sluten) punkter.pop();
  const granne = (lista, i) => lista[sluten ? (i + lista.length) % lista.length : Math.min(lista.length - 1, Math.max(0, i))];
  const jamna = (lista) => lista.map((p, i) => p.map((v, k) => v / 2 + (granne(lista, i - 1)[k] + granne(lista, i + 1)[k]) / 4));
  const narmast = (p) => hall.reduce((b, h) => { const l = Math.hypot(...minus(h.mitt, p)); return l < b.l ? { l, h } : b; }, { l: Infinity }).h;
  // Utjämningen drar in strecket i en rund hatt, så det flyttas också ut lite.
  const nara = punkter.map(narmast), [langs, rakt] = ["langs", "rakt"].map((v) => jamna(jamna(nara.map((h) => h[v]))));
  punkter = jamna(punkter).map((p, i) => { const l = Math.hypot(...langs[i]) || 1; return p.map((v, k) => v + (ut * langs[i][k]) / l + 0.6 * rakt[i][k]); });
  if (sluten) punkter.push(punkter[0]);
  return black("huvud", ror(punkter, r, { nu: antal(6, 4), nv: n }));
}

/** Är punkten inne i nätet? Räknar hur många gånger en linje rakt ut åt sidan går igenom det. */
function inne([x, y, z], nat) {
  const ut = [x + (x < 50 ? -200 : 200), y + 0.0137, z + 0.0219];
  let n = 0;
  for (const { h, min, max } of nat) if (min[1] <= y + 0.02 && max[1] >= y - 0.01 && min[2] <= z + 0.03 && max[2] >= z - 0.01 && traff([x, y, z], ut, h)) n++;
  return n % 2 === 1;
}

/** Delen av nätet som är utanför hatten, avskuren längs hattens yta. snitt[i] = hörnet ligger på snittet. */
function utanfor({ pos, tri }, dold) {
  const inuti = pos.map(dold);
  if (!inuti.includes(true)) return { nat: { pos, tri }, snitt: [] };
  const ny = [...pos], delat = new Map(), kvar = [];
  const mellan = (i, j) => { // i är utanför och j inne
    const nyckel = `${i},${j}`;
    if (!delat.has(nyckel)) {
      let [a, b] = [pos[i], pos[j]];
      for (let n = 0; n < 7; n++) { const m = a.map((v, k) => (v + b[k]) / 2); if (dold(m)) b = m; else a = m; }
      delat.set(nyckel, ny.push(a) - 1);
    }
    return delat.get(nyckel);
  };
  for (const t of tri) {
    const n = t.filter((i) => inuti[i]).length;
    if (n === 3) continue;
    if (!n) { kvar.push(t); continue; }
    const ensam = t.findIndex((i) => inuti[i] === (n === 1)), [a, b, c] = [0, 1, 2].map((k) => t[(ensam + k) % 3]);
    if (n === 2) kvar.push([a, mellan(a, b), mellan(a, c)]);
    else { const p = mellan(b, a), q = mellan(c, a); kvar.push([p, b, c], [p, c, q]); }
  }
  // Bara hörnen som används, så att de andra inte får en egen normal.
  const nr = new Map(), plats = (i) => { if (!nr.has(i)) nr.set(i, nr.size); return nr.get(i); };
  const nytt = kvar.map((t) => t.map(plats)), ordning = [...nr.keys()];
  return { nat: { pos: ordning.map((i) => ny[i]), tri: nytt }, snitt: ordning.map((i) => i >= pos.length) };
}

function genomHatten(delar, hatten) {
  // Det som är målat på delen har inget eget streck, det svarta behöver inget, och på hatten räcker formerna som har kontur.
  const hinder = hatten.filter((d) => d.kant > 0 && d.led === "huvud"), nat = hinder.map((h) => trianglar(h.nat)), dold = (p) => nat.some((h) => inne(p, h));
  const synliga = delar.map((d) => {
    // Med `over` skärs också det som är under brättet bort.
    const { nat: kvar, snitt } = utanfor(d.nat, (p) => p[1] > (d.over ?? Infinity) || dold(p));
    if (!d.kant || !kvar.tri.length) return { ...d, nat: kvar };
    // Konturen är lika bred som strecket där den möter det, och går inte in i hatten bredvid.
    const n = normaler(kvar);
    return { ...d, nat: kvar, kanter: kvar.pos.map((p, i) => (snitt[i] || dold(p.map((v, k) => v + n[i][k] * d.kant)) ? Math.min(d.kant, RING) : d.kant)) };
  });
  const former = delar.filter((d) => d.glod !== 0.5 && d.farg !== BLACK);
  return [...synliga.filter((d) => d.nat.tri.length), ...former.flatMap((d) => hinder.flatMap((h) => skarningar(d.nat, h.nat).filter(({ linje }) => linje.some((p) => p[1] <= (d.over ?? Infinity))).map((l) => streck(l, d.kant)))).filter(Boolean)];
}

export function medUppstick({ delar }, hatt, matt) {
  const hatten = hatt.delar(matt), uppe = delar(matt).filter((d) => d.uppstick), fot = Math.max(...uppe.flatMap((d) => d.nat.pos.map((p) => p[1])));
  const flyttade = uppe.flatMap((d) => { const s = stickUt(d, hatt, matt); return s ? [{ ...d, nat: { tri: d.nat.tri, pos: flytta(d.nat, s, fot) }, over: s.over }] : []; });
  return [...hatten, ...genomHatten(flyttade, hatten)];
}
