// Pumpgubben i 3D. Måtten kommer ur pumpgubbeArt (src/halloween/hw-avatarer.js). Räfflorna går runt hela pumpan.

import { kulHuvud } from "../fasten.js";
import { bana, kulYta } from "../bildform.js";
import { ror } from "../nat.js";
import { BLACK, TUNN, kinder, ogon, ritat } from "../delar.js";
import { flack, form, kropp, leende, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const DRAKT = "#6FA85B", MAGE = "#A9D98F", SKOR = "#8A6242", LAPP = "#4E9B5E", STJALK = "#6B4A2E", BLAD = "#6FC66F", PUMPA = "#F49E4C", RAND = "#F08A3C";
const HUVUD = [[50, 37, 0], [23.5, 19.5, 22]], huvud = kulYta(...HUVUD);

/** En räffla från stjälken till halsen. a = grader från rakt fram. */
const raffla = (a) => {
  const [c, r] = HUVUD, g = Math.PI / 180;
  return ritat("huvud", ror([38, 60, 90, 120, 142].map((b) => {
    const s = Math.sin(b * g);
    return [c[0] + (r[0] + 0.1) * s * Math.sin(a * g), c[1] - (r[1] + 0.1) * Math.cos(b * g), (r[2] + 0.1) * s * Math.cos(a * g)];
  }), 1.1, { nu: 5, nv: 10 }), RAND, { glod: 0.5 });
};

export const recept = {
  matt: stdMatt({ huvud: kulHuvud(...HUVUD), vila: { upp: 116 }, sticker: [{ namn: "stjälk", fot: [50, 18, 0], spets: [53.5, 7, 0], r: 4 }] }),
  delar: (matt) => [
    ...stdKropp(matt, DRAKT, MAGE, { fotter: SKOR, ben: SKOR }),
    flack("bal", "M44 80 Q50 74 56 80 Q50 86 44 80", [50, 80], kropp, LAPP, { lyft: 0.9 }),
    ritat("huvud", ror(bana("M50 19 Q49 10 53.5 7.2", 6).map(([x, y]) => [x, y, 0]), 2.5, { nu: 8, nv: 7 }), STJALK),
    form("huvud", "M52 13 Q61 6 65 12 Q60 16 52 13", [58.5, 11.6], BLAD, { fram: 2, kant: TUNN }),
    stdHuvud(PUMPA, HUVUD),
    ...[26, -26, 78, -78, 129, -129, 180].map(raffla),
    flack("huvud", "M47.5 41 L50 38 L52.5 41 L47.5 41", [50, 40.2], huvud, BLACK, { glod: 2, ringar: 2 }),
    leende(huvud, 46, 7),
    ...ogon(huvud), ...kinder(huvud, 44, 17),
  ],
};
