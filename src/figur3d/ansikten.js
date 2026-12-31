// ============================================================================
// Figurerna i 3D (#1037): det som ansiktssakerna delar. De ligger på figurens eget ansikte, på samma höjd som i dagens bild.
//
//   omkrets(matt, [y0, y1], val)   ett spänt band runt huvudet: utanpå ögonen, och utanpå nosen om val.nos
//   tatt(matt, [y0, y1])           ett varv som följer huvudet, också längs nosens sidor
//   framsida(matt, val)            ansiktets yta(x, y) med de kupiga ögonen
//   skal(matt, [y0, y1], luft)     ytan för en mask eller ett glas: välvd som huvudet, framför ögonen
//   skalmar, lins, bandet, ring    former
//
// Bakifrån syns ansiktssakerna inte i dagens bild. Skalmar slutar därför bakom örat och går in i huvudet där. Band går runt hela huvudet.
// ============================================================================

import { black, del, ritat } from "./delar.js";
import { kudde } from "./bildform.js";
import { antal, klam, mjuk, ror, rutnat, slinga, utat } from "./nat.js";

const G = Math.PI / 180;
/** Så långt fram ögat når utanför huvudet: buckla och lager i ogon() (delar.js). */
const OGAT = 3.1;

/** Går figurens egen luva utanför huvudet på höjden y? */
const vidBrattet = (brattet, y) => !!brattet && y > brattet.over && y < brattet.under;
/** Huvudets kant i hållet a (grader från rakt fram) på höjden y: [x från mitten, z]. En låda har fyrkantig omkrets. */
export function runtHuvudet({ huvud, hatt, ansikte: { brattet } }) {
  const n = hatt.platt ? 4 : 2;
  return (a, y) => {
    const utanpa = vidBrattet(brattet, y), s = Math.sin(a * G), c = Math.cos(a * G), b = utanpa ? brattet.bredd : huvud.bredd(y), d = utanpa ? brattet.djup : huvud.djup(y);
    if (b < 0.1 || d < 0.1) return [0, 0];
    const R = (Math.abs(s / b) ** n + Math.abs(c / d) ** n) ** (-1 / n);
    return [R * s, R * c];
  };
}

/** Så långt fram flyttas konturen, så att den inte går ner i ansiktet bakom saken. */
export const KANTFRAM = 2.6;

/** Sitter ögonen på standardhöjden? Grodans sitter ovanför glasögonen. */
export const vidOgonen = ({ ansikte: { ogon } }) => Math.abs(ogon.y - 34) < 6;

export function framsida({ huvud, ansikte: { yta, brattet, ogon: { y: oy, dx, r } } }, { nos = true, max = Infinity, tat = false } = {}) {
  const nosen = (tat && yta.tat) || yta;
  return (x, y) => {
    const h = huvud.yta(x, y), d = Math.hypot(Math.abs(x - 50) - dx, y - oy) / (r + 1.4), nara = Math.abs(oy - 34) < 6;
    const z = Math.max(nos ? Math.min(nosen(x, y), h + max) : h, vidBrattet(brattet, y) ? brattet.djup * Math.sqrt(Math.max(0, 1 - ((x - 50) / brattet.bredd) ** 2)) : 0);
    return d < 1 && nara ? Math.max(z, h + 1.1 + (OGAT - 1.1) * Math.sqrt(1 - d * d)) : z;
  };
}

