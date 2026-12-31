// Julpingvinen i 3D. Måtten kommer ur pingvinArt (src/jul/jul-avatarer.js), kroppen är pingvinens (pingvin.js).

import { TUNN, del } from "../delar.js";
import { antal, kudde, radieVid, rutnat, utat } from "../nat.js";
import { AGG, DJUP, pingvinAnsikte, pingvinKropp, pingvinMatt, vinge } from "../pingvin.js";
import { farglinje, remsa } from "../runtom.js";

const FJADER = "#2F3E63", ROD = "#D94F4F", VIT = "#ffffff", G = Math.PI / 180;

/** Höger vinge är lyft i bilden. Den är byggd som den vänstra och vriden utåt runt axeln. */
const LYFT = 26, AXEL = [70, 61], LANGD = 0.94;
const vrid = ([x, y, z]) => {
  const c = Math.cos(LYFT * G), s = Math.sin(LYFT * G), dx = (x - AXEL[0]) * LANGD, dy = (y - AXEL[1]) * LANGD;
  return [AXEL[0] + dx * c + dy * s, AXEL[1] - dx * s + dy * c, z];
};
const lyft = (d) => ({ ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map(vrid) } });

// Halsduken: ett tjockt band runt ägget, lägre fram än vid sidorna.
const TJOCK = 1.5, HALV = 2.4, dukY = (s) => 63.4 - 8 * s * s, agget = { bredd: (y) => radieVid(AGG, y), djup: (y) => radieVid(AGG, y) * DJUP };
const duk = () => {
  const M = 8;
  return utat(rutnat(antal(32, 16), M, (u, v) => {
    const a = -u * 2 * Math.PI, b = v * 2 * Math.PI, y = dukY(Math.sin(a)) + HALV * Math.sin(b), ut = TJOCK * Math.cos(b) + 0.2;
    return [50 + (agget.bredd(y) + ut) * Math.sin(a), y, (agget.djup(y) + ut) * Math.cos(a)];
  }));
};
/** Det som går runt kroppen ligger utanpå halsduken. */
function runt(a, y) {
  const d = 1 - ((y - dukY(Math.sin(a))) / (HALV + 3.5)) ** 2, ut = d > 0 ? (TJOCK + 2.6) * Math.sqrt(d) : 0;
  return [(agget.bredd(y) + ut) * Math.sin(a), (agget.djup(y) + ut) * Math.cos(a)];
}
const ytan = (x, y) => DJUP * Math.sqrt(Math.max(0, radieVid(AGG, y) ** 2 - (x - 50) ** 2));
const flik = () => kudde("M33.5 62 L40.5 63 L38.5 80 L31.5 78 L33.5 62", [36, 71], { z: (x, y) => ytan(x, y) + 0.6, fram: 1.6, inn: 1.1, steg: 4 });

export const recept = {
  matt: pingvinMatt({ kropp: { runt }, rygg: { djup: 21.4, sjunk: 1.5 }, vila: { armH: 9 + LYFT }, hand: { H: vrid([76, 82, 0]) } }),
  delar: ({ fot }) => {
    const fliken = flik();
    return [
      ...pingvinKropp(fot, FJADER), ...vinge("armV", -1, FJADER), ...vinge("armH", 1, FJADER).map(lyft),
      del("bal", fliken, ROD, { kant: TUNN }),
      ...[[[33.4, 68.2], [38.8, 69]], [[32.8, 74], [38.2, 74.8]]].map((p) => farglinje("bal", p, fliken.yta, 2.2, VIT)),
      del("bal", duk(), ROD),
      // vita ränder fram
      ...[-31, -10, 10, 31].map((a) => remsa("bal", agget, (s) => dukY(s) - HALV - 0.4, (s) => dukY(s) + HALV + 0.4, VIT, { fran: a - 3, till: a + 3, lyft: TJOCK + 0.5, nu: 2, nv: 4 })),
      ...pingvinAnsikte(),
    ];
  },
};
