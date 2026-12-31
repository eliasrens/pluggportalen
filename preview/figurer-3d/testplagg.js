// Provisoriska plagg (#1032): ett för varje plats som ännu saknar ett riktigt plagg i src/figur3d/plagg/. De visar att
// fästena i matt räcker och att fem plagg håller sig inom gränsen för ritanrop, också när de är genomskinliga.
// Bara till provsidan (?testplagg=1) och testerna. Tas bort när de riktiga finns.

import { black, del, glas } from "../../src/figur3d/delar.js";
import { agg, antal, fyll, oval, ror, rutnat, utat } from "../../src/figur3d/nat.js";
import { REGISTER } from "../../src/figur3d/register.js";

const GULD = "#F2A93B", ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948";

function glasogon({ ansikte: { yta, ogon }, huvud }) {
  const R = 8, delar = [];
  for (const s of [-1, 1]) {
    const x = 50 + s * ogon.dx, ring = oval(x, ogon.y, R, R, 24);
    const z = Math.max(...ring.map(([a, b]) => yta(a, b)), yta(x, ogon.y) + 1.8) + 1.4; // glaset är platt, framför allt i ansiktet
    const skalm = 50 + s * (huvud.bredd(ogon.y) + 1.2);
    delar.push(
      del("huvud", ror(ring.map(([a, b]) => [a, b, z]), 1.1, { nu: 8, nv: 24 }), GULD, { kant: 0.9 }),
      del("huvud", ror([[x + s * R, ogon.y, z], [skalm, ogon.y - 1, z * 0.55], [skalm, ogon.y - 1, -2]], 1, { nu: 6, nv: 8 }), GULD, { kant: 0.9 }),
      glas("huvud", { pos: fyll(ring, [x, ogon.y], 2).pos.map(([a, b]) => [a, b, z]), tri: fyll(ring, [x, ogon.y], 2).tri }, "#D9F0FA", 0.45),
    );
  }
  return delar;
}

function ballong({ hand: { H: [x, y, z] } }) {
  const mitt = [x + 2, y - 30, z];
  return [
    glas("handH", agg(mitt, [12.5, 14.2, 12.5], 20, 14), ROD, 0.75, { glod: 0.3 }),
    del("handH", agg([mitt[0], mitt[1] + 15.4, z], [2.6, 1.8, 2.6], 10, 6), ROD_MORK, { kant: 1.5 }),
    black("handH", ror([[mitt[0], mitt[1] + 17, z], [x - 2, y - 8, z], [x + 1, y - 3, z], [x, y + 6, z]], 0.9, { nu: 6, nv: 10 })),
  ];
}

function mantel({ rygg, kropp: { profil }, svans }) {
  const ner = Math.min(100, profil.at(-1)[1]), ut = svans ? svans.r * 0.6 : 0;
  const tyg = rutnat(antal(28, 14), antal(12, 6), (u, v) => {
    const a = u * 2 * Math.PI, y = rygg.axlar + (ner - rygg.axlar) * v, x = Math.cos(a) * (13 + 10 * v);
    return [50 + x, y, rygg.yta(50 + x * 0.6, y) - 5 - (3 + ut) * v + 1.1 * Math.sin(a)];
  });
  const krage = ror([[36, rygg.axlar + 1, -3], [42, rygg.axlar - 1, rygg.yta(42, rygg.axlar) - 4], [58, rygg.axlar - 1, rygg.yta(58, rygg.axlar) - 4], [64, rygg.axlar + 1, -3]], 2.6, { nu: 8, nv: 12 });
  return [del("bal", utat(tyg), ROD, { kant: 2 }), del("bal", krage, GUL, { kant: 2 })];
}

const plagg = (plats, delar) => () => Promise.resolve({ recept: { plats, delar } });

/** Registret med de provisoriska plaggen till. Ett riktigt plagg med samma id går före. */
export const TESTREGISTER = {
  figurer: REGISTER.figurer,
  utveckling: REGISTER.utveckling,
  plagg: { pilotglasogon: plagg("ansikte", glasogon), ballong: plagg("hand", ballong), cape: plagg("rygg", mantel), ...REGISTER.plagg },
};
/** Ett plagg på var och en av de fem platserna. */
export const FEM_PLAGG = ["keps", "pilotglasogon", "parlhalsband", "ballong", "cape"];
