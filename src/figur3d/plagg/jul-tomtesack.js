// Tomtesäcken i 3D. Måtten kommer ur jul-art-kostymer.js. Den hänger bakom figurens högra axel, och remmen går bakom nacken
// till den andra axeln. I bilden är den platt. Här är den rund bakåt, och insidan följer ryggen och bakhuvudet.

import { LINJE, TUNN, black, del, ritat } from "../delar.js";
import { lada } from "../kantigt.js";
import { bana, kudde, pa, streck } from "../bildform.js";
import { ror } from "../nat.js";
import { malad, urBild } from "../plaggbild.js";
import { fall, ryggkarta } from "../ryggsaker.js";

const B = urBild("sack", 52, 44), SACK = "#B98A5E", SACK_MORK = "#8F6640", JULROD = "#D94F4F", GRAN = "#3F8C6B", GULD = "#F7C948";
const KANT = LINJE, FORM = B.d("M2 10 Q11 5 21 9 Q26 24 22 38 Q12 44 2 39 Q-2 24 2 10 Z"), MITT = [B.x(11.5), B.y(24)];

function tomtesack(matt, sallskap) {
  const karta = ryggkarta(matt, sallskap), hang = fall(karta, { fran: B.y(5), till: B.y(44), halv: () => 41, luft: 0.6, kanten: 6 });
  const TJOCK = 6.5, z = (x, y) => -hang(x, y) - TJOCK, sack = kudde(FORM, MITT, { z, fram: TJOCK - 0.5, bak: TJOCK, inn: (LINJE * B.s) / 2, steg: 8, varv: 5 });
  const bakyta = (x, y) => -2 * z(x, y) + sack.yta(x, y) + 0.5, ytor = [[sack.yta, 1], [bakyta, -1]];
  const px = B.x(11), pz = z(B.x(11), B.y(10)), paket = lada({ c: [px, B.y(10.5), pz], halv: [5 * B.s - 1.2, 1.5 * B.s, 1.6], r: 1 }, 2);
  // Remmen ligger mot nacken i en båge, som i bilden, och går ner i den andra axeln. Den sitter på kroppen, så att den ligger kvar där i sängen.
  const [ax, ay] = matt.leder.armH.vid, bred = matt.kropp.runt(Math.PI * 0.6, 60)[0] > 15, bage = [[-13, 48.5], [-6, 49.8], [1, 52], [7, 54.6], [12, 57], ...(bred ? [[18, 59]] : [])];
  const egen = matt.rygg.vingar, innanfor = egen?.x < 72 ? -egen.z - 4 : 99; // biets vinge sitter mitt i vägen: där går remmen in bakom den
  const rem = [[B.x(19), 47.5, z(B.x(19), 47.5) + TJOCK], ...bage.map(([d, y]) => [50 + d, y, -Math.max(9, d > 5 ? Math.min(innanfor, karta(50 + d, y)) : karta(50 + d, y)) - 1.7]), [ax + 2.5, ay - 4, bred ? -9 : -6], [ax + 2, ay, -3]];
  return [
    del("rygg", paket, GRAN, { kant: TUNN * 0.6 }), ritat("rygg", lada({ c: [px, B.y(10.5), pz], halv: [1.5 * B.s, 1.5 * B.s + 0.3, 1.9], r: 0.6 }, 2), GULD, { glod: 0.5 }),
    ...["M11 9 Q4 2 6 8 L11 9", "M11 9 Q18 2 16 8 L11 9"].map((d) => black("rygg", ror(bana(B.d(d), 6).map(([x, y]) => [x, y, pz]), (TUNN * B.s) / 2, { nu: 6, nv: 12 }))),
    del("rygg", sack, SACK, { kant: KANT }),
    ...ytor.flatMap(([yta, sida]) => [
      ritat("rygg", pa(streck(bana(B.d("M4 11 Q12 13 19 10"), 8), 3 * B.s), yta, 0.7, sida), JULROD, { glod: 0.5 }),
      ...["M7 20 Q9 28 8 35", "M15 19 Q18 27 16 35"].map((d) => ritat("rygg", pa(streck(bana(B.d(d), 6), 1.8 * B.s), yta, 0.5, sida), SACK_MORK, { glod: 0.5 })),
      ...malad("rygg", bana(B.d("M7 27 Q10 24 13 27 Q10 30 7 27"), 5), [B.x(10), B.y(27)], yta, JULROD, { sida, lyft: 0.7 }),
    ]),
    ritat("bal", ror(rem, 1.4 * B.s, { nu: 8, nv: 24 }), SACK_MORK),
  ];
}

export const recept = { plats: "rygg", sover: { tjock: 12, sida: 5 }, delar: tomtesack };
