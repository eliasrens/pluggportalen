// Elefanten i 3D. Måtten kommer ur elephantArt (src/art-characters-art.js).
// Snabeln hänger framför halsbandet. Bandet hänger lägre än på andra figurer, så att smycket syns under snabeln.

import { hogst, kulYta } from "../bildform.js";
import { ror } from "../nat.js";
import { del, kinder, ogon } from "../delar.js";
import { huvud, ovaltOra, par, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const PALS = "#A9AEC0", LJUS = "#D7DAE6", INNE = "#C9B3C0", OGON = { y: 32, dx: 9, r: 5 };
const SNABEL = [[50, 39, 17], [48.3, 45, 22], [47.4, 52, 25], [47.7, 58.5, 26], [50.5, 63.8, 27], [56, 65, 28.5]];
const ansikte = hogst(huvud, kulYta([49, 52, 16], [6.5, 12, 14.5])); // snabelns övre del

export const recept = {
  matt: stdMatt({ ansikte, ogon: OGON, hals: { fram: 73 }, vila: { upp: 126 } }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, LJUS),
    ...par((d) => ovaltOra([50 + d * 23, 36], [11, 13], PALS, [INNE, 6, 8], { djup: 3.5, inX: 50 + d * 22, sidan: true })),
    stdHuvud(PALS),
    del("huvud", ror(SNABEL, 3.1, { nu: 12, nv: 14 }), PALS, { kant: 1.7 }),
    ...ogon(huvud, OGON), ...kinder(huvud, 40, 16),
  ],
};
