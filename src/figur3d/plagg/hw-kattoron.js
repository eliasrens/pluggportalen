// Kattöronen i 3D. Måtten kommer ur hw-art-kostymer.js: två öron på en bygel, med en rosett till höger.

import { TUNN, del } from "../delar.js";
import { STRECK, bygel, framOchBak, hattrecept } from "../hattar.js";
import { bana, kudde } from "../bildform.js";
import { agg } from "../nat.js";
import { malad, urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 30), NATT = "#4C4661";
const spegel = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${60 - x} ${y}`);
const ORA = "M8 26 Q7 11 13 3 Q20 9 26 21 L8 26", INRE = "M12 22 Q12 13 14 8.5 Q18 12.5 21 19 L12 22";

const kattoron = (hatt) => [
  bygel("#2F2B3A", hatt, { kant: 1 }),
  ...[ORA, spegel(ORA)].flatMap((d, i) => {
    const x = i ? 45.5 : 14.5, ora = kudde(B.d(d), [B.x(x), B.y(16)], { inn: 0.4, fram: 4.4, varv: 4 }), inre = B.d(i ? spegel(INRE) : INRE);
    return [del("huvud", ora, NATT, { kant: STRECK }), ...malad("huvud", bana(inre, 6), [B.x(x), B.y(16)], ora.yta, "#F890B7", { lyft: 0.6, ringar: 4 })];
  }),
  ...framOchBak((s) => [
    ...["M41 22 L36 18.5 L36 25.5 L41 22", "M41 22 L46 18.5 L46 25.5 L41 22"].map((d, i) => del("huvud", kudde(B.d(d), [B.x(i ? 44.2 : 37.8), B.y(22)], { z: s * 5.6, fram: 1.2, inn: 0 }), "#F49E4C", { kant: TUNN * 0.7 })),
    del("huvud", agg([B.x(41), B.y(22), s * 6], [1.8, 1.8, 1.8], 10, 6), "#F08A3C", { kant: TUNN * 0.6 }),
  ]),
];

export const recept = hattrecept(kattoron, 15, { upp: 2 });
