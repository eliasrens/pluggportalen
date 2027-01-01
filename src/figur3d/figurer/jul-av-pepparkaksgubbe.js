// Pepparkaksgubben i 3D. Måtten kommer ur pepparkaksArt (src/jul/jul-avatarer.js).

import { bana } from "../bildform.js";
import { ror } from "../nat.js";
import { kinder, ogon, ritat } from "../delar.js";
import { huvud, kropp, leende, par, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { knapp, ring } from "../runtom.js";

const PEPPAR = "#C77D45", GLASYR = "#ffffff", ROD = "#D94F4F", GRON = "#3F8C6B";
/** Ett streck av glasyr i ansiktet. Det är runt, så att det är lika smalt från sidan. */
const glasyr = (p, nv) => ritat("huvud", ror(p.map(([x, y]) => [x, y, huvud(x, y)]), 1, { nu: 8, nv }), GLASYR, { glod: 0.6 });

export const recept = {
  matt: stdMatt({ vila: { upp: 124 } }),
  delar: (matt) => [
    ...stdKropp(matt, PEPPAR, null),
    // glasyr runt handlederna och fötterna
    ring("armV", [27.2, 78, 1.3], [-1.2, 8, 0], [4.3, 4.3], 2.2, GLASYR), ring("armH", [78.2, 73.2, 1.3], [3, 7, 0], [4.3, 4.3], 2.2, GLASYR),
    ...par((d) => ring(d < 0 ? "benV" : "benH", [50 + d * matt.fot.x, 107.2, matt.fot.z], [0, 1, 0], [6, 8.2], 2.2, GLASYR, 18)),
    ...[[74, ROD], [86, GRON], [97.5, ROD]].flatMap(([y, farg]) => knapp(y, 3.2, farg, kropp)),
    stdHuvud(PEPPAR),
    ...["M33 25 Q36 20.6 40 22", "M60 22 Q64 20.6 67 25"].map((d) => glasyr(bana(d, 6), 8)),
    leende(huvud, 46, 6),
    ...[[[43.4, 52.2], [45.2, 53]], [[49, 54], [51, 54]], [[54.8, 53], [56.6, 52.2]]].map((p) => glasyr(p, 3)), // prickat streck
    ...ogon(huvud), ...kinder(huvud, 43, 16),
  ],
};
