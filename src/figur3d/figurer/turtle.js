// Sköldpaddan i 3D. Måtten kommer ur turtleArt (src/art-characters-art.js). Skalet går runt kroppen som på en riktig
// sköldpadda: framtill är det bildens mönster på magen, och baktill är det högt och rundat.

import { bana, mjuk, radieVid, rutnat, ror, slinga, utat, antal, svarvad } from "../nat.js";
import { BLACK, STDKROPP, TUNN, arm, benen, black, del, kinder, ogon, profilUr } from "../delar.js";
import { DJUP, huvud, leende, nos, stdHuvud, stdMatt } from "../standard.js";

const HUD = "#8FCB7A", SKAL = "#7B9E5A", KANT_Y = 86.5, AXEL = -1; // skalets nederkant, och armarnas z
const RAND = profilUr("M50 60 Q28 60 30 88", 14).slice(0, -1).concat([[18.5, KANT_Y]]); // skalets halva bredd uppifrån och ner
const bredd = (y) => (y < RAND.at(-1)[1] ? radieVid(RAND, y) : RAND.at(-1)[0]);

/** Kroppen och skalet, det som är bredast: kläderna ligger utanpå båda. */
const radie = (y) => Math.max(bredd(y), radieVid(STDKROPP, y));

/** Skalets yta fram och bak. Framtill ligger det tätt utanpå magen, baktill buktar det ut. */
const mage = (x, y) => DJUP * Math.sqrt(Math.max(0, radie(y) ** 2 - (x - 50) ** 2)) + 0.9;
const rygg = (x, y) => mage(x, y) + 6.5 * Math.sin(Math.PI * mjuk(56, 98, y)) * Math.sqrt(Math.max(0, 1 - ((x - 50) / (bredd(y) || 1)) ** 2));
/** Punkt på skalet: a = 0 rakt fram. */
function vid(a, y) {
  const x = bredd(y) * Math.sin(a), c = Math.cos(a);
  return [x, Math.abs(c) < 1e-6 ? 0 : c > 0 ? mage(50 + x, y) : -rygg(50 + x, y)];
}
/** Till det som går runt kroppen, också där skalet är smalare än axlarna. */
function runt(a, y) {
  const x = radie(y) * Math.sin(a), c = Math.cos(a);
  return [x, c > 0 ? mage(50 + x, y) * c ** 0.2 : -rygg(50 + x, y) * (-c) ** 0.2];
}

function skal() {
  const N = RAND.length - 1, nv = antal(N, 8);
  return utat(rutnat(antal(32, 14), nv + 1, (u, _v, _i, j) => {
    const [r, y] = RAND[Math.round((Math.min(j, nv) / nv) * N)], [x, z] = vid(u * 2 * Math.PI, y);
    return j > nv ? [50, y, 0] : r ? [50 + x, y, z] : [50, y, 0]; // sista varvet stänger undersidan
  }));
}
/** Strecken på skalet, fram och bak. */
const monster = (f, sida) => ["M50 61.5 L50 86", "M37.5 66 Q35 74 33.5 85", "M62.5 66 Q65 74 66.5 85", "M32 77 Q50 77 68 77"].map((d) => {
  const p = bana(d.replace("L50 86", "Q50 74 50 86"), 10);
  return black("bal", ror(p.map(([x, y]) => [x, y, sida * (f(x, y) + 0.1)]), TUNN / 2, { nu: 6, nv: 10 }));
});
/** Skalets kant, fram och bak. */
const kanterna = () => [[mage, 1], [rygg, -1]].map(([f, sida]) =>
  black("bal", ror([-1, 1].flatMap((d) => (d < 0 ? [...RAND].reverse().slice(0, -1) : RAND).map(([r, y]) => [50 + d * r, y, sida * f(50 + d * r, y)])), 1.2, { nu: 5, nv: 26 })));
const kanten = () => {
  const p = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 2 * Math.PI, [x, z] = vid(a, KANT_Y); return [50 + x, KANT_Y + 1.2, z]; });
  return black("bal", slinga(p, 1.7));
};

// Kläderna ligger utanpå skalet.
const PROFIL = [...RAND.map(([r, y], i) => [i ? radie(y) : r, y]), ...STDKROPP.filter(([, y]) => y > KANT_Y + 1)];

export const recept = {
  matt: stdMatt({
    kropp: { profil: PROFIL, djup: DJUP, runt }, mun: 47, vila: { armV: 31, armH: 55, ga: 40 },
    leder: { armV: { vid: [37, 66, AXEL] }, armH: { vid: [63, 66, AXEL] } },
    hand: { V: [28, 81, AXEL - 1.4], H: [79, 77, AXEL - 1.4] },
    rygg: { yta: (x, y) => -rygg(x, y), djup: 22.4, sjunk: 5.5 },
  }),
  delar: ({ fot }) => [
    ...benen(fot, HUD),
    del("bal", svarvad(STDKROPP, DJUP, 30), HUD),
    ...arm("armV", "M37 66 Q29 72 28 80", [28, 81], HUD, AXEL),
    ...arm("armH", "M63 66 Q75 68 78 75", [79, 77], HUD, AXEL),
    del("bal", skal(), SKAL), kanten(), ...kanterna(), ...monster(mage, 1), ...monster(rygg, -1),
    stdHuvud(HUD),
    nos(huvud, 45, BLACK, 2, 1.6), leende(huvud, 47, 5),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
