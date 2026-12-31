// Mäter det som ritas i 3D-rummet: flimmer(T, delar) och raknare(scen, kvar). T = three-modulen.
import { byggSak } from "../../src/rum3d/rum-bygg.js";

/** Ytor i olika färg som ligger i samma plan ytterst på saken, sedda rakt från sidorna och uppifrån. De flimrar när kameran rör sig. */
export function flimmer(T, delar) {
  const RUTNAT = 0.01, SAMMA = 0.0005, geo = byggSak(T, delar), p = geo.attributes.position, c = geo.attributes.color, ut = [];
  const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), n = new T.Vector3();
  // [namn, axeln man ser längs, från vilket håll, de två andra axlarna]
  for (const [namn, djup, hall, u, v] of [["höger", "x", 1, "y", "z"], ["vänster", "x", -1, "y", "z"], ["ovan", "y", 1, "x", "z"], ["fram", "z", 1, "x", "y"], ["bak", "z", -1, "x", "y"]]) {
    const rutor = new Map(); // ruta → { ytterst, plana: [[djup, färg]] }
    for (let i = 0; i < geo.userData.kropp; i += 3) {
      [a, b, d].forEach((h, j) => h.fromBufferAttribute(p, i + j));
      n.copy(b).sub(a).cross(d.clone().sub(a)).normalize();
      if (!(n[djup] * hall > 0.01)) continue; // baksidor ritas inte
      const farg = [c.getX(i), c.getY(i), c.getZ(i)].map((t) => t.toFixed(3)).join(), plan = n[djup] * hall > 0.9999;
      const yta = (b[u] - a[u]) * (d[v] - a[v]) - (d[u] - a[u]) * (b[v] - a[v]);
      const [u0, u1, v0, v1] = [u, v].flatMap((k) => [Math.min(a[k], b[k], d[k]), Math.max(a[k], b[k], d[k])]);
      for (let gu = Math.ceil(u0 / RUTNAT - 0.37); (gu + 0.37) * RUTNAT <= u1; gu++) for (let gv = Math.ceil(v0 / RUTNAT - 0.41); (gv + 0.41) * RUTNAT <= v1; gv++) {
        const pu = (gu + 0.37) * RUTNAT, pv = (gv + 0.41) * RUTNAT;
        const wb = ((pu - a[u]) * (d[v] - a[v]) - (d[u] - a[u]) * (pv - a[v])) / yta, wd = ((b[u] - a[u]) * (pv - a[v]) - (pu - a[u]) * (b[v] - a[v])) / yta;
        if (wb < 0 || wd < 0 || wb + wd > 1) continue;
        const langst = hall * (a[djup] + wb * (b[djup] - a[djup]) + wd * (d[djup] - a[djup])), nyckel = `${gu},${gv}`;
        const ruta = rutor.get(nyckel) ?? rutor.set(nyckel, { ytterst: -Infinity, plana: [] }).get(nyckel);
        ruta.ytterst = Math.max(ruta.ytterst, langst);
        if (plan) ruta.plana.push([langst, farg]);
      }
    }
    let antal = 0;
    for (const { ytterst, plana } of rutor.values()) if (new Set(plana.filter(([l]) => l > ytterst - SAMMA).map(([, f]) => f)).size > 1) antal++;
    if (antal) ut.push(`${namn}: ${antal} cm²`);
  }
  return ut.join(", ");
}

/** Räknar allt på grafikkortet som skapas och som släpps: former, material och bilder. */
export function raknare(scen, kvar) {
  scen.tre.scen.traverse((o) => {
    if (!o.isMesh) return;
    for (const r of [o.geometry, o.material, o.material.map]) {
      if (!r || kvar.has(r)) continue;
      kvar.add(r);
      r.addEventListener("dispose", () => kvar.delete(r));
    }
  });
}
