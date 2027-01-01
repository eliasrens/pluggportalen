// Spöket i 3D. Måtten kommer ur spokeArt (src/halloween/hw-avatarer.js). Huvud och kjol är ett enda tyg, med vågig fåll.
//
// Det har inga ben och svävar 11 cm över golvet, som i bilden. Det behöver inget eget i rörelserna: när det går gungar
// det fram utan steg, när det sitter vilar fållen på sitsen, och i hoppet lyfter hela tyget.

import { aggHuvud, skapaMatt } from "../fasten.js";
import { fyll, kroppYta, oval, pa } from "../bildform.js";
import { antal, mjuk, radieVid, rutnat, utat } from "../nat.js";
import { HANDFRAM, arm, black, del, kinder, ogon, profilUr, ritat } from "../delar.js";
import { fastring, par } from "../standard.js";
import { remsa } from "../runtom.js";

const TYG = "#ffffff", SKUGGA = "#E9E2F7", MUN = "#7C4A57", DJUP = 0.86, OGON = { y: 34, dx: 9, r: 6.5 };
const TYGET = profilUr("M50 13 C33 13 27 27 28 42 C29 60 27 84 25 103", 12).slice(0, -1); // ner till fållen
const FALL = [23.5, 103], VAGOR = 10;
const PROFIL = [...TYGET, FALL, [0, 104.5]];

const kropp = kroppYta(PROFIL, DJUP);
const hals = (y) => { const v = mjuk(68, 50, y); return [["huvud", v], ["bal", 1 - v]]; };
/** Fållens höjd i hållet a (radianer): spetsar neråt och bågar uppåt. */
const fall = (a) => 105 - 3.6 * Math.abs(Math.sin((VAGOR / 2) * a));

function tyget() {
  const n = TYGET.length - 1, nv = antal(n, 9), nu = antal(60, 30);
  // Under fållen går tyget in under sig självt, så att det är stängt.
  const under = [[FALL[0], 0], [FALL[0] - 2, -0.6], [12, -4], [0, -5]];
  return utat(rutnat(nu, nv + under.length, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, [r, y] = j <= nv ? TYGET[Math.round((j / nv) * n)] : [under[j - nv - 1][0], (j - nv < 3 ? fall(a) : 103) + under[j - nv - 1][1]];
    return [50 + r * Math.sin(a), y, r * DJUP * Math.cos(a)];
  }));
}

export const recept = {
  matt: skapaMatt({
    kropp: { profil: PROFIL, djup: DJUP },
    huvud: aggHuvud(PROFIL, DJUP, 60), ogon: OGON, mun: 46,
    vila: { armV: 33, armH: 42, ga: 33, sova: 32, sitt: 33, upp: 112 },
    leder: { armV: { vid: [31, 66, 0] }, armH: { vid: [69, 66, 0] } },
    hand: { V: [22, 80, HANDFRAM], H: [79, 77, HANDFRAM], r: 3.9 },
    hals: { nacke: 58 },
    rygg: { sjunk: 5 },
    golv: 116, buk: 107.1,
  }),
  delar: () => [
    del(hals, tyget(), TYG, { glod: 0.6 }),
    remsa("bal", { bredd: (y) => radieVid(PROFIL, Math.min(y, 102.9)), djup: (y) => radieVid(PROFIL, Math.min(y, 102.9)) * DJUP }, (s) => 95 - 3 * s * s, (_s, a) => fall((a * Math.PI) / 180) - 0.4, SKUGGA, { nu: 60, nv: 3 }),
    ...arm("armV", "M31 66 Q23 71 22 79", [22, 80], TYG, 0, { tjock: 3.5, nave: 3.9 }),
    ...arm("armH", "M69 66 Q76 69 78 75", [79, 77], TYG, 0, { tjock: 3.5, nave: 3.9 }),
    // strecket där armarna möter tyget, så att de har en hel kontur från sidan
    ...par((d) => fastring("bal", [50 + d * 19, 67, 0], 4.9, [d, 0, 0], ([x, y, z]) => Math.hypot(x - 50, z / DJUP) - radieVid(PROFIL, y), 2.6)),
    black("huvud", pa(fyll(oval(50, 46, 4.3, 4.9, 18), [50, 46], 2), kropp, 0.4)),
    ritat("huvud", pa(fyll(oval(50, 46, 2.1, 2.7, 14), [50, 46], 2), kropp, 0.8), MUN),
    ...ogon(kropp, OGON), ...kinder(kropp, 43, 16.5),
  ],
};
