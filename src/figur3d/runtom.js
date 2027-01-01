// ============================================================================
// Figurerna i 3D (#1035): det som går runt kroppen, huvudet, armen eller foten. Lindor, halsband, bälten, hår och glasyr.
//
// En yta runtom är { bredd(y), djup(y) }: halva bredden och djupet på höjden y. a = grader från rakt fram, som i halsbandet.
// ============================================================================

import { LINJE, STDKROPP, TUNN, black, ritat } from "./delar.js";
import { kulHuvud } from "./fasten.js";
import { fyll, kudde, oval, pa, streck } from "./bildform.js";
import { agg, antal, kryss, langd, radieVid, rutnat, slinga } from "./nat.js";
import { DJUP, HUVUD } from "./standard.js";

const G = Math.PI / 180;
export const KROPPEN = { bredd: (y) => radieVid(STDKROPP, y), djup: (y) => radieVid(STDKROPP, y) * DJUP };
export const HUVUDET = kulHuvud(...HUVUD);
/** En platt remsa i den enklare formen skär ner i ytan, så den ligger lite högre där. */
const over = (lyft) => (antal(10) < 10 ? 2 * lyft : lyft);

/** Punkten på ytan i hållet a, `ut` utanför den. */
export const vid = ({ bredd, djup }, a, y, ut = 0) => [50 + (bredd(y) + ut) * Math.sin(a * G), y, (djup(y) + ut) * Math.cos(a * G)];

/** En remsa runt ytan mellan höjderna uppe(s) och nere(s), s = −1 till 1 från vänster till höger i bilden. */
export function remsa(led, yta, uppe, nere, farg, { fran = -180, till = 180, lyft = 0.6, nu = 28, nv = 2, ...val } = {}) {
  const ut = over(lyft);
  return ritat(led, rutnat(antal(nu, 14), antal(nv, 1), (u, v) => {
    const a = fran + (till - fran) * u, s = Math.sin(a * G), y0 = uppe(s, a);
    return vid(yta, a, y0 + (nere(s, a) - y0) * v, ut);
  }), farg, { glod: 0.5, ...val });
}
/** Ett band med jämn bredd. mitt = höjden fram, sida = hur mycket högre det är ute vid sidorna, lut = lägre till höger. */
export const band = (led, yta, mitt, bredd, farg, { sida = 0, lut = 0, ...val } = {}) => {
  const y = (s) => mitt - sida * s * s + lut * s;
  return remsa(led, yta, (s) => y(s) - bredd / 2, (s) => y(s) + bredd / 2, farg, val);
};

/** Ring runt en arm eller en fot. axel = armens riktning, r = [radien, radien på djupet] */
export function ring(led, c, axel, r, tjock, farg, steg = 12) {
  const n = antal(steg, 8), l = langd(axel), d = axel.map((v) => v / l), u = kryss(d, [0, 0, 1]), lu = langd(u), s = u.map((v) => v / lu), w = kryss(d, s);
  const p = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI; return c.map((v, k) => v + r[0] * Math.cos(a) * s[k] + r[1] * Math.sin(a) * w[k]); });
  return ritat(led, slinga(p, tjock / 2), farg, { glod: 0.5 });
}

/** Ett färgat streck på en yta. sida −1 = på baksidan. */
export const farglinje = (led, punkter, yta, bredd, farg, val = {}) => ritat(led, pa(streck(punkter, bredd), yta, 0.6, val.sida), farg, { glod: 0.6 });

/**
 * Hår eller en luva: huvudets kula en bit utanpå, från hjässan ner till en kant, med ett streck längs kanten.
 * kant(a) = grader från hjässan till kanten i hållet a.
 */
export function harfall(kant, farg, { lyft = 1, streckad = true, nu = 36, nv = 8 } = {}) {
  const [c, r] = HUVUD, punkt = (a, b, ut) => [c[0] + (r[0] + ut) * Math.sin(b * G) * Math.sin(a * G), c[1] - (r[1] + ut) * Math.cos(b * G), (r[2] + ut) * Math.sin(b * G) * Math.cos(a * G)];
  const N = antal(nu, 18), runt = Array.from({ length: N + 1 }, (_, i) => { const a = -180 + (360 * i) / N; return punkt(a, kant(a), lyft); });
  const nat = rutnat(N, antal(nv, 5), (u, v) => { const a = -180 + 360 * u; return punkt(a, kant(a) * v, over(lyft)); });
  return [ritat("huvud", nat, farg), ...(streckad ? [black("huvud", slinga(runt, (LINJE - 0.4) / 2))] : [])];
}

/** Figurens eget halsband: ett rör tätt mot kroppen, lägre fram än vid sidorna. */
export function halsring(mitt, sida, bredd, farg) {
  const N = antal(28, 16), p = Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * 360, s = Math.sin(a * G); return vid(KROPPEN, a, mitt - sida * s * s, 0.2); });
  return ritat("bal", slinga(p, bredd / 2, 6), farg, { glod: 0.5 });
}

/** En kupig knapp eller bjällra på magen, med ett streck runt om som ligger på ytan. r = radien i bilden. */
export function knapp(y, r, farg, yta) {
  const kant = pa(fyll(oval(50, y, r + TUNN / 2, r + TUNN / 2, 18), [50, y], 2), yta, 0.5);
  return [black("bal", kant), ritat("bal", agg([50, y, yta(50, y) + 0.4], [r - TUNN / 2, r - TUNN / 2, 1.9], 12, 6), farg, { glod: 0.5 })];
}

/** Något platt av tyg: en kudde med ett eget streck runt om, som syns också när tyget ligger tätt mot kroppen. */
export const tyg = (led, d, mitt, farg, z, steg = 4) =>
  [black(led, kudde(d, mitt, { z: (x, y) => z(x, y) - 0.4, fram: 0.8, inn: -TUNN / 2, steg, varv: 2 })), ritat(led, kudde(d, mitt, { z, fram: 1.5, bak: 0.8, inn: TUNN / 2, steg, varv: 2 }), farg)];
