// Sköldpaddan i 3D. Måtten kommer ur turtleArt (src/art-characters-art.js). Skalet går runt kroppen som på en riktig
// sköldpadda: framtill är det bildens mönster på magen, och baktill är det högt och rundat.

import { bana, mjuk, radieVid, rutnat, ror, utat, antal, svarvad } from "../nat.js";
import { BLACK, LINJE, STDKROPP, TUNN, arm, benen, black, del, kinder, ogon, profilUr } from "../delar.js";
import { DJUP, huvud, leende, nos, stdHuvud, stdMatt } from "../standard.js";

const HUD = "#8FCB7A", SKAL = "#7B9E5A", KANT_Y = 86.5, AXEL = 6; // skalets nederkant, och armarnas z
const RAND = profilUr("M50 60 Q28 60 30 88", 14).slice(0, -1); // skalets halva bredd uppifrån och ner
const bredd = (y) => (y < RAND.at(-1)[1] ? radieVid(RAND, y) : RAND.at(-1)[0]);

/** Punkt på skalet: a = 0 rakt fram. Framtill ligger det tätt utanpå magen, baktill buktar det ut. */
function vid(a, y) {
  const r = bredd(y), c = Math.cos(a), bukt = 6.5 * Math.sin(Math.PI * mjuk(58, 96, y));
  return [r * Math.sin(a), c > 0 ? r * DJUP * c : (r * DJUP + bukt) * c];
}
const yta = (sida) => (x, y) => { const a = Math.asin(Math.min(1, Math.max(-1, (x - 50) / (bredd(y) || 1)))); return Math.abs(vid(sida > 0 ? a : Math.PI - a, y)[1]); };
const mage = yta(1), rygg = yta(-1);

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
const kanten = () => {
  const p = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 2 * Math.PI, [x, z] = vid(a, KANT_Y); return [50 + x, KANT_Y + 0.8, z]; });
  return black("bal", ror(p, LINJE / 2, { nu: 6, nv: 32 }));
};

// Kläderna ligger utanpå skalet.
const PROFIL = [...RAND, ...STDKROPP.filter(([, y]) => y > KANT_Y + 1)];

export const recept = {
  matt: stdMatt({
    kropp: { profil: PROFIL, djup: DJUP, runt: vid }, mun: 47,
    leder: { armV: { vid: [37, 66, AXEL] }, armH: { vid: [63, 66, AXEL] } },
    hand: { V: [28, 81, AXEL - 1.4], H: [79, 77, AXEL - 1.4] },
    rygg: { yta: (x, y) => -rygg(x, y), djup: 20 }, // skalet sjunker ner lite i madrassen
  }),
  delar: ({ fot }) => [
    ...benen(fot, HUD),
    del("bal", svarvad(STDKROPP, DJUP, 30), HUD),
    ...arm("armV", "M37 66 Q29 72 28 80", [28, 81], HUD, AXEL),
    ...arm("armH", "M63 66 Q75 68 78 75", [79, 77], HUD, AXEL),
    del("bal", skal(), SKAL), kanten(), ...monster(mage, 1), ...monster(rygg, -1),
    stdHuvud(HUD),
    nos(huvud, 45, BLACK, 2, 1.6), leende(huvud, 47, 5),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
