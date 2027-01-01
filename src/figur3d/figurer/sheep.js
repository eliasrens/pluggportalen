// Fåret i 3D. Måtten kommer ur sheepArt (src/art-characters-art.js). Ullen är ett eget lager: puffar runt kroppen och
// en mössa av ull över hjässan och nacken, som i dagens bild och baksida.

import { bana, fyll, kudde, pa } from "../bildform.js";
import { agg, klam, normaler, radieVid, svarvad } from "../nat.js";
import { STDKROPP, LINJE, armar, benen, black, del, kinder, ogon, ritat } from "../delar.js";
import { DJUP, HUVUD, fastring, huvud, kalott, leende, linje, nos, over, par, stdMatt } from "../standard.js";

const ULL = "#F4F1F6", MORK = "#5E5766";
const LUGG = "M29 30 Q31 17 41 23 Q45 14 50 22 Q55 14 59 23 Q69 17 71 30 Q60 33 50 32 Q40 33 29 30";

const LUGGEN = kudde(LUGG, [50, 26], { z: huvud, fram: 2.6, inn: 0 }); // ytan: lite tjockare på mitten

/** Puffarna: [avstånd från mitten, y, z, radie]. De sitter bakom armarna, så att en arm som svänger går fri. */
const PUFFAR = par((d) => [[13, 69, -11, 6.8], [18, 88, -10, 7.2], [10, 100, -1, 7.2], [13, 79.5, -13, 6]].map(([x, y, z, r]) => [[50 + d * x, y, z], r]));

/** Alla puffar med streck där de möter kroppen och varandra. Strecket täcker puffens egen kontur, som annars syns bredvid. */
function puffar() {
  const kropp = ([x, y, z]) => Math.hypot(x - 50, z / DJUP) - radieVid(STDKROPP, y);
  return PUFFAR.flatMap(([c, r], i) => {
    const andra = PUFFAR.filter((_, k) => k !== i), ut = [c[0] - 50, 0, c[2]], l = Math.hypot(...ut);
    const ute = (p) => Math.min(kropp(p), ...andra.map(([m, s]) => Math.hypot(...p.map((v, k) => v - m[k])) - s));
    return [del("bal", agg(c, [r, r, r], 11, 6), ULL, { kant: 1.9 }), fastring("bal", c, r + 0.9, ut.map((v) => v / l), ute, 3)];
  });
}

/** Bålen. Dess kontur smalnar av inne i puffarna: där syns puffens ring, och annars hade konturen blivit ett extra streck bredvid. */
function bal() {
  const nat = svarvad(STDKROPP, DJUP, 26), n = normaler(nat);
  const ute = (p) => Math.min(...PUFFAR.map(([c, r]) => Math.hypot(...p.map((v, k) => v - c[k])) - r));
  return { ...del("bal", nat, ULL), kanter: nat.pos.map((p, i) => LINJE * klam(ute(p.map((v, k) => v + n[i][k] * LINJE)) / 3, 0.2)) };
}

export const recept = {
  matt: stdMatt({ mun: 48, vila: { armV: 31, armH: 55, ga: 45 }, buk: 109.1, rygg: { djup: 17.8 } }),
  delar: ({ fot }) => [
    ...benen(fot, MORK),
    bal(),
    ...armar(MORK),
    ...puffar(),
    // hängande öron, med ett streck där de sitter fast
    ...par((d) => [del("huvud", agg([50 + d * 23, 35, 0], [5, 2.5, 3], 12, 7), MORK), black("huvud", agg([50 + d * 19.8, 35, 0], [1.4, 5.3, 5.8], 12, 6))]),
    del("huvud", agg(...HUVUD, 26, 14), MORK),
    kalott(ULL, { lut: 0, fram: 73, ner: 76 }), // ullen över bakhuvudet. Framifrån är hjässan mörk ovanför luggen
    ritat("huvud", pa(fyll(bana(LUGG, 4), [50, 26], 6), LUGGEN.yta), ULL),
    linje(bana(LUGG, 4), over(huvud, 0.4), LINJE - 0.4, 36),
    nos(over(huvud), 45, MORK, 2.6, 2), leende(huvud, 48, 4),
    ...ogon(huvud), ...kinder(huvud, 45),
  ],
};
