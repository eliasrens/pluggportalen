// Monokeln i 3D. Måtten kommer ur art-wearables-ansikte.js. Glaset är täckande, som i bilden. Kedjan hänger ner till en guldknapp.

import { TUNN, del, ritat } from "../delar.js";
import { lins, omkrets, skal, trad } from "../ansikten.js";
import { bana, oval, pa, streck } from "../bildform.js";
import { agg, slinga } from "../nat.js";
import { path, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26), MITT = [B.x(38), B.y(11)], R = 9 * B.s, SMAL = TUNN * B.s;

function monokel(matt) {
  const yta = skal(matt, [B.y(3), B.y(19)], 0.9), kind = omkrets(matt, [B.y(20), B.y(25)], { nos: true });
  const glas = lins(path(oval(...MITT, R, R, 26)), MITT, yta, "#D9F0FA", 0), kedja = (x) => kind.z(x) + 0.5, slut = [B.x(27), B.y(24)];
  return [
    { ...glas.del, glod: 0.6 },
    del("huvud", slinga(oval(...MITT, R, R, 28).map(([u, v]) => [u, v, yta(u, v)]), 1.5 * B.s, 7), "#F2A93B", { kant: 0, glod: 0.5 }),
    ritat("huvud", pa(streck(bana(B.d("M34 8 Q37 5 41 7"), 5), 2.2 * B.s), glas.yta, 0.35), "#ffffff", { glod: 0.8 }),
    trad(bana(B.d("M38 20.6 Q33 25 27 24"), 7), kedja, SMAL),
    del("huvud", agg([...slut, kedja(slut[0]) + 0.4], [2.4 * B.s - SMAL / 2, 2.4 * B.s - SMAL / 2, 1], 12, 6), "#F7C948", { kant: SMAL }),
  ];
}

export const recept = { plats: "ansikte", delar: monokel };
