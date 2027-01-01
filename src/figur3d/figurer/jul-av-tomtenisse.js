// Tomtenissen i 3D. Måtten kommer ur tomtenisseArt (src/jul/jul-avatarer.js). Luvan ryms under en keps, utom spetsen till
// höger, som i bilden. De smalare hattarna står uppe på luvan.

import { bana, fyll, hogst, kudde, kulYta, langsYtan, oval, pa } from "../bildform.js";
import { agg, antal, mjuk, normaler, ror, rutnat, slinga, utat } from "../nat.js";
import { HATT } from "../fasten.js";
import { BLACK, LINJE, TUNN, black, del, ogon, ritat } from "../delar.js";
import { drag, huvud, over, par, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { KROPPEN, band, farglinje, harfall, remsa } from "../runtom.js";

const HUD = "#F6D2B8", ROD = "#D94F4F", SKOR = "#5A4A44", VANTE = "#3F8C6B", GULD = "#F7C948", VIT = "#EEF3F8", SKUGGA = "#C9D7E6", NASA = "#F3A6A0", KIND = "#FFB1B8";
const OGON = { y: 38, dx: 9, r: 5.2 };

/** Luvan: [y, vänster kant, höger kant, djup] nerifrån och upp, ur bildens form. */
const LUVA = [[29, 30.5, 69.5, 19.6], [26, 30.8, 70.2, 19.2], [21, 31.8, 71.4, 16.9], [16, 33.2, 70.6, 16.4], [12, 36, 68.6, 15], [9, 39.2, 66, 13], [7, 43, 63, 10], [5.8, 48, 58.5, 6], [5.5, 53, 53, 0]];
const luva = () => utat(rutnat(antal(26, 14), LUVA.length - 1, (u, _v, _i, j) => {
  const a = u * 2 * Math.PI, [y, v, h, d] = LUVA[j];
  return [(v + h) / 2 + ((h - v) / 2) * Math.cos(a), y, d * Math.sin(a)];
}));
/** Ett rör runt huvudet på höjden y, lite högre fram så att det går fritt från ögonen. */
const runt = (y, bredd, djup, r, sidor) => {
  const N = antal(24, 14);
  return slinga(Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * 2 * Math.PI; return [50 + bredd * Math.sin(a), y - 1.1 * Math.cos(a), djup * Math.cos(a)]; }), r, sidor);
};

/** Skägget följer ansiktet och hänger ner framför halsen. */
const haka = (x, y) => (y <= 50 ? huvud(x, y) : huvud(x, 50) * (1 - 0.012 * (y - 50)));
const SKAGG = "M29.6 41 Q28 58 40 62 Q50 66 60 62 Q72 58 70.4 41 Q65 47 58 47 Q50 52 42 47 Q35 47 29.6 41";
const skagg = () => kudde(SKAGG, [50, 54], { z: over(haka, 0.6), fram: 2.6, bak: 3, inn: 0, varv: 3, steg: 4 });
/** Strecket följer skäggets egen kant punkt för punkt. Ett konturskal hade skurit in vid munnen, där kanten buktar inåt. */
const skaggstreck = () => slinga(bana(SKAGG, 4).map(([x, y]) => [x, y, haka(x, y) + 0.6]), LINJE / 2, 6);
/** Konturen från sidan: ett skal runt skäggets nedre del, vänt inåt så att bara det bakre syns. Vid munnen är det slut. */
const skaggkontur = ({ pos, tri }) => {
  const n = normaler({ pos, tri });
  return black("huvud", { pos: pos.map((p, i) => p.map((v, k) => v + n[i][k] * 1.8 * mjuk(50, 55, p[1]))), tri: tri.filter((t) => t.every((i) => pos[i][1] > 50)).map(([a, b, c]) => [c, b, a]) });
};

/** Spännet: en guldram på bältet. */
const spanne = () => ritat("bal", slinga([[46.2, 86], [53.8, 86], [55, 87.2], [55, 90.8], [53.8, 92], [46.2, 92], [45, 90.8], [45, 87.2], [46.2, 86]].map(([x, y]) => [x, y, KROPPEN.djup(89) + 1.1]), 1.1), GULD, { glod: 0.6 });

export const recept = {
  matt: stdMatt({ ogon: OGON, mun: 52, ansikte: hogst(huvud, kulYta([50, 45, huvud(50, 45) + 2.2], [2.9 + TUNN, 2.3 + TUNN, 2.6 + TUNN])), brattet: { over: 23, under: 34, bredd: 24, djup: 23.6 }, hals: { fram: 70.5, skagg: skagg().yta }, hatt: { ...HATT, luva: 9.5 }, sticker: [{ namn: "luvans spets", fot: [68, 14, 0], spets: [73.5, 17.5, 0], r: 5 }] }),
  delar: (matt) => {
    const skagget = skagg(), ansikte = over(hogst(huvud, skagget.yta), 1.6); // utanpå strecket
    return [
      ...stdKropp(matt, ROD, null, { fotter: SKOR, ben: SKOR, handfarg: VANTE }),
      band("bal", KROPPEN, 89.2, 6, BLACK, { sida: 2.2, glod: 2 }), spanne(),
      stdHuvud(HUD),
      ...harfall((a) => 62 + 88 * Math.min(1, Math.max(0, (Math.abs(a) - 68) / 50)), ROD, { nu: 28, nv: 6 }), // luvan går ner i nacken
      del("huvud", ror([[63, 12, 0], [71, 15.6, 0], [76, 22, 0], [77.6, 29, 0]], (t) => 6 - 2.4 * t, { nu: 10, nv: 7 }), ROD),
      del("huvud", luva(), ROD),
      del("huvud", agg([78, 33, 0], [3.5, 3.5, 3.5], 12, 8), VIT),
      del("huvud", runt(29.3, 20.7, 20.2, 2.75, 8), VIT, { kant: TUNN }), black("huvud", runt(32.4, 21.6, 20.6, 1.9, 5)), // den vita kanten, och strecket under den
      remsa("huvud", { bredd: () => 20.9, djup: () => 20.4 }, (_s, a) => 23.6 - 1.1 * Math.cos((a * Math.PI) / 180), () => 29, BLACK, { glod: 2, lyft: 0.2, nv: 1 }), // strecket ovanför den vita kanten
      skaggkontur(skagget), ritat("huvud", skagget, VIT), black("huvud", skaggstreck()),
      // näsans streck ligger på ansiktet, och konturen syns från sidan
      black("huvud", pa(fyll(oval(50, 45, 2.9 + TUNN, 2.3 + TUNN, 16), [50, 45], 2), huvud, 0.4)),
      del("huvud", agg([50, 45, huvud(50, 45) + 2.2], [2.9, 2.3, 2.6], 12, 8), NASA, { kant: TUNN }),
      drag("M46 52 Q50 55 54 52", skagget.yta, TUNN),
      ...par((d) => [
        ritat("huvud", pa(langsYtan(fyll(oval(50 + d * 15, 44, 4.4, 2.4, 16), [50 + d * 15, 44], 2), huvud, 50 + d * 15), ansikte, 0.5), KIND, { glod: 0.7 }),
        farglinje("huvud", bana(d < 0 ? "M40 58 Q44 60 46 58" : "M54 58 Q56 60 60 58", 5), skagget.yta, 1.6, SKUGGA),
      ]),
      ...ogon(huvud, OGON),
    ];
  },
};