/** Ett varv runt huvudet ur radien i hållet a (grader): vid(a, ut) = [x från mitten, z] i hållet a, z(x) = djupet mitt för x. */
function varv(radie) {
  const R = Array.from({ length: 73 }, (_, i) => radie(i * 5 - 180));
  const jamn = R.map((r, i) => Math.max(r, (r * 2 + R[(i + 71) % 72] + R[(i + 1) % 72]) / 4)); // hörnen rundas lite
  const vid = (a, ut = 0) => { const s = (a + 180) / 5, i = klam(Math.floor(s), 0, 71), r = jamn[i] + (jamn[i + 1] - jamn[i]) * (s - i) + ut; return [r * Math.sin(a * G), r * Math.cos(a * G)]; };
  const linje = Array.from({ length: 73 }, (_, i) => vid(i * 2.5 - 90));
  return { vid, z: (x) => vidX(linje, x - 50) };
}
/** Linjens höjd vid u. Punkterna [u, v] går från vänster till höger. */
function vidX(linje, u) {
  const i = linje.findIndex(([q]) => q >= u);
  if (i < 1) return i ? linje.at(-1)[1] : linje[0][1];
  const [[x0, z0], [x1, z1]] = [linje[i - 1], linje[i]];
  return z0 + ((z1 - z0) * (u - x0)) / (x1 - x0 || 1);
}
/** Strålen från mitten i hållet a mot en rad punkter: avståndet, eller 0. */
function motLinjen(p, a) {
  const s = Math.sin(a * G), c = Math.cos(a * G);
  let langst = 0;
  for (let i = 1; i < p.length; i++) {
    const [x0, z0] = p[i - 1], [x1, z1] = p[i], ex = x1 - x0, ez = z1 - z0, nam = s * ez - c * ex;
    if (Math.abs(nam) < 1e-9) continue;
    const R = (x0 * ez - z0 * ex) / nam, w = (x0 * c - z0 * s) / nam;
    if (R > langst && w >= -1e-6 && w <= 1 + 1e-6) langst = R;
  }
  return langst;
}
const fem = ([y0, y1]) => [0, 1, 2, 3, 4].map((j) => y0 + ((y1 - y0) * j) / 4);

/**
 * Som ett band som är spänt runt huvudet mellan två höjder. Svarar som varv().
 * nos = bandet går utanpå nosen, näbben eller snabeln.
 */
