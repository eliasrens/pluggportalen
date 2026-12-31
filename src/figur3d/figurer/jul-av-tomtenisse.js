// Tomtenissen i 3D. Måtten kommer ur tomtenisseArt (src/jul/jul-avatarer.js). Luvan ryms under en köpt hatt, utom spetsen
// till höger, som i bilden.

import { agg, antal, bana, fyll, kudde, oval, pa, ror, rutnat, slinga, utat } from "../nat.js";
import { BLACK, LINJE, TUNN, del, ogon, ritat } from "../delar.js";
import { drag, huvud, linje, over, par, stdHuvud, stdKropp, stdMatt } from "../standard.js";
import { KROPPEN, band, farglinje, harfall, remsa } from "../runtom.js";

const HUD = "#F6D2B8", ROD = "#D94F4F", SKOR = "#5A4A44", VANTE = "#3F8C6B", GULD = "#F7C948", VIT = "#EEF3F8", SKUGGA = "#C9D7E6", NASA = "#F3A6A0", KIND = "#FFB1B8";
const OGON = { y: 38, dx: 9, r: 5.2 };

/** Luvan: [y, vänster kant, höger kant, djup] nerifrån och upp, ur bildens form. */
const LUVA = [[29, 30.5, 69.5, 19.6], [26, 30.8, 70.2, 19.2], [21, 31.8, 71.4, 16.9], [16, 33.2, 70.6, 16.4], [12, 36, 68.6, 15], [9, 39.2, 66, 13], [7, 43, 63, 10], [5.8, 48, 58.5, 6], [5.5, 53, 53, 0]];
const luva = () => utat(rutnat(antal(26, 14), LUVA.length - 1, (u, _v, _i, j) => {
  const a = u * 2 * Math.PI, [y, v, h, d] = LUVA[j];
  return [(v + h) / 2 + ((h - v) / 2) * Math.cos(a), y, d * Math.sin(a)];
}));
/** Den vita kanten, lite högre fram så att den går fri från ögonen. */
const kant = () => {
  const N = antal(24, 14);
  return slinga(Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * 2 * Math.PI; return [50 + 20.7 * Math.sin(a), 29.3 - 1.1 * Math.cos(a), 20.2 * Math.cos(a)]; }), 2.75, 8);
};

/** Skägget följer ansiktet och hänger ner framför halsen. */
const haka = (x, y) => (y <= 50 ? huvud(x, y) : huvud(x, 50) * (1 - 0.012 * (y - 50)));
const SKAGG = "M29.6 41 Q28 58 40 62 Q50 66 60 62 Q72 58 70.4 41 Q65 47 58 47 Q50 52 42 47 Q35 47 29.6 41";
const skagg = () => kudde(SKAGG, [50, 54], { z: haka, fram: 2.6, bak: 3, varv: 4, steg: 4 });

/** Spännet: en guldram på bältet. */
const spanne = () => ritat("bal", slinga(bana("M46 86 L50 86 L54 86 Q55 86 55 87 L55 89 L55 91 Q55 92 54 92 L50 92 L46 92 Q45 92 45 91 L45 89 L45 87 Q45 86 46 86", 2).map(([x, y]) => [x, y, KROPPEN.djup(89) + 1.1]), 1.1), GULD, { glod: 0.6 });

export const recept = {
  matt: stdMatt({ ogon: OGON, mun: 52, hals: { fram: 70.5 }, sticker: [{ namn: "luvans spets", fot: [68, 14, 0], spets: [73.5, 17.5, 0], r: 5 }] }),
  delar: (matt) => {
    const skagget = skagg();
    return [
      ...stdKropp(matt, ROD, null, { fotter: SKOR, ben: SKOR, handfarg: VANTE }),
      band("bal", KROPPEN, 89.2, 6, BLACK, { sida: 2.2, glod: 2 }), spanne(),
      stdHuvud(HUD),
      ...harfall((a) => 62 + 88 * Math.min(1, Math.max(0, (Math.abs(a) - 68) / 50)), ROD, { nu: 28, nv: 6 }), // luvan går ner i nacken
      del("huvud", ror([[63, 12, 0], [71, 15.6, 0], [76, 22, 0], [77.6, 29, 0]], (t) => 6 - 2.4 * t, { nu: 10, nv: 8 }), ROD),
      del("huvud", luva(), ROD),
      del("huvud", agg([78, 33, 0], [3.5, 3.5, 3.5], 12, 8), VIT),
      del("huvud", kant(), VIT),
      remsa("huvud", { bredd: () => 20.9, djup: () => 20.4 }, (_s, a) => 23.6 - 1.1 * Math.cos((a * Math.PI) / 180), () => 29, BLACK, { glod: 2, lyft: 0.2, nv: 1 }), // strecket ovanför den vita kanten
      del("huvud", skagget, VIT), linje(bana(SKAGG, 6), over(haka, 0.7), LINJE - 0.3, 28),
      del("huvud", agg([50, 45, huvud(50, 45) + 1.4], [2.9, 2.3, 2.6], 12, 8), NASA, { kant: TUNN }),
      drag("M46 52 Q50 55 54 52", skagget.yta, TUNN),
      ...par((d) => [
        ritat("huvud", pa(fyll(oval(50 + d * 15, 44, 3.6, 2.4, 16), [50 + d * 15, 44], 2), (x, y) => Math.max(huvud(x, y), skagget.yta(x, y)), 0.7), KIND, { glod: 0.7 }),
        farglinje("huvud", bana(d < 0 ? "M40 58 Q44 60 46 58" : "M54 58 Q56 60 60 58", 5), skagget.yta, 1.6, SKUGGA),
      ]),
      ...ogon(huvud, OGON),
    ];
  },
};
