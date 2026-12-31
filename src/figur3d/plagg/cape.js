// Hjältemanteln i 3D. Måtten kommer ur art-wearables-rygg.js, och kragen och vecken ur baksidan i bak-plagg.js.

import { LINJE, black, del, ritat } from "../delar.js";
import { kudde, mjuk, pa, streck } from "../nat.js";
import { urBild } from "../plaggbild.js";
import { fall, ryggkarta, tyg } from "../ryggsaker.js";

const B = urBild("rygg", 52, 44), ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948", KANT = LINJE * 0.85;
const TOPP = B.y(11), NER = B.y(39.5);
const halv = (y) => 17 + 10 * mjuk(TOPP - 4, NER, y);

function cape(matt, sallskap) {
  const ner = Math.min(NER, matt.buk - 7), bak = fall(ryggkarta(matt, sallskap), { fran: TOPP - 2, till: NER + 3, halv, luft: 1.8 });
  /** Vecken: tyget går i vågor som blir djupare neråt, och nederkanten har samma bågar. */
  const vag = (x, y) => Math.cos(((x - 50) / halv(y)) * 2.5 * Math.PI) * mjuk(TOPP, NER, y);
  const djup = (x, y) => bak(x, y) + 0.8 + 0.8 * vag(x, y);
  const punkt = (u, v) => { const y = TOPP + (ner - TOPP) * v; return [50 + u * halv(y), y + 1.5 * v * Math.cos(u * 2.5 * Math.PI)]; };
  const led = (y) => { const v = mjuk(TOPP, ner - 6, y); return [["rygg", 1 - v], ["ryggN", v]]; };
  const veck = [[20, 15, 17, 26, 15.4, 36], [26, 16, 26, 26, 26, 37], [32, 15, 35, 26, 36.6, 36]].map((p) => [0, 1, 2].map((i) => [B.x(p[2 * i]), Math.min(ner - 2, B.y(p[2 * i + 1]))]));
  const krage = kudde(B.d("M10.5 5 Q26 10 41.5 5 Q44.5 10 41.5 15 Q26 20.5 10.5 15 Q7.5 10 10.5 5"), [50, B.y(11.5)], { z: (x, y) => -Math.max(8.5, bak(x, y) - 7 * (Math.abs(x - 50) / 20) ** 6) - 1, fram: 1.8, inn: 1.6, steg: 6, varv: 4 });
  return [
    tyg(led, punkt, djup, ROD, { kant: KANT }),
    ...veck.flatMap((p) => [ritat(led, pa(streck(p, 2.6 * B.s), (x, y) => djup(x, y) + 0.8, 0.9, -1), ROD_MORK), black(led, pa(streck(p, 2.2), (x, y) => -djup(x, y) + 0.8, 0.9))]),
    del("rygg", krage, GUL, { kant: KANT }),
  ];
}

export const recept = { plats: "rygg", delar: cape };
