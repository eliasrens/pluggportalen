// Draken i 3D. Måtten kommer ur dragonArt (src/art-characters-art.js).

import { bana, hogst, kulYta, pa, ror, streck } from "../nat.js";
import { BLACK, TUNN, black, del, kinder, ogon } from "../delar.js";
import { SVANS, doljs, form, huvud, kropp, nosmatt, nosparti, par, prick, skratt, stdHuvud, stdKropp, stdMatt, stickerPar, svansUr } from "../standard.js";

const PALS = "#58C6A9", LJUS = "#C9F0DC", VINGE = "#9ADBC8", HORN = "#FFF3DC";
const NOS = nosmatt(45, 10, 6.2, 24.5), ansikte = hogst(huvud, kulYta(...NOS));

/** Hornens spetsar när en tät mössa döljer resten: hela koner som går rent genom den. */
const spetsar = () => par((d) => [del("huvud", ror([[50 + d * 9, 14, 0], [50 + d * 14, 9.4, 0], [50 + d * 19.6, 4.2, 0]], (t) => 3.6 - 3.2 * t, { nu: 12, nv: 6 }), HORN, { kant: 1.8 })]);

export const recept = {
  spetsar,
  matt: stdMatt({ ansikte, mun: 48, svans: SVANS, sticker: stickerPar("horn", [61, 16], [65.2, 5.6], 4), rygg: { vingar: { x: 79, y: 67, z: -9 } } }),
  delar: (matt) => [
    // vingarna bakom kroppen
    ...par((d) => {
      const x = (v) => 50 + d * v;
      return form("bal", `M${x(15)} 62 Q${x(40)} 56 ${x(38)} 74 Q${x(30)} 70 ${x(26)} 76 Q${x(24)} 68 ${x(13)} 72 L${x(15)} 62`, [x(26), 66], VINGE, { z: -9, fram: 2.4 });
    }),
    ...svansUr("M64 98 Q82 100 86 88", PALS),
    form("svans", "M83 90 L92 80 L94 92 L83 90", [89.7, 87.5], PALS, { z: -13, fram: 3 }),
    ...stdKropp(matt, PALS, LJUS),
    ...["M42 76 Q50 72 58 76", "M41 85 Q50 81 59 85", "M42 94 Q50 90 58 94"].map((d) => black("bal", pa(streck(bana(d), TUNN), kropp, 0.9))),
    ...doljs(par((d) => form("huvud", `M${50 + d * 12} 17 L${50 + d * 15.2} 5.6 L${50 + d * 6} 12 L${50 + d * 12} 17`, [50 + d * 11.3, 11.8], HORN, { fram: 4 }))),
    stdHuvud(PALS),
    nosparti(NOS, LJUS), ...par((d) => prick("huvud", 50 + d * 4, 43.5, 1.5, ansikte, BLACK)), ...skratt(ansikte, 48, 5.5),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
