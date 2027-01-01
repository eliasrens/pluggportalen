// Slipsen i 3D. Måtten kommer ur art-wearables-hals.js. Den ligger längs magen, och kragbandet syns bakifrån.

import { ritat } from "../delar.js";
import { band, brost, krage, lapp, lappyta } from "../halsar.js";
import { pa, streck } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hals", 34, 48), MORK = "#46557A", BLA = "#7FC7E8", UPP = 4.4; // knuten sitter under hakan, inte bakom den
const y = (v) => B.y(v) + UPP * Math.max(0, 1 - Math.max(0, v - 12) / 33);
const path = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${B.x(+a)} ${y(+b)}`);

function slips(matt) {
  const yta = brost(matt, 63, 0.6), blad = lappyta(yta);
  return [
    ...band(krage(matt, { fram: 62.4 }), [1.7, 1], MORK, { kant: 1.8 }),
    ...lapp(path("M10.6 11 L23.4 11 L20.4 40 L17 45 L13.6 40 L10.6 11"), [50, y(26)], yta, BLA),
    ...["M12.6 20 L17 20 L21.4 20", "M13.4 28 L17 28 L20.6 28", "M14.2 35 L17 35 L19.8 35"].map((d) => ritat("bal", pa(streck(path(d).match(/-?[\d.]+ -?[\d.]+/g).map((p) => p.split(" ").map(Number)), 1.3), blad, 0.2), "#5FB0D8")),
    ...lapp(path("M11 3.4 L23 3.4 L26 12.4 L8 12.4 L11 3.4"), [50, y(8)], (a, b) => yta(a, b) + 1.4, MORK, { tjock: 2.2 }),
  ];
}

export const recept = { plats: "hals", delar: slips };
