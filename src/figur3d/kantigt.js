// ============================================================================
// Figurerna i 3D (#1034): det kantiga. Lådor med runda hörn till roboten, och taggar till igelkotten och Taggroboten.
// Samma mått och nät som i nat.js.
//
//   ladaUr([x, y, bredd, höjd, rx], djup, z) → { c, halv, r }   en <rect> i bilden, till allt det andra
// ============================================================================

import { LINJE } from "./delar.js";
import { antal, kryss, langd, minus, rutnat, utat } from "./nat.js";

/** Lådan för en <rect> i bilden, halva konturen innanför. djup = halva djupet. */
export const ladaUr = ([x, y, b, h, rx], djup, z = 0, linje = LINJE) =>
  ({ c: [x + b / 2, y + h / 2, z], halv: [(b - linje) / 2, (h - linje) / 2, djup], r: rx - linje / 2 });

/**
 * Låda med runda hörn. c = mitten, halv = [halva bredden, höjden, djupet], r = hörnens radie. Sidorna är platta, så
 * hörnen får alla steg.
 */
export function lada({ c, halv, r }, steg = 4) {
  const n = antal(steg, 2), rr = halv.map((h) => Math.min(h, r)), inre = halv.map((h, i) => h - rr[i]);
  const nv = 2 * n + 3; // mitt på toppen, övre hörnen, nedre hörnen, mitt på botten
  return utat(rutnat(4 * (n + 1), nv, (_u, _v, i, j) => {
    if (j === 0 || j === nv) return [c[0], c[1] + (j ? halv[1] : -halv[1]), c[2]];
    const horn = Math.floor(i / (n + 1)) % 4, a = (horn + (i % (n + 1)) / n) * (Math.PI / 2), upp = j <= n + 1;
    const b = ((upp ? j - 1 : j - 2) / n) * (Math.PI / 2), sx = horn === 0 || horn === 3 ? 1 : -1, sz = horn < 2 ? 1 : -1;
    return [
      c[0] + sx * inre[0] + rr[0] * Math.sin(b) * Math.cos(a),
      c[1] + (upp ? -1 : 1) * inre[1] - rr[1] * Math.cos(b),
      c[2] + sz * inre[2] + rr[2] * Math.sin(b) * Math.sin(a),
    ];
  }));
}

/** Tagg: en kon från foten till spetsen. Botten är öppen och ska sitta inne i det taggen växer ur. */
export function tagg(fot, spets, r, sidor = 6) {
  const rikt = minus(spets, fot), l = langd(rikt), d = rikt.map((v) => v / l);
  const hjalp = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], s0 = kryss(d, hjalp), ls = langd(s0), s = s0.map((v) => v / ls), k = kryss(d, s);
  const varv = [[1, 0], [0.86, 0.2], [0, 1]];
  return utat(rutnat(antal(sidor, 4), 2, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, [t, w] = varv[j];
    return fot.map((v, i) => v + rikt[i] * t + r * w * (s[i] * Math.cos(a) + k[i] * Math.sin(a)));
  }));
}

/** Lådans framsida: platt på mitten och rund mot kanterna. */
export const ladYta = ({ c, halv, r }) => {
  const rr = halv.map((h) => Math.min(h, r)), over = (v, i) => Math.max(0, Math.abs(v - c[i]) - halv[i] + rr[i]) / rr[i];
  return (x, y) => c[2] + halv[2] - rr[2] + rr[2] * Math.sqrt(Math.max(0, 1 - over(x, 0) ** 2 - over(y, 1) ** 2));
};

const breddVid = ({ c, halv, r }, i) => (y) => {
  const [ri, ry] = [Math.min(halv[i], r), Math.min(halv[1], r)], over = Math.max(0, Math.abs(y - c[1]) - halv[1] + ry) / ry;
  return halv[i] - ri + ri * Math.sqrt(Math.max(0, 1 - over ** 2));
};
/** Lådan som huvud i matt (kulHuvud i fasten.js). */
export const ladHuvud = (l) =>
  ({ mitt: l.c, r: l.halv, topp: l.c[1] - l.halv[1], bredd: breddVid(l, 0), djup: breddVid(l, 2), yta: ladYta(l) });

/** Lådan som kropp i matt. runt går strax utanför de runda hörnen. */
export function ladKropp(l) {
  const [bredd, djup] = [breddVid(l, 0), breddVid(l, 2)], topp = l.c[1] - l.halv[1], N = 24, n = 4;
  return {
    profil: Array.from({ length: N + 1 }, (_, i) => { const y = topp + (2 * l.halv[1] * i) / N; return [i === 0 || i === N ? 0 : bredd(y), y]; }),
    djup: l.halv[2] / l.halv[0],
    yta: ladYta(l),
    runt(a, y) {
      const s = Math.sin(a), c = Math.cos(a), R = (Math.abs(s / bredd(y)) ** n + Math.abs(c / djup(y)) ** n) ** (-1 / n);
      return [R * s, R * c];
    },
  };
}
