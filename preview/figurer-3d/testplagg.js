// Ett provisoriskt plagg (#1032) till platsen som ännu saknar riktiga i src/figur3d/plagg/: ryggen. Det visar att
// fästena i matt räcker och att fem plagg håller sig inom gränsen för ritanrop, också när de är genomskinliga.
// Bara till provsidan (?testplagg=1) och testerna. Tas bort när de riktiga ryggsakerna finns.

import { del } from "../../src/figur3d/delar.js";
import { antal, ror, rutnat, utat } from "../../src/figur3d/nat.js";
import { REGISTER } from "../../src/figur3d/register.js";

const ROD = "#EF6F6C", GUL = "#F7C948";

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

/** Registret med det provisoriska plagget till. Ett riktigt plagg med samma id går före. */
export const TESTREGISTER = {
  figurer: REGISTER.figurer,
  utveckling: REGISTER.utveckling,
  plagg: { cape: plagg("rygg", mantel), ...REGISTER.plagg },
};
/** Ett plagg på var och en av de fem platserna. Kinderna är genomskinliga, och kräver ett eget ritanrop. */
export const FEM_PLAGG = ["keps", "jul-rosiga-kinder", "parlhalsband", "ballong", "cape"];
