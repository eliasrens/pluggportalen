// Pepparkaksgubben i 3D. Måtten kommer ur pepparkaksArt (src/jul/jul-avatarer.js).

import { agg, bana } from "../nat.js";
import { TUNN, del, kinder, ogon } from "../delar.js";
import { huvud, kropp, leende, par, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { farglinje, ring } from "../runtom.js";

const PEPPAR = "#C77D45", GLASYR = "#ffffff", ROD = "#D94F4F", GRON = "#3F8C6B";
const knapp = (y, farg) => del("bal", agg([50, y, kropp(50, y) + 0.5], [2.1, 2.1, 1.6], 12, 7), farg, { kant: TUNN });

export const recept = {
  matt: stdMatt(),
  delar: (matt) => [
    ...stdKropp(matt, PEPPAR, null),
    // glasyr runt handlederna och fötterna
    ring("armV", [27.2, 78, 1.3], [-1.2, 8, 0], [4.3, 4.3], 2.2, GLASYR), ring("armH", [78.2, 73.2, 1.3], [3, 7, 0], [4.3, 4.3], 2.2, GLASYR),
    ...par((d) => ring(d < 0 ? "benV" : "benH", [50 + d * matt.fot.x, 107.2, matt.fot.z], [0, 1, 0], [6, 8.2], 2.2, GLASYR, 18)),
    knapp(74, ROD), knapp(86, GRON), knapp(97, ROD),
    stdHuvud(PEPPAR),
    ...["M33 25 Q36 20.6 40 22", "M60 22 Q64 20.6 67 25"].map((d) => farglinje("huvud", bana(d, 6), huvud, 2, GLASYR)),
    leende(huvud, 46, 6),
    ...[[[43.4, 52.2], [45.2, 53]], [[49, 54], [51, 54]], [[54.8, 53], [56.6, 52.2]]].map((p) => farglinje("huvud", p, huvud, 2, GLASYR)), // prickat streck
    ...ogon(huvud), ...kinder(huvud, 43, 16),
  ],
};
