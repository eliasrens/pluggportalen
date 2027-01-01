// Fladdermusen i 3D. Måtten kommer ur fladdermusArt (src/halloween/hw-avatarer.js).

import { hogst, kulYta } from "../bildform.js";
import { kinder, ogon } from "../delar.js";
import { SPETSORON, form, huvud, leende, nos, nosmatt, nosparti, par, spetsoron, stdHuvud, stdKropp, stdMatt } from "../standard.js";

const PALS = "#5B4F7A", LILA = "#B79BE0", NATT = "#4C4661", VINGE = "#7E62B8", INNE = "#F5C1CB";
const NOS = nosmatt(45, 9.4, 7.2, 24), ansikte = hogst(huvud, kulYta(...NOS));

/** Vingen börjar på ryggen och går rakt ut åt sidan strax bakom den. Då ligger den på madrassen när han sover. */
const VINGE_Z = -15, vingdjup = (x) => VINGE_Z + 4 * Math.max(0, Math.min(1, (16 - Math.abs(x - 50)) / 7));
const vinge = (d) => {
  const x = (v) => 50 + d * v;
  return form("bal", `M${x(8)} 63 Q${x(30)} 52 ${x(42)} 60 Q${x(38)} 66 ${x(40)} 72 Q${x(33)} 70 ${x(31)} 77 Q${x(26)} 73 ${x(21)} 79 Q${x(19)} 72 ${x(8)} 71 L${x(8)} 63`,
    [x(25), 66], VINGE, { z: vingdjup, fram: 1.4, varv: 4, steg: 4 });
};

export const recept = {
  matt: stdMatt({
    ansikte, mun: 46.5, sticker: SPETSORON, vila: { sving: 0.5 }, // armen svänger framför vingen
    rygg: { djup: 16.4, sjunk: 2.6, vingar: { x: 75, y: 66, z: VINGE_Z } },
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
