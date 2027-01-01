// ============================================================================
// Rummet i 3D (#1012): var figuren får gå. Ren geometri, ingen DOM och inget three.
//
//   const golv = skapaGolv(rum, { luft, vagg }, extra)      rum ur lasRum3d. luft och vagg = avståndet till möbler och
//                                    väggar, utan dem figurens. extra = fler rutor att gå runt: [[x0, z0, x1, z1]]
//   golv.fri(x, z)                   får figuren stå här?
//   golv.ga(p, dx, dz) → { x, z }    ett steg. Tar det emot glider figuren längs möbeln eller väggen
//   golv.narmast(p) → { x, z } | null   p själv, eller närmaste lediga plats. null = hela golvet är fullt
//   golv.rutor()                     alla lediga platser, en kvarts meter isär
//   golv.trangt(p, dorrar)           är figuren instängd? Den når inte en av dörrarna [{ x, z }] eller det mesta av golvet
//
// Mattor, väggsaker, djur och det som står på en möbel är inte i vägen (golvHinder i rum-ledigt.js).
// Ett steg är aldrig så långt att det kan hoppa över en möbel: möbler är minst en halv meter.
// ============================================================================

import { golvHinder } from "./rum-ledigt.js";
import { GANG } from "./rum-tal.js";

const EPS = 1e-6;
const STEG = 0.25; // möblerna står på jämna halvmeter, så mitten av varje springa är en jämn fjärdedel
const LANGST = 0.3;
const TRANGT = 12; // rutor à 0,25 × 0,25: under en kvadratmeter
const VID_DORR = 0.5; // så nära dörren ska figuren komma. Rutan längst ut är en fjärdedel från väggen

export function skapaGolv(rum, { luft, vagg } = GANG, extra = []) {
  const halvB = rum.matt.b / 2, halvD = rum.matt.d / 2;
  const hinder = [...golvHinder(rum).map((h) => h.yta), ...extra].map(([x0, z0, x1, z1]) => [x0 - luft, z0 - luft, x1 + luft, z1 + luft]);

  const fri = (x, z) => Math.abs(x) <= halvB - vagg + EPS && Math.abs(z) <= halvD - vagg + EPS
    && !hinder.some((h) => x > h[0] + EPS && x < h[2] - EPS && z > h[1] + EPS && z < h[3] - EPS);

  function* rutor() {
    for (let x = -halvB + STEG; x < halvB; x += STEG) for (let z = -halvD + STEG; z < halvD; z += STEG) if (fri(x, z)) yield { x, z };
  }

  return {
    fri, rutor,
    ga({ x, z }, dx, dz) {
      const delar = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / LANGST));
      for (let i = 0; i < delar; i++) {
        if (fri(x + dx / delar, z)) x += dx / delar;
        if (fri(x, z + dz / delar)) z += dz / delar;
      }
      return { x, z };
    },
    narmast(p) {
      if (fri(p.x, p.z)) return { x: p.x, z: p.z };
      let bast = null, kortast = Infinity;
      for (const r of rutor()) {
        const l = Math.hypot(r.x - p.x, r.z - p.z);
        if (l < kortast) [bast, kortast] = [r, l];
      }
      return bast;
    },
    trangt(p, dorrar = []) {
      const kvar = [...rutor()];
      if (kvar.length <= TRANGT) return true;
      const nara = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) < STEG + EPS;
      const ko = kvar.filter((r) => Math.abs(r.x - p.x) < STEG && Math.abs(r.z - p.z) < STEG), sedda = new Set(ko);
      for (const r of ko) {
        for (const n of kvar) if (!sedda.has(n) && nara(r, n)) {
          sedda.add(n);
          ko.push(n);
        }
      }
      return ko.length <= TRANGT || ko.length < kvar.length / 2
        || dorrar.some((d) => !ko.some((r) => Math.hypot(r.x - d.x, r.z - d.z) < VID_DORR));
    },
  };
}
