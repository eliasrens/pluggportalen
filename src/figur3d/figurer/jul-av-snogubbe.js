// Snögubben i 3D. Måtten kommer ur snogubbeArt (src/jul/jul-avatarer.js). Kroppen är två snöbollar.
//
// Han har inga ben, som i bilden. Rörelserna är de vanliga: när han går vaggar han fram på den nedersta bollen, och när
// han sitter står bollen på sitsen.

import { kulHuvud, skapaMatt } from "../fasten.js";
import { tagg } from "../kantigt.js";
import { bana, hogst, kulYta } from "../bildform.js";
import { agg, antal, ror, rutnat, slinga, utat } from "../nat.js";
import { BLACK, HANDFRAM, TUNN, arm, black, del, kinder, ogon } from "../delar.js";
import { HUVUD, fastring, huvud, par, prick, stdHuvud } from "../standard.js";
import { farglinje, remsa, tyg } from "../runtom.js";

const SNO = "#EEF3F8", SKUGGA = "#C9D7E6", PINNE = "#B0805A", ROD = "#D94F4F", MOROT = "#F2A93B", OGON = { y: 33, dx: 9, r: 5.6 };
const OVRE = [[50, 69, 0], [14.5, 11.5, 13.5]], NEDRE = [[50, 93, 0], [20.5, 15.5, 18.5]], DJUP = NEDRE[1][2] / NEDRE[1][0];
const kropp = hogst(kulYta(...OVRE), kulYta(...NEDRE));

const klot = ([c, r], y, i) => r[i] * Math.sqrt(Math.max(0, 1 - ((y - c[1]) / r[1]) ** 2));
/** Halsduken: en tjock ring. Den ligger lägre fram än vid sidorna. */
const DUK = { ut: 14.7, djup: 13.7, tjock: 1.9, hog: 2.3 };
const dukY = (a) => 61.4 - 3 * Math.sin(a) ** 2;
/** Det som går runt kroppen ligger utanpå bollarna och halsduken. */
function runt(a, y) {
  const ande = 3.4 * Math.max(0, Math.cos(2.6 * (a - 0.7))) * (Math.abs(a - 0.7) < 0.6 && y > 62 ? 1 : 0); // änden
  const d = 1 - ((y - dukY(a)) / (DUK.hog + 1.6)) ** 2, duk = d > 0 ? Math.sqrt(d) * (DUK.tjock + TUNN) : -9;
  return [0, 2].map((i) => Math.max(klot(OVRE, y, i), klot(NEDRE, y, i) + ande, i ? DUK.djup + duk : DUK.ut + duk) * (i ? Math.cos(a) : Math.sin(a)));
}
const halsduk = () => {
  return utat(rutnat(antal(28, 16), 8, (u, v) => {
    const a = u * 2 * Math.PI, b = v * 2 * Math.PI, r = DUK.tjock * Math.cos(b);
    return [50 + (DUK.ut + r) * Math.sin(a), dukY(a) + DUK.hog * Math.sin(b), (DUK.djup + r) * Math.cos(a)];
  }));
};
/** Halsdukens ände hänger ner över den övre bollen. */
const flikyta = (x, y) => Math.max(kropp(x, y), 11 - 0.3 * (y - 62)) + 1;
/** Strecket där bollarna möts. */
const mote = () => {
  const y = 78.7, N = antal(24, 14);
  return black("bal", slinga(Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * 2 * Math.PI; return [50 + 8.3 * Math.sin(a), y, 7.6 * Math.cos(a)]; }), 1.7));
};
const PROFIL = Array.from({ length: 33 }, (_, i) => { const y = 57.5 + (51 * i) / 32; return [i === 0 || i === 32 ? 0 : Math.max(klot(OVRE, y, 0), klot(NEDRE, y, 0)), y]; });
const kvist = (led, a, b) => del(led, ror([a, b], 1.2, { nu: 6, nv: 3 }), PINNE, { kant: 2.25 });

export const recept = {
  matt: skapaMatt({
    kropp: { profil: PROFIL, djup: DJUP, yta: kropp, runt },
    huvud: kulHuvud(...HUVUD), ogon: OGON, mun: 51,
    vila: { armV: 48, armH: 68, ga: 45, sova: 45, sitt: 45, upp: 104 },
    leder: { armV: { vid: [36, 69.5, 0] }, armH: { vid: [64, 69.5, 0] } },
    hand: { V: [21, 80, HANDFRAM], H: [79, 76, HANDFRAM], r: 2 },
    hals: { nacke: 61, fram: 69 }, golv: 111.5, buk: 111.5, rygg: { sjunk: 5 },
  }),
  delar: () => [
    ...arm("armV", "M36 69.5 Q27 72 21 80", null, PINNE, 0, { tjock: 1.7, nave: 0 }), kvist("armV", [24.6, 75.6, 1], [19, 73, 1.6]),
    ...arm("armH", "M64 69.5 Q72 70 78 76", null, PINNE, 0, { tjock: 1.7, nave: 0 }), kvist("armH", [75, 73, 1], [81, 70, 1.6]),
    ...par((d) => fastring("bal", [50 + d * 14, 69.5, 0], 2.5, [d, 0, 0], (p) => p.reduce((s, v, i) => s + ((v - OVRE[0][i]) / OVRE[1][i]) ** 2, -1), 2.6, 10)), // strecket där armarna sitter fast
    del("bal", agg(...NEDRE, 30, 16), SNO), del("bal", agg(...OVRE, 26, 12), SNO), mote(),
    farglinje("bal", bana("M36 98 Q50 106 64 98", 8), kropp, 3, SKUGGA),
    ...[[73.5, 2.4], [88, 2.6]].map(([y, r]) => prick("bal", 50, y, r, kropp, BLACK)),
    del("bal", halsduk(), ROD, { kant: TUNN }),
    remsa("bal", { bredd: () => DUK.ut, djup: () => DUK.djup }, (_s, a) => dukY((a * Math.PI) / 180), (_s, a) => dukY((a * Math.PI) / 180) + DUK.hog + TUNN, BLACK, { glod: 2, lyft: 0.2, nv: 1 }), // strecket under halsduken
    ...tyg("bal", "M58 61 L64 61 L66 74 L59 74 L58 61", [61.8, 68], ROD, flikyta),
    stdHuvud(SNO),
    del("huvud", tagg([50.4, 41.8, huvud(50, 42) - 1], [61, 42.5, huvud(50, 42) + 9], 2.6, 10), MOROT, { kant: TUNN }),
    ...[[44, 49], [47, 51], [50, 51.6], [53, 51], [56, 49]].map(([x, y]) => prick("huvud", x, y, 1.3, huvud, BLACK)),
    ...ogon(huvud, OGON), ...kinder(huvud, 44, 16),
  ],
};
