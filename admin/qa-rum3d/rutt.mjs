// Rutten figuren går i mätningen (#1013): från dörren ut till golvets alla hörn och tillbaka, runt möblerna. Den räknas ut
// ur rummet, så varje mätning går samma väg och ser hela rummet. Ren geometri, ingen DOM.
//   rutt(rum) → [{ x, z }]   [] när golvet är fullt. Går att gå runt, runt. Aldrig nära en dörr till ett annat rum: då hade ett annat rum mätts
import { dorrGolv, rumDorrar } from "../../src/rum3d/rum-dorrar.js";
import { skapaGolv } from "../../src/rum3d/rum-golv.js";

const RUTA = 0.25, HORN = 6, VID_DORR = 0.9;
const langd = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function rutt(rum) {
  const golv = skapaGolv(rum), { b, d } = rum.matt;
  const dorrar = rumDorrar(rum).map((o) => ({ ...dorrGolv(rum.matt, o.plats), till: o.till }));
  const rutor = [];
  for (let x = -b / 2 + RUTA; x < b / 2; x += RUTA) for (let z = -d / 2 + RUTA; z < d / 2; z += RUTA) {
    if (golv.fri(x, z) && !dorrar.some((o) => o.till !== null && langd(o, { x, z }) < VID_DORR)) rutor.push({ x, z });
  }
  if (!rutor.length) return [];
  const start = golv.narmast({ x: dorrar[0].x + dorrar[0].in.x * 0.7, z: dorrar[0].z + dorrar[0].in.z * 0.7 });
  /** Närmaste vägen från en ruta till alla andra. */
  const fran = (forsta) => {
    const via = new Map([[forsta, null]]), ko = [forsta];
    for (const r of ko) for (const n of rutor) if (!via.has(n) && langd(r, n) < RUTA + 0.01) { via.set(n, r); ko.push(n); }
    return via;
  };
  const forst = rutor.reduce((a, r) => (langd(r, start) < langd(a, start) ? r : a)), nas = [...fran(forst).keys()];
  // Hörnen: varje gång den ruta som ligger längst från dem som redan är valda.
  const horn = [forst];
  while (horn.length < Math.min(HORN, nas.length)) horn.push(nas.reduce((a, r) => (Math.min(...horn.map((h) => langd(h, r))) > Math.min(...horn.map((h) => langd(h, a))) ? r : a)));
  const rakt = (p, q) => {
    const n = Math.ceil(langd(p, q) / 0.05);
    return Array.from({ length: n }, (_, i) => (i + 1) / n).every((t) => golv.fri(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t));
  };
  const punkter = [];
  horn.forEach((h, i) => {
    const via = fran(h), vag = [];
    for (let r = horn[(i + 1) % horn.length]; r; r = via.get(r)) vag.unshift(r);
    for (let j = 0; j < vag.length - 1;) { // hoppa över punkter som går att gå rakt förbi
      let k = vag.length - 1;
      while (k > j + 1 && !rakt(vag[j], vag[k])) k--;
      punkter.push(vag[(j = k)]);
    }
  });
  return punkter;
}
