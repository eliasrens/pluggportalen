// Vampyrkragen i 3D. Måtten kommer ur hw-art-kostymer.js: en hög krage som är öppen fram, med lila insida och en brosch.

import { black, del, ritat } from "../delar.js";
import { brost, krage, lapp, ner, smyckesstreck } from "../halsar.js";
import { oval } from "../bildform.js";
import { agg, antal, mjuk, rutnat, slinga } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hals", 48, 42), NATT = "#4C4661", LILA_MORK = "#7E62B8", G = Math.PI / 180;
const OPPEN = 5; // grader från rakt fram till kragens kant

function vampyrkrage(matt) {
  const vid = krage(matt, { fram: 64.5, folj: 6 }), dy = ner(matt), yta = brost(matt, 62), { skagg } = matt.hals;
  /** Kragen i hållet a: från halsen upp och ut. Spetsarna är högst snett fram, som i bilden. v = 0 nere, 1 uppe. */
  const punkt = (u, v, ut) => {
    const grader = OPPEN + (360 - 2 * OPPEN) * u, a = grader * G, g = Math.min(grader, 360 - grader);
    const hog = 13 * mjuk(8, 56, g) - 4.6 * mjuk(62, 130, g), [x, y, z] = vid(a, 0.6 + ut + 4.6 * v ** 1.4 * mjuk(14, 50, g));
    const Y = y - hog * v;
    return [x, Y, g < 90 && skagg ? Math.max(z, skagg(x, Y) + 1.2 + ut) : z]; // utanpå skägget
  };
  const nu = antal(44, 26), nv = antal(5, 3), sida = (ut) => rutnat(nu, nv, (u, v) => punkt(u, v, ut));
  const utsida = sida(1.1), insida = sida(0), runt = [];
  for (let i = 0; i <= nu; i++) runt.push(punkt(i / nu, 0, 0.55));
  for (let j = 1; j <= nv; j++) runt.push(punkt(1, j / nv, 0.55));
  for (let i = nu - 1; i >= 0; i--) runt.push(punkt(i / nu, 1, 0.55));
  for (let j = nv - 1; j >= 0; j--) runt.push(punkt(0, j / nv, 0.55));
  const vikt = ([x, , z]) => Math.abs(Math.atan2(x - 50, z)) < 68 * G;
  const brosch = [50, B.y(25) + dy, yta(50, B.y(25) + dy) + 2.4];
  return [
    ...lapp(`M${B.x(12)} ${B.y(19) + dy} Q50 ${B.y(23) + dy} ${B.x(36)} ${B.y(19) + dy} L${B.x(38)} ${B.y(31.5) + dy} Q50 ${B.y(39) + dy} ${B.x(10)} ${B.y(31.5) + dy} L${B.x(12)} ${B.y(19) + dy}`, [50, B.y(27.6) + dy], yta, NATT),
    // Närmast öppningen är kragen vikt utåt, så att det lila syns framifrån som i bilden.
    ...[true, false].map((lila) => ritat("bal", { pos: utsida.pos, tri: utsida.tri.filter((t) => vikt(utsida.pos[t[0]]) === lila).map(([a, b, c]) => [c, b, a]) }, lila ? LILA_MORK : NATT)), ritat("bal", insida, LILA_MORK),
    black("bal", slinga(runt, 1.25, 6)),
    del("bal", agg(brosch, [2.5, 2.5, 1.8], 14, 8), "#F7C948", { kant: 0 }), smyckesstreck(oval(brosch[0], brosch[1], 2.9, 2.9, 14), brosch[2], 1),
    ritat("bal", agg([brosch[0], brosch[1], brosch[2] + 1.2], [1.2, 1.2, 1], 10, 6), "#B79BE0"),
  ];
}

export const recept = { plats: "hals", delar: vampyrkrage };
