// Julpingvinen i 3D. Måtten kommer ur pingvinArt (src/jul/jul-avatarer.js), kroppen är pingvinens (pingvin.js).

import { BLACK, ritat } from "../delar.js";
import { antal, mjuk, radieVid, rutnat, utat } from "../nat.js";
import { AGG, DJUP, pingvinAnsikte, pingvinKropp, pingvinMatt, vinge } from "../pingvin.js";
import { over } from "../standard.js";
import { farglinje, remsa, tyg } from "../runtom.js";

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
    const a = -u * 2 * Math.PI, b = v * 2 * Math.PI, y = dukY(Math.sin(a)) + HALV * Math.sin(b), ut = TJOCK * Math.cos(b) + 0.8;
    return [50 + (agget.bredd(y) + ut) * Math.sin(a), y, (agget.djup(y) + ut) * Math.cos(a)];
  }));
};
/** Det som går runt kroppen ligger utanpå halsduken. */
function runt(a, y) {
  const d = 1 - ((y - dukY(Math.sin(a))) / (HALV + 3.5)) ** 2, ut = d > 0 ? (TJOCK + 2.6) * Math.sqrt(d) : 0;
  return [(agget.bredd(y) + ut) * Math.sin(a), (agget.djup(y) + ut) * Math.cos(a)];
}
const ytan = (x, y) => DJUP * Math.sqrt(Math.max(0, radieVid(AGG, y) ** 2 - (x - 50) ** 2));
/** Tomteskägget hänger utanpå halsduken, också med en köpt halsduk på. */
const haka = (x, y) => DJUP * Math.sqrt(Math.max(0, (radieVid(AGG, y) + 11 * mjuk(47, 54, y)) ** 2 - (x - 50) ** 2));
const flikyta = (x, y) => ytan(x, y) + 0.8;

export const recept = {
  matt: pingvinMatt({ kropp: { runt }, hals: { nacke: 47, axel: null, haka }, vila: { armH: 9 + LYFT }, hand: { H: vrid([76, 82, 0]) } }),
  delar: ({ fot }) => {
    return [
      ...pingvinKropp(fot, FJADER), ...vinge("armV", -1, FJADER), ...vinge("armH", 1, FJADER).map(lyft),
      ...tyg("bal", "M33.5 62 L40.5 63 L38.5 80 L31.5 78 L33.5 62", [36, 71], ROD, flikyta),
      ...[[[34.6, 68.4], [37.6, 68.8]], [[33.9, 74], [36.9, 74.5]]].map((p) => farglinje("bal", p, over(flikyta, 1.2), 2.2, VIT)),
      remsa("bal", agget, (s) => dukY(s) - HALV - 2.6, (s) => dukY(s) + HALV + 2.6, BLACK, { glod: 2, lyft: 0.9, nu: 32, nv: 3 }),
      ritat("bal", duk(), ROD, { glod: 0.5 }),
      // vita ränder fram
      ...[-31, -10, 10, 31].map((a) => remsa("bal", agget, (s) => dukY(s) - HALV - 0.4, (s) => dukY(s) + HALV + 0.4, VIT, { fran: a - 3, till: a + 3, lyft: TJOCK + 1, nu: 2, nv: 4 })),
      ...pingvinAnsikte(),
    ];
  },
};
