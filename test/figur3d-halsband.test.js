// Figurerna i 3D (#1034): pärlhalsbandet mot armarna och vingarna i alla rörelser. Varje pärla ska vara hel utanför armen
// eller helt dold i den. Räknas i armens egen ställning, så att bara pärlorna flyttas och inte hela armen.
import test from "node:test";
import assert from "node:assert/strict";
import { recept as halsband } from "../src/figur3d/plagg/parlhalsband.js";
import { REGISTER } from "../src/figur3d/register.js";
import { RORELSER, stallning } from "../src/figur3d/rorelser.js";

const G = Math.PI / 180, KANT = 1.6; // pärlornas kontur
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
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
function avstand(p, { pos, tri }) {
  let kort = Infinity, vinkel = 0;
  for (const [i, j, k] of tri) {
    kort = Math.min(kort, Math.hypot(...minus(p, narmast(p, pos[i], pos[j], pos[k]))));
    const a = minus(pos[i], p), b = minus(pos[j], p), c = minus(pos[k], p), [la, lb, lc] = [a, b, c].map((v) => Math.hypot(...v));
    vinkel += Math.atan2(prick(a, kryss(b, c)), la * lb * lc + prick(a, b) * lc + prick(b, c) * la + prick(c, a) * lb);
  }
  return Math.abs(vinkel) > Math.PI ? -kort : kort;
}
/** Pärlans plats sedd från armen, som skelett.js vrider: först ut åt sidan, sedan framåt. */
function franArmen(p, axel, ut, fram) {
  const x = p[0] - axel[0], y = axel[1] - p[1], z = p[2] - axel[2], y1 = y * Math.cos(fram) - z * Math.sin(fram);
  return [axel[0] + x * Math.cos(ut) + y1 * Math.sin(ut), axel[1] + x * Math.sin(ut) - y1 * Math.cos(ut), axel[2] + y * Math.sin(fram) + z * Math.cos(fram)];
}
const parla = ({ nat: { pos } }) => {
  const [min, max] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(...pos.map((p) => p[k]))));
  return { mitt: min.map((v, k) => (v + max[k]) / 2), r: (max[0] - min[0]) / 2 };
};

const alla = Object.entries(REGISTER.figurer).map(([id, ladda]) => [id, ladda]);
for (const [id, senare] of Object.entries(REGISTER.utveckling)) for (const [namn, ladda] of Object.entries(senare)) alla.push([`${id} ${namn}`, ladda]);
// Tiderna då armen är som mest ute i varje rörelse, och ställningarna på vägen dit.
const TIDER = { sta: [0, 0.7], ga: [0, 0.1, 0.21, 0.42, 0.63, 0.75], hoppa: [0.4, 0.5, 0.65, 0.8], sitta: [0], sova: [0], vinka: [0, 0.17, 0.35, 0.52] };

test("tiderna gäller alla rörelser och når den högsta armen", async () => {
  assert.deepEqual(Object.keys(TIDER), Object.keys(RORELSER));
  const { matt } = (await REGISTER.figurer.fox()).recept, hogst = (r, tider) => Math.max(...tider.map((t) => stallning(r, t, matt).armH.ut / G));
  const tatt = Array.from({ length: 131 }, (_, i) => i / 100);
  for (const r of ["hoppa", "vinka"]) assert.ok(hogst(r, TIDER[r]) > hogst(r, tatt) - 1, r);
});

for (const [namn, ladda] of alla) {
  test(`${namn}: pärlorna är hela utanför armarna eller helt dolda, i alla rörelser`, async () => {
    const { matt, delar } = (await ladda()).recept, lista = delar(matt), parlor = halsband.delar(matt).slice(1).map(parla);
    assert.ok(parlor.length >= 14);
    const fel = [];
    for (const [arm, sida] of [["armV", 1], ["armH", -1]]) {
      const nat = lista.filter((d) => d.led === arm).map((d) => d.nat), axel = matt.leder[arm].vid;
      const rackvidd = Math.max(...nat.flatMap((n) => n.pos.map((p) => Math.hypot(...minus(p, axel))))) + 5;
      for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) {
        const { ut, fram } = stallning(rorelse, t, matt)[arm];
        for (const { mitt, r } of parlor) {
          if (Math.hypot(...minus(mitt, axel)) > rackvidd) continue;
          const p = franArmen(mitt, axel, sida * (matt.vila[arm] * G - ut), fram), avst = Math.min(...nat.map((n) => avstand(p, n)));
          if (avst < r - 0.05 && avst > -(r + KANT)) fel.push(`${arm} ${rorelse} ${t}: pärlan vid ${Math.round(Math.atan2(mitt[0] - 50, mitt[2]) / G)}° är ${(r - avst).toFixed(1)} inne`);
        }
      }
    }
    assert.deepEqual(fel, []);
  });
}
