// Figurerna i 3D (#1038): hur långt en ryggsak når när figuren sitter och sover, i meter. Det är tabellen i docs/FIGURER-3D.md.
import { normaler } from "../../src/figur3d/nat.js";
import { HOJDER, stallning } from "../../src/figur3d/rorelser.js";
import { ligglage } from "../../src/figur3d/ryggsaker.js";
import { stallbar } from "./figur3d-krock.js";

/** Svansen svänger med sin(1,7 t) och tyget följer med. Här vänder den, och här är den i mitten. */
export const SITTTIDER = [0, 0.924, 2.772];

/** Delarna så som de ligger i ställningen, i världen: x åt höger, y nedåt som i bilden, z framåt, i bildens mått. */
export function lagda(s, delar) {
  const flytt = {};
  return delar.map((d) => {
    const led = typeof d.led === "function" ? d.led : () => [[d.led, 1]];
    return { ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map((p) => {
      const v = [0, 0, 0];
      for (const [l, vikt] of led(p[1])) if (vikt) (flytt[l] ??= s.flytt(l))(p).forEach((w, k) => { v[k] += w * vikt; });
      return [v[0], -v[1], v[2]];
    }) } };
  });
}

/** Hörnen med konturen, i världen, i bildens mått. */
function hornen(s, delar) {
  const flytt = {}, ut = [];
  for (const d of delar) {
    const n = normaler(d.nat), led = typeof d.led === "function" ? d.led : () => [[d.led, 1]];
    d.nat.pos.forEach((p, i) => {
      const q = p.map((v, k) => v + n[i][k] * d.kant), v = [0, 0, 0];
      for (const [l, vikt] of led(p[1])) if (vikt) (flytt[l] ??= s.flytt(l))(q).forEach((w, k) => { v[k] += w * vikt; });
      ut.push(v);
    });
  }
  return ut;
}
const storst = (p, f) => p.reduce((m, v) => Math.max(m, f(v)), -Infinity) / 80;

export function rackvidd(T, figur, sak, tider = SITTTIDER) {
  const { matt } = figur, s = stallbar(T, matt), delar = sak.delar(matt, { figur }).filter((d) => !d.faste);
  const satt = tider.flatMap((t) => { s.stall(stallning("sitta", t, matt)); return hornen(s, delar); });
  s.stall(stallning("sova", 0, matt), 0, ligglage(sak, delar, matt));
  const sover = hornen(s, delar), sida = ([x]) => Math.abs(x);
  return {
    bak: storst(satt, (v) => -v[2]), sida: storst(satt, sida), under: -storst(satt, (v) => HOJDER.sitta - v[1]),
    sovSida: storst(sover, sida), sovUpp: storst(sover, (v) => v[1] - HOJDER.sova),
  };
}
