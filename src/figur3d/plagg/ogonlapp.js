// Ögonlappen i 3D. Måtten kommer ur art-wearables-ansikte.js. Bandet går snett över ansiktet, också över det andra ögat
// som i bilden, och runt bakhuvudet.

import { BLACK, TUNN, black, ritat } from "../delar.js";
import { bandet, framsida, lins, omkrets, skal, vidOgonen } from "../ansikten.js";
import { bana, oval, pa, streck } from "../bildform.js";
import { path, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26), KANT = 3 * B.s, MITT = [B.x(20), B.y(13)];

function ogonlapp(matt) {
  const hojder = [B.y(6), B.y(17)], lapp = lins(path(oval(...MITT, 10 * B.s, 9 * B.s, 24)), MITT, skal(matt, hojder, 0.9), "#4C4661", KANT, { tjock: 1.6 });
  const paOgat = vidOgonen(matt);
  return [
    ...bandet(omkrets(matt, hojder), (s) => B.y(11.5) + 5.5 * B.s * s, [KANT / 2, 0.5], BLACK, 0, { slut: matt.ansikte.bandslut, val: { glod: 2 } }),
    lapp.del, ritat("huvud", pa(streck(bana(B.d("M14 9 Q18 7 22 8"), 5), 2.2 * B.s), lapp.yta, 0.4), "#6E6784", { glod: 0.5 }),
    // det lilla strecket över det andra ögat blinkar med ögat
    black(paOgat ? "ogon" : "huvud", pa(streck(bana(B.d("M40 12 Q44 9 48 12"), 6), TUNN * B.s), framsida(matt), 0.5)),
  ];
}

export const recept = { plats: "ansikte", delar: ogonlapp };
