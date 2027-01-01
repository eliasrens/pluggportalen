// Monsterhornen i 3D. Måtten kommer ur hw-art-kostymer.js: två gröna horn på en bygel.

import { del, ritat } from "../delar.js";
import { STRECK, bygel, framOchBak, hattrecept } from "../hattar.js";
import { bana, kudde, pa, streck } from "../bildform.js";
import { rund, urBild } from "../plaggbild.js";

const B = urBild("hatt", 60, 30);
const spegel = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${60 - x} ${y}`);
const HORN = "M10 27 Q5 16 10 5 Q13 3 15 6 Q15 16 22 25 L10 27", RANDER = ["M8.8 19.4 Q13 18 16.4 20", "M8.7 12.2 Q11 11 13.8 12.5"];

const monsterhorn = (hatt) => [
  bygel("#7E62B8", hatt, { kant: 1 }),
  ...[HORN, spegel(HORN)].flatMap((d, i) => {
    const horn = kudde(B.d(d), [B.x(i ? 47.6 : 12.4), B.y(17)], { inn: 0.4, fram: 4, varv: 4 });
    return [
      del("huvud", horn, "#9BE07A", { kant: STRECK }),
      ...framOchBak((sida) => RANDER.map((r) => ritat("huvud", pa(streck(bana(B.d(i ? spegel(r) : r), 6), 1.8), horn.yta, 0.5, sida), "#4E9B5E", { glod: 0.5 }))),
      ...rund("huvud", B.x(i ? 48.4 : 11.6), B.y(6.8), 1.1, horn.yta, "#ffffff", { lyft: 0.6 }),
    ];
  }),
];

export const recept = hattrecept(monsterhorn, 15, { upp: 2 });
