// Ugglan i 3D. Måtten kommer ur owlArt (src/art-characters-art.js). Huvud och kropp är ett ägg, som på pingvinen.

import { aggHuvud, skapaMatt } from "../fasten.js";
import { bana, fyll, kroppYta, kudde, pa, streck } from "../bildform.js";
import { mjuk, ror, svarvad } from "../nat.js";
import { TUNN, benen, black, del, kinder, ogon, profilUr, ritat, vingarm } from "../delar.js";
import { flack, gommer, orubbat, over, par, stickerPar } from "../standard.js";

const PALS = "#B08154", VINGE = "#96683F", LJUS = "#F2E3C4", NABB = "#F2A93B", DJUP = 0.86, OGON = { y: 34, dx: 10, r: 7.5 };
const AGG = profilUr("M50 14 C26 14 24 42 26 68 C28 96 36 106 50 106", 16);

const kropp = kroppYta(AGG, DJUP);
const hals = (y) => { const v = mjuk(68, 50, y); return [["huvud", v], ["bal", 1 - v]]; };
const vinge = (led, dir) => vingarm(led, dir, "M27 56 Q16 70 26 84", "M33 62 Q32 76 26 84", VINGE, { profil: AGG, djup: DJUP });

/** Näbben: bildens form vid ansiktet, som smalnar av framåt och nedåt. */
const NABBEN = kudde("M50 39 L45 45 Q50 49 55 45 L50 39", [50, 44], { z: kropp(50, 44) - 1, fram: 7, bak: 1, inn: 1.1 });
const nabbYta = (x, y) => (Math.abs(x - 50) < 5 && y > 39.5 && y < 47 ? NABBEN.yta(x, y) : 0);

/** Tre tår framåt och en bakåt, utan kontur som i bilden. Undersidan är rundad, så att foten rullar på golvet. */
const tar = (led, fx) => [
  ...[-4, 0, 4].map((ut) => [[fx, 105.5, 1], [fx + ut * 0.55, 111.5, 1.8], [fx + ut * 0.85, 113.8, 3.6], [fx + ut, 112.8, 6]]),
  [[fx, 108, 0.5], [fx, 112.8, -0.5], [fx, 112.8, -3]],
].map((p) => ritat(led, ror(p, 1.7, { nu: 8, nv: 5 }), NABB));

export const recept = {
  matt: skapaMatt({
    kropp: { profil: AGG, djup: DJUP },
    huvud: aggHuvud(AGG, DJUP, 68), ogon: OGON, mun: 46,
    ansikte: (x, y) => Math.max(kropp(x, y), nabbYta(x, y)),
    vila: { armV: 9, armH: 9, ga: 16, sving: 0.5, upp: 90, lut: -0.1 },
    leder: { armV: { vid: [30, 60, 0] }, armH: { vid: [70, 60, 0] } },
    hals: { nacke: 47, axel: null }, // ovanför vingarna också när de är lyfta
    hand: { V: [26, 82, 0], H: [74, 82, 0], r: 3 }, // vingspetsarna
    fot: { y: 114.1, z: 1.6, r: [5.7, 1, 5.6], kant: 0 },
    sticker: stickerPar("örontofs", [66, 19], [73, 8], 5),
  }),
  delar: ({ fot }) => [
    ...benen(fot, NABB, NABB, { tjock: 1.9, kant: 0, form: tar }),
    del(hals, svarvad(AGG, DJUP, 28), PALS),
    ...orubbat(par((d) => del("huvud", kudde(`M${50 + d * 20} 24 L${50 + d * 24} 6 L${50 + d * 10} 14 L${50 + d * 20} 24`, [50 + d * 18, 15.5], { fram: 4 }), PALS)), { hattar: gommer("hw-kattoron") }),
    // ljus mage med fjäderbågar, och ansiktsskivan
    flack(hals, "M35 62 Q50 54 65 62 Q68 92 50 98 Q32 92 35 62", [50, 76], kropp, LJUS, { ringar: 8 }),
    ...["M40 74 Q44 79 48 74", "M52 74 Q56 79 60 74", "M44 84 Q48 89 52 84"].map((d) => black("bal", pa(streck(bana(d), TUNN), kropp, 0.8))),
    flack(hals, "M32 34 Q50 22 68 34 Q60 46 50 46 Q40 46 32 34", [50, 36], kropp, LJUS),
    ...vinge("armV", -1), ...vinge("armH", 1),
    ...ogon(over(kropp), OGON), ...kinder(kropp, 46, 16),
    // strecket runt näbben
    black("huvud", pa(fyll(bana("M50 36.8 L42.8 45.8 Q50 51.2 57.2 45.8 L50 36.8", 6), [50, 44.5], 3), kropp, 0.6)),
    del("huvud", kudde("M50 39 L45 45 Q50 49 55 45 L50 39", [50, 44], { z: kropp(50, 44) - 1, fram: 7, bak: 1, inn: 1.1 }), NABB, { kant: TUNN, fram: -1.5 }),
  ],
};
