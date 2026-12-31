// Figurerna i 3D (#1034, #1036): avståndet från en punkt till ett slutet nät, och en punkt sedd från en lyft arm. Rena tal.

export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const prick = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kryss = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const steg = (a, ab, v, ac = ab, w = 0) => [0, 1, 2].map((i) => a[i] + ab[i] * v + ac[i] * w);

/** Punkten på triangeln närmast p. */
function narmast(p, a, b, c) {
  const ab = minus(b, a), ac = minus(c, a), ap = minus(p, a), d1 = prick(ab, ap), d2 = prick(ac, ap);
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = minus(p, b), d3 = prick(ab, bp), d4 = prick(ac, bp);
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return steg(a, ab, d1 / (d1 - d3));
  const cp = minus(p, c), d5 = prick(ab, cp), d6 = prick(ac, cp);
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return steg(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return steg(b, minus(c, b), (d4 - d3) / (d4 - d3 + d5 - d6));
  const n = 1 / (va + vb + vc);
  return steg(a, ab, vb * n, ac, vc * n);
}
/** Avståndet till ett slutet nät, minus inne i det. Rymdvinkeln säger ute eller inne. */
export function avstand(p, { pos, tri }) {
  let kort = Infinity, vinkel = 0;
  for (const [i, j, k] of tri) {
    kort = Math.min(kort, Math.hypot(...minus(p, narmast(p, pos[i], pos[j], pos[k]))));
    const a = minus(pos[i], p), b = minus(pos[j], p), c = minus(pos[k], p), [la, lb, lc] = [a, b, c].map((v) => Math.hypot(...v));
    vinkel += Math.atan2(prick(a, kryss(b, c)), la * lb * lc + prick(a, b) * lc + prick(b, c) * la + prick(c, a) * lb);
  }
  return Math.abs(vinkel) > Math.PI ? -kort : kort;
}
/** Pärlans plats sedd från armen, som skelett.js vrider: först ut åt sidan, sedan framåt. */
export function franArmen(p, axel, ut, fram) {
  const x = p[0] - axel[0], y = axel[1] - p[1], z = p[2] - axel[2], y1 = y * Math.cos(fram) - z * Math.sin(fram);
  return [axel[0] + x * Math.cos(ut) + y1 * Math.sin(ut), axel[1] + x * Math.sin(ut) - y1 * Math.cos(ut), axel[2] + y * Math.sin(fram) + z * Math.cos(fram)];
}
