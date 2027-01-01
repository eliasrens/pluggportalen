// Flugan i 3D. Måtten kommer ur art-wearables-hals.js. Bakifrån syns bandet runt halsen.

import { TUNN, black, del } from "../delar.js";
import { band, brost, krage, ner } from "../halsar.js";
import { bana, kudde, pa, streck } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hals", 48, 26), ROD = "#EF6F6C", MORK = "#D95550";
const VINGE = ["M24 13 L6 4 Q1 13 6 22 L24 13", "M24 13 L42 4 Q47 13 42 22 L24 13"], VECK = ["M11 9 Q9 13 11 17", "M37 9 Q39 13 37 17"];

function fluga(matt) {
  const dy = ner(matt), flytta = (d) => bana(B.d(d), 6).map(([x, y]) => `${x} ${y + dy}`), path = (d) => `M${flytta(d).join(" L")}`;
  const z0 = brost(matt, 62)(50, B.y(13) + dy) + 2.6;
  return [
    ...band(krage(matt, { fram: 63.4 }), [1.5, 0.9], MORK, { kant: 1.6 }),
    ...VINGE.flatMap((d, i) => {
      // Mitt för knuten är vingen hopknycklad. Ytterst böjer den sig lite bakåt.
      const vinge = kudde(path(d), [B.x(i ? 36.5 : 11.5), B.y(13) + dy], { z: (x) => z0 - 0.006 * (x - 50) ** 2, inn: 0.8, fram: 2, bak: 1.6, varv: 4 });
      return [del("bal", vinge, ROD, { kant: 2.4 }), black("bal", pa(streck(flytta(VECK[i]).map((p) => p.split(" ").map(Number)), TUNN * 0.8), vinge.yta, 0.4))];
    }),
    del("bal", kudde(path("M20.5 7.6 L27.5 7.6 Q29 7.6 29 9 L29 17 Q29 18.4 27.5 18.4 L20.5 18.4 Q19 18.4 19 17 L19 9 Q19 7.6 20.5 7.6"), [50, B.y(13) + dy], { z: z0, inn: 0.8, fram: 3.4, bak: 2 }), MORK, { kant: 2.4 }),
  ];
}

export const recept = { plats: "hals", delar: fluga };
