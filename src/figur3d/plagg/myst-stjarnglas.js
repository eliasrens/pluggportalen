// Stjärnglasögonen i 3D. Måtten kommer ur art-mystery.js: en stång rakt över ögonen, och en stjärna framför varje öga.

import { TUNN } from "../delar.js";
import { lins, skal, skalmar, trad } from "../ansikten.js";
import { path, stjarna, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 24), KANT = TUNN * B.s, STANG = 3 * B.s;

function stjarnglas(matt) {
  const yta = skal(matt, [B.y(3), B.y(20)], 1.2);
  return [
    ...[[18, "#7FC7E8"], [42, "#F890B7"]].map(([x, farg]) => lins(path(stjarna(B.x(x), B.y(12), 10 * B.s)), [B.x(x), B.y(12)], yta, farg, KANT, { tjock: 1.3 }).del),
    trad([-14, -7, 0, 7, 14].map((x) => [50 + x, B.y(12)]), (x, y) => yta(x, y) - 0.6, STANG),
    ...skalmar(matt, { x: 14, y: B.y(12), yta: (x, y) => yta(x, y) - 0.6, r: STANG / 2 }),
  ];
}

export const recept = { plats: "ansikte", delar: stjarnglas };
