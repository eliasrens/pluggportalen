// Paraplyet i 3D. Måtten kommer ur art-wearables-hand.js: uppfällt, med böljande kant och krokigt skaft.

import { TUNN, black, del, ritat } from "../delar.js";
import { handrecept, stang } from "../handsaker.js";
import { bana } from "../bildform.js";
import { antal, ror, rutnat, slinga, utat } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hand", 48, 64), ROD = "#EF6F6C", MORK = "#D95550", KANT = 3 * B.s, SPETT = 8;
/** Punkten på tyget: a = runt om, v = 0 i toppen och 1 vid kanten, som buktar upp mellan spröten. Kurvan är bildens. */
const tyget = (a, v, ut = 0) => {
  const r = (20 * B.s - KANT / 2 + ut) * (2 * v - v * v), bage = 3 * Math.abs(Math.sin((SPETT / 2) * a)) * v ** 4;
  return [B.x(24) + r * Math.sin(a), B.y(7 + 24 * v - 7 * v * v - bage) - ut, r * Math.cos(a)];
};

const paraply = () => {
  const nu = antal(40, 16), nv = antal(8, 5);
  const kant = Array.from({ length: nu + 1 }, (_, i) => tyget((i / nu) * 2 * Math.PI, 1));
  return [
    ...stang(bana(B.d("M24 20 L24 38 L24 54 Q24 60 17 60 Q12 60 12 55"), 5), 2 * B.s, "#8A6242", { nv: 14 }),
    ...stang([[B.x(24), B.y(4.6)], [B.x(24), B.y(9)]], 1.5 * B.s, "#46557A", { nv: 2 }),
    // tyget, och undersidan strax innanför
    del("handH", utat(rutnat(nu, nv + 2, (u, _v, _i, j) => {
      const a = u * 2 * Math.PI;
      if (j <= nv) return tyget(a, j / nv);
      const [x, y, z] = tyget(a, 1), k = j === nv + 1 ? 0.6 : 0;
      return [B.x(24) + (x - B.x(24)) * k, B.y(24) - (j === nv + 1 ? 2 : 3), z * k];
    })), ROD, { kant: KANT }),
    black("handH", slinga(kant, TUNN * B.s * 0.6, 5)),
    ...Array.from({ length: SPETT }, (_, i) => ritat("handH", ror(Array.from({ length: 6 }, (_q, k) => tyget((i / SPETT) * 2 * Math.PI, 0.12 + 0.17 * k, 0.1)), B.s, { nu: 5, nv: 6 }), MORK, { glod: 0.5 })),
  ];
};

export const recept = handrecept(paraply, { lut: 10, ut: 4 });
