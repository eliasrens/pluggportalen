// Kycklingen i 3D. Måtten kommer ur chickArt (src/art-characters-art.js).

import { bana, fyll, hogst, kulYta, pa } from "../bildform.js";
import { rutnat, utat } from "../nat.js";
import { TUNN, black, del, kinder, ogon } from "../delar.js";
import { form, gommer, huvud, stdHuvud, stdKropp, stdMatt, uppstick } from "../standard.js";

const PALS = "#F7D94A", MAGE = "#FBEE9C", NABB = "#F2A93B";
const ansikte = hogst(huvud, kulYta([50, 44.5, 17], [5.5, 4, 9]));

/** Näbben: bildens fyrkant vid ansiktet, som smalnar av framåt. */
function nabb() {
  const kant = bana("M45.2 44 L47.6 42.4 L50 41 L52.4 42.4 L54.8 44 L52.4 46 L50 47.8 L47.6 46 L45.2 44"), varv = [[1, 0], [0.97, 2], [0.75, 5], [0.4, 7.8], [0, 9]], z0 = huvud(50, 44) - 1.5;
  return utat(rutnat(kant.length - 1, varv.length - 1, (_u, _v, i, j) => {
    const [k, ut] = varv[j];
    return [50 + (kant[i][0] - 50) * k, 44.4 + (kant[i][1] - 44.4) * k + ut * 0.1, z0 + ut];
  }));
}

export const recept = {
  matt: stdMatt({ ansikte, mun: 44.5, sticker: [{ namn: "tofs", fot: [50, 15, 0], spets: [50, 2, 0], r: 7 }] }),
  delar: (matt) => [
    ...stdKropp(matt, PALS, MAGE, { fotter: NABB, ben: NABB }),
    ...uppstick([form("huvud", "M45 17 L43 4 L48 11 L50 2 L52 11 L57 4 L55 17 L45 17", [50, 13], PALS, { fram: 3.2, kant: TUNN })], { upp: 3, hattar: { ...gommer("keps", "tomtemossa", "vintermossa", "strahatt", "kockmossa", "vikinghjalm", "krona", "myst-stjarnkrona", "riddarhjalm", "myst-manhatt", "jul-tomteluva", "cowboyhatt", "hw-pumpahuvud"), "myst-blomkrans": { upp: -2 } } }), // fjädertofs
    stdHuvud(PALS),
    black("huvud", pa(fyll(bana("M42.2 44 L50 38.7 L57.8 44 L50 50.4 L42.2 44"), [50, 44.4], 3), huvud, 0.6)),
    del("huvud", nabb(), NABB, { kant: TUNN, fram: -1.5 }),
    ...ogon(huvud), ...kinder(huvud, 46),
  ],
};
