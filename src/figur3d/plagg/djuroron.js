// Djuröronen i 3D. Måtten kommer ur art-wearables-hatt.js: två runda öron på en bygel.

import { del } from "../delar.js";
import { STRECK, bygel, hattrecept } from "../hattar.js";
import { kulYta } from "../bildform.js";
import { agg } from "../nat.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 30), MORK = "#4C4661";

const djuroron = (hatt) => [
  bygel(MORK, hatt, { kant: 1 }),
  ...[14, 46].flatMap((x) => {
    const form = [[B.x(x), B.y(12.6), 0], [8.6, 8.6, 5]];
    return [del("huvud", agg(...form, 22, 12), MORK, { kant: STRECK }), ...rund("huvud", form[0][0], form[0][1], 4.6, kulYta(...form), "#F890B7")];
  }),
];

export const recept = hattrecept(djuroron, 15);
