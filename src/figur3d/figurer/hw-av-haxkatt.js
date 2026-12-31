// Häxkatten i 3D. Måtten kommer ur haxkattArt (src/halloween/hw-avatarer.js).

import { agg, bana, buckla, fyll, oval, pa, streck } from "../nat.js";
import { TUNN, black, del, kinder, ritat, svans } from "../delar.js";
import { SPETSORON, SVANS, flack, form, huvud, morrhar, nos, par, spetsoron, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { KROPPEN, band, bjallra, farglinje } from "../runtom.js";

const PALS = "#4C4661", MAGE = "#6B6488", LILA = "#B79BE0", GUL = "#F7C948", STRECK = "#C9C2DE";
const OGON = { y: 34, dx: 9, r: 6.2 };

/** Kattögat: gult med smal pupill. När hon blundar är strecket ljust, som morrhåren, för pälsen är mörk. */
function kattoga(d) {
  const x = 50 + d * OGON.dx, { y, r } = OGON, kupa = buckla(huvud, x, y, r + 1.1, 1.8);
  const skiva = (cx, cy, rx, ry, lyft) => pa(fyll(oval(cx, cy, rx, ry, 20), [cx, cy], 3), kupa, lyft);
  return [
    black("ogon", skiva(x, y, r + 1.1, r + 1.1, 0.3)),
    ritat("ogon", skiva(x, y, r - 1.1, r - 1.1, 0.6), GUL, { glod: 1 }),
    black("ogon", skiva(x + 0.4, y + 0.6, 1.9, 4.2, 0.85)),
    ritat("ogon", skiva(x + 2.2, y - 2, 1.3, 1.3, 1.1), "#ffffff", { glod: 1 }),
    ritat("blund", pa(streck(bana(`M${x - r + 0.5} ${y} Q${x} ${y + r} ${x + r - 0.5} ${y}`), TUNN + 0.3), huvud, 0.5), STRECK),
  ];
}
/** Stjärnan på svansens tipp, utanpå baktill: där syns den i dagens bild. Framifrån är den bakom handen. */
const stjarna = () => {
  const p = [[0, -5], [1.4, -1.5], [5, -1.2], [2.3, 1.1], [3.1, 4.8], [0, 2.8], [-3.1, 4.8], [-2.3, 1.1], [-5, -1.2], [-1.4, -1.5], [0, -5]];
  return form("svans", p.map(([x, y], i) => `${i ? "L" : "M"}${76 + 1.1 * x} ${77 + 1.1 * y}`).join(" "), [76, 77], GUL, { z: -20.5, fram: 1.2, kant: TUNN });
};

export const recept = {
  matt: stdMatt({ ogon: OGON, mun: 45, svans: SVANS, sticker: SPETSORON, vila: { upp: 106 } }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE),
    ...svans([[50, 95, -13], [60, 98, -18], [72, 98.5, -18], [81, 94, -17], [83.5, 85, -16], [80.5, 79, -15], [74, 78, -14]], 3.5, PALS, { kant: 2.25, nu: 10, nv: 18 }),
    stjarna(),
    // halsband med en bjällra som ser ut som en måne
    band("bal", KROPPEN, 63, 4, LILA, { sida: 2.4, lyft: 0.9 }),
    bjallra(67, 4, GUL), del("bal", agg([52, 66, KROPPEN.djup(66) + 1.3], [2.6, 2.6, 1.8], 10, 6), MAGE, { kant: 0 }),
    ...spetsoron(PALS, LILA),
    stdHuvud(PALS),
    flack("huvud", "M50 18 Q46.4 19 46.6 22.4 Q47.6 26.6 51.6 26.4 Q54 26.2 55 25 Q51.6 25.4 50 23 Q48.8 20.6 50 18", [48.7, 23], huvud, GUL, { ringar: 2 }), // månskära
    nos(huvud, 41.5, "#F5A3B5"),
    farglinje("huvud", bana("M46 45 Q48 48 50 45 Q52 48 54 45", 6), huvud, TUNN, STRECK),
    ...par((d) => [morrhar(d, 41, 40), morrhar(d, 45, 46)]).map((m) => ({ ...m, farg: STRECK, glod: 0.6 })),
    ...par(kattoga), ...kinder(huvud, 44),
  ],
};
