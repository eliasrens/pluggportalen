// Riddarhjälmen i 3D. Måtten kommer ur art-wearables-hatt.js. Den är liten och sitter på hjässan, så ansiktet syns helt.

import { TUNN, black, del } from "../delar.js";
import { STRECK, fotstreck, hattrecept, insida, kupa, vulst, framOchBak } from "../hattar.js";
import { kudde } from "../bildform.js";
import { ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 52, 50);
const PROFIL = [[0, B.y(10.5)], [2.6, B.y(11)], [4.8, B.y(13.2)], [6.6, B.y(17.4)], [7.9, B.y(23)], [8.9, B.y(30)], [9.8, B.y(37)], [10.4, 18.8]];
const radie = (y) => { const i = Math.max(1, PROFIL.findIndex(([, b]) => b >= y)), [[r0, y0], [r1, y1]] = [PROFIL[i - 1], PROFIL[i]]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); };
/** Ett streck runt framsidan och baksidan på höjden y, `ut` grader åt varje sida. */
const fog = (y, ut) => framOchBak((s) => [black("huvud", ror([-1, -0.5, 0, 0.5, 1].map((t) => { const a = (t * ut * Math.PI) / 180; return [50 + radie(y) * Math.sin(a), y, s * radie(y) * Math.cos(a)]; }), 0.7, { nu: 5, nv: 8 }))]);

const riddarhjalm = () => [
  del("huvud", kudde(B.d("M26 11 Q25 -1 34 1 Q30 8 30 15 L26 11"), [B.x(28.6), B.y(7)], { inn: 0.3, fram: 1.7 }), "#EF6F6C", { kant: STRECK }),
  kupa(PROFIL, "#C4CBD8").del,
  vulst(radie(B.y(26.5)) - 0.2, B.y(26.5), [1.3, 0.8], "#46557A", { kant: TUNN * 0.6 }),
  ...fog(B.y(34), 62), ...fog(B.y(39), 58),
  ...framOchBak((s) => [black("huvud", ror([12, 15, 18, 21].map((v) => [50, B.y(v), s * radie(B.y(v))]), 0.7, { nu: 5, nv: 5 }))]),
  insida(10.4, 18.8, "#7C879C"),
  fotstreck(10.6),
];

export const recept = hattrecept(riddarhjalm, 18.6, { ut: 3 });
