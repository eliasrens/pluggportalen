// Pingvinen i 3D. Måtten kommer ur penguinArt (src/art-characters-art.js).
// Huvud och kropp är ett enda ägg, som i bilden. Ägget böjer sig mjukt vid halsen, så att huvudet kan röra sig.

import { aggHuvud, skapaMatt } from "../fasten.js";
import { bana, fyll, kroppYta, mjuk, pa, rutnat, svarvad, utat } from "../nat.js";
import { TUNN, benen, black, del, kinder, ogon, profilUr, ritat } from "../delar.js";

const FJADER = "#46557A", NABB = "#F2A93B", DJUP = 0.86;
const AGG = profilUr("M50 14 C26 14 24 44 26 70 C28 96 36 106 50 106", 16);

const kropp = kroppYta(AGG, DJUP);
const hals = (y) => { const v = mjuk(68, 50, y); return [["huvud", v], ["bal", 1 - v]]; };

/** Vingen ur bildens löv: smal framifrån och bred från sidan. dir = −1 vänster, 1 höger. */
function vinge(led, dir) {
  const ut = bana("M27 58 Q15 70 25 84", 10), inn = bana("M32 62 Q31 76 25 84", 10), NV = ut.length - 1;
  const nat = rutnat(12, NV, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, [x0, y0] = ut[j], [x1, y1] = inn[j], t = j / NV;
    const halv = Math.max(0, (x1 - x0) / 2 - 1.3), mitt = (x0 + x1) / 2, djup = 7.5 * Math.sin(Math.PI * (0.18 + 0.82 * t)) ** 0.7;
    const slut = j === 0 || j === NV ? 0 : 1;
    return [50 + dir * (50 - (mitt + halv * slut * Math.cos(a))), (y0 + y1) / 2 + ((y1 - y0) / 2) * slut * Math.cos(a), 4.5 + djup * slut * Math.sin(a)];
  });
  return del(led, utat(nat), FJADER, { fram: 2.5 });
}

/** Näbben: bildens form vid ansiktet, som smalnar av framåt. */
function nabb() {
  const kant = bana("M44 41 Q50 38 56 41 Q53 48 50 48 Q47 48 44 41", 5), mitt = [50, 43.4];
  const varv = [[1, 0], [0.98, 2], [0.82, 5], [0.55, 7.8], [0.25, 9.6], [0, 10]], z0 = kropp(50, 44) - 1.5;
  return utat(rutnat(kant.length - 1, varv.length - 1, (_u, _v, i, j) => {
    const [k, ut] = varv[j];
    return [mitt[0] + (kant[i][0] - mitt[0]) * k, mitt[1] + (kant[i][1] - mitt[1]) * k + ut * 0.12, z0 + ut];
  }));
}

/** Näbbens yta ungefär, för det som ska sitta på eller ovanför den. */
const nabbYta = (x, y) => kropp(50, 44) + 8.5 * Math.sqrt(Math.max(0, 1 - ((x - 50) / 6) ** 2 - ((y - 43.4) / 4.5) ** 2));

export const recept = {
  matt: skapaMatt({
    kropp: { profil: AGG, djup: DJUP },
    huvud: aggHuvud(AGG, DJUP, 68), // huvudet är äggets övre del
    ansikte: (x, y) => Math.max(kropp(x, y), nabbYta(x, y)),
    vila: { armV: 9, armH: 9 },
    leder: { armV: { vid: [30, 61, 4.5] }, armH: { vid: [70, 61, 4.5] } },
    hals: { nacke: 54.5, axlar: 0 },
    hand: { V: [24, 82, 4.5], H: [76, 82, 4.5], r: 3 }, // vingspetsarna
    fot: { y: 108, r: [6.5, 3.1, 9] },
  }),
  delar: ({ fot }) => [
    ...benen(fot, NABB, FJADER),
    del(hals, svarvad(AGG, DJUP, 28), FJADER),
    ritat(hals, pa(fyll(bana("M50 22 C38 22 34 30 35 44 C30 56 32 88 50 96 C68 88 70 56 65 44 C66 30 62 22 50 22", 12), [50, 60], 10), kropp, 0.45), "#ffffff", { glod: 0.75 }),
    vinge("armV", -1), vinge("armH", 1),
    ...ogon(kropp), ...kinder(kropp, 45, 14.5),
    black("huvud", pa(fyll(bana("M42.6 40.4 Q50 36.6 57.4 40.4 Q54.2 49.3 50 49.3 Q45.8 49.3 42.6 40.4", 6), [50, 43.4], 3), kropp, 0.6)),
    del("huvud", nabb(), NABB, { kant: TUNN, fram: -1.5 }),
  ],
};
