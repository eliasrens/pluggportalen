// ============================================================================
// Hjälp till testerna av sakerna i vattnet (#977): spelar på banan utan att rita, och räknar ut
// vad som syns och vad som täcker vad.
//   spela({ yta, antal, hopp, varje, efterHopp })   slumpade hopp med spelets tider
//   holje(bana, sak), syns(bana, sak)               saken på skärmen
//   overlapp(a, b)                                  px som två konvexa figurer går in i varandra
// ============================================================================

import { seededRng } from "../../src/mult/generator.js";
import { skapaBana } from "../../src/hopp/hopp-bana.js";
import { SAK } from "../../src/hopp/hopp-dekor.js";
import { EFTER_RATT, FLYT_IN, HOPP } from "../../src/hopp/hopp-tider.js";
import { BLOCK_BOTTEN, projicera } from "../../src/hopp/hopp-vy.js";

/** Spelytan, mätt i webbläsaren i fönster av de här storlekarna, och i helskärm. */
export const YTOR = {
  "1366×768": { bredd: 1102, hojd: 768, topp: 132 }, "1920×1080": { bredd: 1656, hojd: 1080, topp: 132 }, helskärm: { bredd: 1920, hojd: 1080, topp: 132 },
  "820×1180": { bredd: 780, hojd: 720, topp: 132 }, "390×844": { bredd: 350, hojd: 641, topp: 130 },
};
const PER_BANA = 10;

/** Sakens ytterkant i px, och om diset döljer den helt. Räknat här, inte med dekorens egen iBild. */
export function holje(bana, s) {
  const { x, z } = bana.dekor.lage(s), r = s.s * SAK.radie, { kam } = bana;
  const p = [];
  let narmast = Infinity;
  for (let i = 0; i < 12; i++) {
    for (const y of [BLOCK_BOTTEN, BLOCK_BOTTEN + s.s * s.hojd * SAK.hojd]) {
      const q = projicera(kam.vy, kam.yta, { x: x + r * Math.cos((i * Math.PI) / 6), y, z: z + r * Math.sin((i * Math.PI) / 6) }, kam.lage());
      narmast = Math.min(narmast, q.djup);
      if (q.djup > 0.05) p.push(q);
    }
  }
  return { p, dold: bana.dekor.dis(narmast) >= 1 };
}
export function syns(bana, s) {
  const { p, dold } = holje(bana, s), { bredd, hojd } = bana.kam.yta;
  if (dold || !p.length) return false;
  const x = p.map((q) => q.x), y = p.map((q) => q.y);
  return Math.max(...x) > 0 && Math.min(...x) < bredd && Math.max(...y) > 0 && Math.min(...y) < hojd;
}
/** Så många px två konvexa figurer går in i varandra, 0 = inte alls. */
export function overlapp(a, b) {
  const kanter = (p) => p.map((q, i) => { const n = p[(i + 1) % p.length], l = Math.hypot(n.x - q.x, n.y - q.y) || 1; return [(n.y - q.y) / l, (q.x - n.x) / l]; });
  let minst = Infinity;
  for (const [nx, ny] of [...kanter(a), ...kanter(b)]) {
    const span = (p) => p.reduce(([l, h], q) => { const t = q.x * nx + q.y * ny; return [Math.min(l, t), Math.max(h, t)]; }, [Infinity, -Infinity]);
    const [a0, a1] = span(a), [b0, b1] = span(b);
    minst = Math.min(minst, Math.min(a1, b1) - Math.max(a0, b0));
  }
  return Math.max(0, minst);
}
export function konvext(p) {
  const q = p.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const halva = (lista) => {
    const ut = [];
    for (const c of lista) {
      while (ut.length > 1 && (ut.at(-1).x - ut.at(-2).x) * (c.y - ut.at(-2).y) - (ut.at(-1).y - ut.at(-2).y) * (c.x - ut.at(-2).x) <= 0) ut.pop();
      ut.push(c);
    }
    return ut.slice(0, -1);
  };
  return [...halva(q), ...halva(q.reverse())];
}
export const ruta = ({ v, h, o, n }) => [{ x: v, y: o }, { x: h, y: o }, { x: h, y: n }, { x: v, y: n }];

/**
 * Spelar `hopp` slumpade rätta svar på banan, med spelets tider. varje(bana, lage) körs efter varje bildruta.
 * antal = 2, 3, 4 eller "blandat".
 */
export function spela({ yta, antal = 4, hopp = 100, fro = 1, lugnt = false, bilder = 20, varje = () => {}, efterHopp = () => {} }) {
  const rng = seededRng(fro), bana = skapaBana({ slump: rng, lugnt });
  const nasta = () => (antal === "blandat" ? 2 + Math.floor(rng() * 3) : antal);
  const flest = antal === "blandat" ? 4 : antal;
  let n;
  const kor = (tid, lage) => { for (let i = 0; i < Math.round(tid * bilder); i++) { bana.stega(1 / bilder); varje(bana, lage); } };
  const fraga = () => { n = nasta(); bana.nyFraga({ antal: n, flest, lika: antal !== "blandat", biom: 2, varv: 1 }); };
  bana.start({ biom: 0 });
  bana.storlek(yta);
  fraga();
  varje(bana, "start");
  kor(FLYT_IN + 0.1, "in");
  for (let i = 0; i < hopp; i++) {
    const vald = Math.floor(rng() * n);
    bana.hoppa(vald);
    const { glid } = bana.dekor;
    kor(HOPP, "hopp");
    const steg = { x: bana.fot.x, z: bana.fot.z };
    bana.ratt();
    varje(bana, "ratt");
    efterHopp(bana, { glid, steg, i });
    kor(EFTER_RATT, "ratt");
    if (i % PER_BANA === PER_BANA - 1) { bana.start({ biom: 0 }); fraga(); varje(bana, "start"); } else fraga();
    kor(FLYT_IN, "in");
    kor(0.2, "val");
  }
}
