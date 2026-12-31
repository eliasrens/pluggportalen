// Figurerna i 3D (#1036): hur mycket som syns framifrån, i bildens mått i kvadrat. En liten djupbuffert i rena tal.
import { normaler } from "../../src/figur3d/nat.js";

const DEL = 2, X0 = 10, Y0 = -14, B = 80 * DEL, H = 40 * DEL; // rutor per mått, och utsnittet runt huvudets övre halva

/** Varje ruta får numret på den del som syns där, -1 = ingen. Som i bygg.js: fyllningen framifrån, konturen från insidan. topp = utsnittets överkant. Konturen får numret kantnr(nr). */
export function synligt(delar, topp = Y0, kantnr = (nr) => nr) {
  const djup = new Float64Array(B * H).fill(-Infinity), vem = new Int16Array(B * H).fill(-1);
  const rita = (pos, tri, nr, vand) => {
    for (const [a, b, c] of tri) {
      const [p, q, r] = vand ? [pos[a], pos[c], pos[b]] : [pos[a], pos[b], pos[c]];
      const yta = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      if (yta <= 1e-9) continue; // vänd bort
      const x0 = Math.max(0, Math.floor((Math.min(p[0], q[0], r[0]) - X0) * DEL)), x1 = Math.min(B - 1, Math.ceil((Math.max(p[0], q[0], r[0]) - X0) * DEL));
      const y0 = Math.max(0, Math.floor((Math.min(p[1], q[1], r[1]) - topp) * DEL)), y1 = Math.min(H - 1, Math.ceil((Math.max(p[1], q[1], r[1]) - topp) * DEL));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const x = X0 + (i + 0.5) / DEL, y = topp + (j + 0.5) / DEL;
        const u = ((q[0] - x) * (r[1] - y) - (q[1] - y) * (r[0] - x)) / yta, v = ((r[0] - x) * (p[1] - y) - (r[1] - y) * (p[0] - x)) / yta, w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const z = u * p[2] + v * q[2] + w * r[2], k = j * B + i;
        if (z > djup[k]) { djup[k] = z; vem[k] = nr; }
      }
    }
  };
  delar.forEach((d, nr) => {
    if (d.genom !== undefined) return;
    rita(d.nat.pos, d.nat.tri, nr, false);
    if (!d.kant) return;
    const n = normaler(d.nat), ut = (i) => d.kanter?.[i] ?? d.kant;
    rita(d.nat.pos.map((p, i) => [p[0] + n[i][0] * ut(i), p[1] + n[i][1] * ut(i), p[2] + n[i][2] * ut(i) + (d.fram ?? 0)]), d.nat.tri, kantnr(nr), true);
  });
  return vem;
}
/** Figuren vänd med ryggen fram. */
export const bakifran = (delar) => delar.map((d) => ({ ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map(([x, y, z]) => [100 - x, y, -z]) } }));
/** Figuren vriden så många grader på provsidan. */
export const vriden = (delar, grader) => {
  const s = Math.sin((grader * Math.PI) / 180), c = Math.cos((grader * Math.PI) / 180);
  return delar.map((d) => ({ ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map(([x, y, z]) => [50 + (x - 50) * c + z * s, y, z * c - (x - 50) * s]) } }));
};
/** Är det svart i bilden i punkten (x, y)? Svarar med en funktion. */
export function svartI(delar, morkt, topp) {
  const STRECK = 9999, vem = synligt(delar, topp, () => STRECK);
  return (x, y) => { const v = vem[Math.floor((y - topp) * DEL) * B + Math.floor((x - X0) * DEL)]; return v === STRECK || (v >= 0 && morkt(delar[v])); };
}
/** Så lång kant där plaggets första del möter något ljust på figuren utan streck emellan, i bildens mått. */
export function utanStreck(plagg, kropp, morkt, topp) {
  const STRECK = 9999, delar = [...plagg, ...kropp], vem = synligt(delar, topp, () => STRECK), ljus = (v) => v >= plagg.length && v !== STRECK && !morkt(delar[v]);
  let n = 0;
  vem.forEach((v, k) => { if (v === 0) for (const g of [k - 1, k + 1, k - B, k + B]) if (ljus(vem[g] ?? -1)) n++; });
  return n / DEL;
}
/** Så stor yta där något av delarna med numren `nr` syns, i bildens mått i kvadrat. */
export const yta = (vem, nr) => vem.reduce((n, v) => n + (v >= 0 && nr(v) ? 1 : 0), 0) / DEL ** 2;
/** Ytan av `uppe` bredvid hatten, räknat med hattens kontur, och utanför huvudet: ute(x, y). kropp = det andra som skymmer. */
export function synligYta(kropp, hatten, uppe, ute) {
  const vem = synligt([...uppe, ...kropp, ...hatten]), skymt = synligt(hatten);
  let n = 0;
  vem.forEach((nr, k) => { if (nr >= 0 && nr < uppe.length && skymt[k] < 0 && ute(X0 + ((k % B) + 0.5) / DEL, Y0 + (Math.floor(k / B) + 0.5) / DEL)) n++; });
  return n / DEL ** 2;
}
