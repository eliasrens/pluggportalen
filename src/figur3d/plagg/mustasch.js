// Mustaschen i 3D. Måtten kommer ur art-wearables-ansikte.js. Den sitter på överläppen, utanpå nosen, och följer nosens
// sidor bakåt till kinderna.

import { del, ritat } from "../delar.js";
import { kantstreck, tatt } from "../ansikten.js";
import { bana, pa, streck, strimma } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("mun", 60, 24), KANT = 3 * B.s;
const UPPE = "M5 4 Q10 13 21 13 Q28 13 30 7 Q32 13 39 13 Q50 13 55 4", NERE = "M5 4 Q9 18 22 17 Q28 17 30 11 Q32 17 38 17 Q51 18 55 4";

function mustasch(matt) {
  const kring = tatt(matt, [B.y(3), B.y(18)]);
  const z = (x, y) => kring.yta(x, y, 1.2), uppe = bana(B.d(UPPE), 8), nere = bana(B.d(NERE), 8), nat = strimma(uppe, nere, { z, fram: 1.6, bak: 1.8, inn: KANT / 2 - 0.35, nu: 40, nv: 8 });
  return [
    del("huvud", nat, "#8A6242", { kant: 1.8 }), kantstreck([...uppe, ...nere.reverse().slice(1, -1)], z, KANT),
    ...["M14 13.6 Q18 15.4 22 15.2", "M46 13.6 Q42 15.4 38 15.2"].map((d) => ritat("huvud", pa(streck(bana(B.d(d), 5), 1.2 * B.s), nat.yta, 0.4), "#6B4A32", { glod: 0.5 })),
  ];
}

export const recept = { plats: "ansikte", delar: mustasch };
