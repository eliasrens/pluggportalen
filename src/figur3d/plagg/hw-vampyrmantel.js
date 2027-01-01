// Vampyrmanteln i 3D. Måtten kommer ur hw-art-kostymer.js: en mörk mantel med lila kant nertill och en krage med två spetsar.

import { LINJE, del, ritat } from "../delar.js";
import { kudde, mellan, pa, streck } from "../bildform.js";
import { mjuk } from "../nat.js";
import { urBild } from "../plaggbild.js";
import { fall, nacken, oket, ryggkarta, spegla, tyg } from "../ryggsaker.js";

const B = urBild("rygg", 52, 44), NATT = "#4C4661", LILA_MORK = "#7E62B8", VECK = "#5E5679", KANT = LINJE * 0.85;
const TOPP = B.y(9.5), NER = B.y(41.5), SVANS = 9; // den som har svans får en kortare mantel, så att svansen syns under den
const halv = (y) => (18.5 - 0.7 * mjuk(TOPP, NER, y)) * B.s;

function vampyrmantel(matt, sallskap) {
  const ner = Math.min(NER - (matt.svans ? SVANS : 0), matt.buk - 7), bak = fall(ryggkarta(matt, sallskap), { fran: TOPP - 3, till: NER + 3, halv, luft: 2.2 });
  const led = (y) => { const v = mjuk(TOPP, ner - 6, y); return [["rygg", 1 - v], ["ryggN", v]]; };
  /** Överkanten och nederkanten buktar lite, som i bilden. */
  const punkt = (u, v) => { const y = TOPP + (ner - TOPP) * v; return [50 + u * halv(y), y - 1.4 * (1 - v) * (1 - u * u) + 2.6 * v * (1 - u * u)]; };
  // Kragens spets till vänster i bilden. Den viker sig framåt runt nacken.
  const kragdjup = (x, y) => -Math.max(9, bak(x, y) + 2 - 0.3 * Math.max(0, Math.abs(x - 50) - 14));
  const spets = kudde(B.d("M10 12 Q3 7 2 1 Q12 2 20 8.5 Z"), [B.x(10), B.y(7)], { z: kragdjup, fram: 1.4, inn: 1.6, steg: 6 });
  const speglad = spegla(spets), hoger = { tri: speglad.tri, pos: speglad.pos.map(([x, y, z]) => [x, y, z - kragdjup(100 - x, y) + kragdjup(x, y)]) }; // svansen kan göra sidorna olika djupa
  const veck = [[16, 13, 14, 36], [26, 11, 26, 37], [36, 13, 38, 36]].map(([x0, y0, x1, y1]) => Array.from({ length: 7 }, (_, i) => [B.x(x0 + ((x1 - x0) * i) / 6), Math.min(ner - 3, B.y(y0 + ((y1 - y0) * i) / 6))]));
  const [over, under] = [1 - 3.4 / (ner - TOPP), 0.995].map((v) => Array.from({ length: 17 }, (_, i) => punkt((i / 8 - 1) * 0.985, v)));
  const kanten = [1, -1].map((sida) => ritat(led, pa(mellan(over, under, 22, 1), (x, y) => -sida * bak(x, y) + 0.8, 0.5, sida), LILA_MORK, { glod: 0.4 }));
  return [
    tyg(led, punkt, bak, NATT, { kant: KANT }), ...kanten,
    oket(nacken(matt), (u) => { const x = 50 + u * halv(TOPP) * 0.97; return [x, TOPP + 1, -bak(x, TOPP + 1)]; }, NATT),
    ...veck.flatMap((p) => [1, -1].map((sida) => ritat(led, pa(streck(p, 1.6 * B.s), (x, y) => -sida * bak(x, y) + 0.8, 0.8, sida), VECK, { glod: 0.5 }))),
    del("rygg", { pos: spets.pos, tri: spets.tri }, LILA_MORK, { kant: KANT }), del("rygg", hoger, LILA_MORK, { kant: KANT }),
  ];
}
export const recept = { plats: "rygg", utanpa: 1, sover: { bred: [1.13, 1.3] }, delar: vampyrmantel };
