// Fladdermusen i 3D. Måtten kommer ur fladdermusArt (src/halloween/hw-avatarer.js).

import { hogst, kulYta } from "../nat.js";
import { kinder, ogon } from "../delar.js";
import { SPETSORON, form, huvud, leende, nos, nosmatt, nosparti, par, spetsoron, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const PALS = "#5B4F7A", LILA = "#B79BE0", NATT = "#4C4661", VINGE = "#7E62B8", INNE = "#F5C1CB";
const NOS = nosmatt(45, 9.4, 7.2, 24), ansikte = hogst(huvud, kulYta(...NOS));

/** Vingen börjar på ryggen, går rakt bakåt förbi armen och sedan ut åt sidan, så att armen svänger fritt framför den. */
const vingdjup = (x) => { const ut = Math.abs(x - 50); return -11 - 6.5 * Math.min(1, Math.max(0, (ut - 9) / 7)) - 0.15 * Math.max(0, ut - 16); };
const vinge = (d) => {
  const x = (v) => 50 + d * v;
  return form("bal", `M${x(8)} 63 Q${x(30)} 52 ${x(42)} 60 Q${x(38)} 66 ${x(40)} 72 Q${x(33)} 70 ${x(31)} 77 Q${x(26)} 73 ${x(21)} 79 Q${x(19)} 72 ${x(8)} 71 L${x(8)} 63`,
    [x(25), 66], VINGE, { z: vingdjup, fram: 1.4, varv: 4, steg: 4 });
};

export const recept = {
  matt: stdMatt({
    ansikte, mun: 46.5, sticker: SPETSORON,
    rygg: { djup: 21.5, sjunk: 4.5, vingar: { x: 75, y: 66, z: -19 } },
  }),
  delar: (matt) => [
    ...par(vinge),
    ...stdKropp(matt, PALS, LILA, { fotter: NATT, ben: NATT }),
    ...spetsoron(PALS, INNE),
    stdHuvud(PALS),
    nosparti(NOS, LILA), nos(ansikte, 42, "#F5A3B5", 3, 2.2), leende(ansikte, 46.5, 5),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