export function omkrets(matt, hojder, { nos = false } = {}) {
  const runt = runtHuvudet(matt), fram = framsida(matt, { nos }), p = [];
  for (const y of fem(hojder)) {
    for (let a = -180; a < 180; a += 7.5) p.push(runt(a, y));
    for (let x = -20; x <= 20; x++) { const z = fram(50 + x, y); if (z > 0) p.push([x, z]); }
  }
  // Det konvexa höljet: så ligger ett spänt band.
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const over = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const halva = (lista) => lista.reduce((h, q) => { while (h.length > 1 && over(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); return h; }, []);
  const hel = [...halva(p).slice(0, -1), ...halva([...p].reverse())];
  return varv((a) => motLinjen(hel, a));
}

/**
 * Tätt mot ansiktet mellan två höjder: upp på nosen eller näbben och ner längs dess sidor till kinderna. Svarar som varv(), och
 * med yta(x, y, lyft) för det som ska följa ansiktet också uppifrån och ner. lyft = så långt utanför, rakt ut från ytan. brant = hur brant det får gå från nosen ner mot kinden.
 */
export function tatt(matt, [y0, y1], { brant = 1.6 } = {}) {
  const runt = runtHuvudet(matt), fram = framsida(matt, { tat: true }), N = 8, ys = Array.from({ length: N + 1 }, (_, j) => y0 + ((y1 - y0) * j) / N);
  const xs = Array.from({ length: 89 }, (_, i) => i / 2 - 22);
  const rader = ys.map((y) => { const z = xs.map((x) => fram(50 + x, y)); return xs.map((x) => [x, Math.max(...xs.map((q, k) => z[k] - brant * Math.abs(x - q)))]); });
  const linje = xs.map((x, i) => [x, Math.max(...rader.map((rad) => rad[i][1]))]), framfor = linje.filter(([, z]) => z > 0);
  const hojd = (x, y) => {
    const s = klam((y - y0) / (y1 - y0)) * N, j = Math.min(N - 1, Math.floor(s)), [a, b] = [rader[j], rader[j + 1]].map((rad) => vidX(rad, x - 50));
    return a + (b - a) * (s - j);
  };
  return {
    ...varv((a) => Math.max(...ys.map((y) => Math.hypot(...runt(a, y))), Math.abs(a) < 90 ? motLinjen(framfor, a) : 0)),
    z: (x) => vidX(linje, x - 50),
    yta: (x, y, lyft = 0) => hojd(x, y) + lyft * Math.min(2, Math.hypot(1, hojd(x + 0.5, y) - hojd(x - 0.5, y))),
  };
}

/**
 * Ytan som masker och glas ligger på: välvd som huvudet och framför ögonen. En näbb eller nos sticker ut under eller genom
 * den; är nosen låg välver sig ytan över den. nos = false: formen går runt nosen, så den räknas inte.
 */
export function skal(matt, hojder, luft = 1, nos = true) {
  const { z } = omkrets(matt, hojder), fram = framsida(matt, { nos, max: vidOgonen(matt) ? 3 : Infinity });
  return (x, y) => Math.max(z(x), fram(x, y)) + luft;
}

/** Ett glas eller en mask ur bildens path, med ytan för det som målas på den. kant = bildens streck. */
export function lins(d, mitt, yta, farg, kant, { tjock = 0.9, ...val } = {}) {
  const nat = kudde(d, mitt, { z: yta, fram: tjock, bak: tjock, inn: kant / 2, varv: 5, ...val });
  return { del: del("huvud", nat, farg, { kant, fram: KANTFRAM }), yta: nat.yta };
}

/** Ett eget streck längs en sluten kant [[x, y] …] på höjden z(x, y), där en vanlig kontur hade gått ner i ansiktet. */
export const kantstreck = (kant, z, bredd) => black("huvud", slinga([...kant, kant[0]].map(([x, y]) => [x, y, z(x, y)]), bredd / 2, 6));

/** Skalmarna: från glasets kant (x från mitten) bakåt längs huvudet, till bakom örat. */
export function skalmar(matt, { x, y, ner = y, yta, r, farg }) {
  const runt = runtHuvudet(matt), langs = [35, 50, 62, 74, 86, 96].map((a) => { const [b, z] = runt(a, ner), l = Math.hypot(b, z), ut = a > 90 ? -0.6 : r + 0.5; return [b * (1 + ut / l), z * (1 + ut / l)]; }).filter(([b]) => b > x + 0.8);
  return [-1, 1].map((d) => {
    const p = [[50 + d * x, y, yta(50 + d * x, y)], ...langs.map(([b, z]) => [50 + d * b, ner, Math.min(z, yta(50 + d * x, y))])];
    return ritat("huvud", ror(p, r, { nu: 6, nv: 12 }), farg ?? "#3B3350", farg ? { glod: 0.5 } : { glod: 2 });
  });
}

/** Ett streck i färg längs ytan, runt i genomskärning. Utan färg är det svart. */
export const trad = (p, yta, bredd, farg, nv = 10) => {
  const nat = ror(p.map(([x, y]) => [x, y, yta(x, y)]), bredd / 2, { nu: 6, nv });
  return farg ? ritat("huvud", nat, farg, { glod: 0.5 }) : black("huvud", nat);
};

/**
 * Ett band runt hela huvudet. mitt(s) = höjden, s = −1 till 1 från vänster till höger i bilden. halv = [halva höjden, tjockleken].
 * kant = streckets bredd: ett svart band under det färgade, för en vanlig kontur hamnar inne i huvudet.
 * slut = graderna från rakt fram där bandet går in under figurens man eller taggar.
 */
export function bandet(kring, mitt, [hog, tjock], farg, kant, { nu = 56, slut, val = {} } = {}) {
  const n = antal(nu, 28), runt = (h, t) => utat(rutnat(n, antal(8, 6), (u, v) => {
    const a = 360 * u - 180, w = v * 2 * Math.PI, [x, z] = kring.vid(a, t * (1 + Math.cos(w)) - (slut ? 6 * mjuk(slut, slut + 12, Math.abs(a)) : 0));
    return [50 + x, mitt(Math.sin(a * G)) + h * Math.sin(w), z];
  }));
  return [del("huvud", runt(hog, tjock), farg, { kant, ...val }), ...(kant ? [black("huvud", runt(hog + kant, tjock * 0.6))] : [])];
}
