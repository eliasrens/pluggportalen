// Vintermössan i 3D. Måtten kommer ur art-wearables-hatt.js.

import { TUNN, black, del } from "../delar.js";
import { fotstreck, hattrecept, insida, kupa, vulst } from "../hattar.js";
import { agg, antal, ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 56, 42), BLA = "#7FC7E8", MORK = "#5FB0D8", R = 14.2;
const runt = (r, y, tjock) => black("huvud", ror(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [50 + r * Math.sin(a), y, r * Math.cos(a)]; }), tjock, { nu: 5, nv: antal(28, 16) }));

function vintermossa() {
  const topp = B.y(7), nere = 18, profil = [0, 15, 30, 45, 60, 75, 90].map((g) => { const a = (g * Math.PI) / 180; return [R * Math.sin(a) ** 0.9, nere - (nere - topp) * Math.cos(a)]; });
  const mossa = kupa(profil, BLA);
  /** Räfflan i hållet a, från kanten upp mot toppen. */
  const raffla = (grader) => { const a = (grader * Math.PI) / 180; return black("huvud", ror(profil.slice(1).map(([r, y]) => [50 + r * Math.sin(a), y, r * Math.cos(a)]), 0.8, { nu: 5, nv: 8 })); };
  return [
    mossa.del, ...[0, 45, 90, 135, 180, 225, 270, 315].map(raffla),
    vulst(13.8, 18, [2.9, 2], MORK), runt(15.9, 18, 0.75),
    insida(14.6, 20.6, "#4A8FB3"),
    fotstreck(14.4),
    del("huvud", agg([50, B.y(5), 0], [3.3, 3.3, 3.3], 14, 8), "#ffffff", { kant: TUNN * 0.8 }),
  ];
}

export const recept = hattrecept(vintermossa, undefined, { ut: 1.5 });
