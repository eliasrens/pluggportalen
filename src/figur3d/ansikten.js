// ============================================================================
// Figurerna i 3D (#1037): det som ansiktssakerna delar. De ligger på figurens eget ansikte, på samma höjd som i dagens bild.
//
//   omkrets(matt, [y0, y1], val)   ett spänt band runt huvudet: utanpå ögonen, och utanpå nosen om val.nos
//   framsida(matt, val)            ansiktets yta(x, y) med de kupiga ögonen
//   skal(matt, [y0, y1], luft)     ytan för en mask eller ett glas: välvd som huvudet, framför ögonen
//   skalmar, lins, bandet, ring    former
//
// Bakifrån syns ansiktssakerna inte i dagens bild. Skalmar och band slutar därför bakom örat och går in i huvudet där.
// ============================================================================

import { black, del, ritat } from "./delar.js";
import { antal, klam, kudde, ror, rutnat, utat } from "./nat.js";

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

export function framsida({ huvud, ansikte: { yta, brattet, ogon: { y: oy, dx, r } } }, { nos = true, max = Infinity } = {}) {
  return (x, y) => {
    const h = huvud.yta(x, y), d = Math.hypot(Math.abs(x - 50) - dx, y - oy) / (r + 1.4), nara = Math.abs(oy - 34) < 6;
    const z = Math.max(nos ? Math.min(yta(x, y), h + max) : h, vidBrattet(brattet, y) ? brattet.djup * Math.sqrt(Math.max(0, 1 - ((x - 50) / brattet.bredd) ** 2)) : 0);
    return d < 1 && nara ? Math.max(z, h + 1.1 + (OGAT - 1.1) * Math.sqrt(1 - d * d)) : z;
  };
}

/**
 * Som ett band som är spänt runt huvudet mellan två höjder. vid(a, ut) = [x från mitten, z] i hållet a, z(x) = djupet mitt för x.
 * nos = bandet går utanpå nosen, näbben eller snabeln.
 */
export function omkrets(matt, [y0, y1], { nos = false } = {}) {
  const runt = runtHuvudet(matt), fram = framsida(matt, { nos }), p = [];
  for (let j = 0; j <= 4; j++) {
    const y = y0 + ((y1 - y0) * j) / 4;
    for (let a = -180; a < 180; a += 7.5) p.push(runt(a, y));
    for (let x = -20; x <= 20; x++) { const z = fram(50 + x, y); if (z > 0) p.push([x, z]); }
  }
  // Det konvexa höljet: så ligger ett spänt band.
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const over = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const halva = (lista) => lista.reduce((h, q) => { while (h.length > 1 && over(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); return h; }, []);
  const hel = [...halva(p).slice(0, -1), ...halva([...p].reverse()).slice(0, -1)];
  const radie = (a) => {
    const s = Math.sin(a * G), c = Math.cos(a * G);
    for (let i = 0; i < hel.length; i++) {
      const [x0, z0] = hel[i], [x1, z1] = hel[(i + 1) % hel.length], ex = x1 - x0, ez = z1 - z0, nam = s * ez - c * ex;
      if (Math.abs(nam) < 1e-9) continue;
      const R = (x0 * ez - z0 * ex) / nam, w = (x0 * c - z0 * s) / nam;
      if (R > 0 && w >= -1e-6 && w <= 1 + 1e-6) return R;
    }
    return 0;
  };
  const R = Array.from({ length: 73 }, (_, i) => radie(i * 5 - 180));
  const jamn = R.map((r, i) => Math.max(r, (r * 2 + R[(i + 71) % 72] + R[(i + 1) % 72]) / 4)); // hörnen rundas lite
  const vid = (a, ut = 0) => { const s = (a + 180) / 5, i = klam(Math.floor(s), 0, 71), r = jamn[i] + (jamn[i + 1] - jamn[i]) * (s - i) + ut; return [r * Math.sin(a * G), r * Math.cos(a * G)]; };
  const linje = Array.from({ length: 73 }, (_, i) => vid(i * 2.5 - 90));
  return {
    vid,
    z(x) {
      const u = x - 50, i = linje.findIndex(([q]) => q >= u);
      if (i < 1) return i ? linje.at(-1)[1] : linje[0][1];
      const [[x0, z0], [x1, z1]] = [linje[i - 1], linje[i]];
      return z0 + ((z1 - z0) * (u - x0)) / (x1 - x0 || 1);
    },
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
 * Ett band från öra till öra. mitt(s) = höjden, s = −1 till 1 från vänster till höger i bilden. halv = [halva höjden, tjockleken].
 * Ändarna går in i huvudet bakom öronen.
 */
export function bandet(kring, mitt, [hog, tjock], farg, kant, { till = 100, nu = 40, val = {} } = {}) {
  const n = antal(nu, 18), punkt = (a, w) => {
    const inat = Math.max(0, Math.abs(a) - till + 22) / 22, [x, z] = kring.vid(a, tjock * (1 + Math.cos(w)) - (tjock * 2 + 3) * inat);
    return [50 + x, mitt(Math.sin(a * G)) + hog * Math.sin(w), z];
  };
  return del("huvud", utat(rutnat(n, antal(8, 6), (u, v) => punkt(-till + 2 * till * u, v * 2 * Math.PI))), farg, { kant, fram: KANTFRAM, ...val });
}
