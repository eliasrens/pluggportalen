// Prov: katten i 3D (#1030). Måtten kommer ur catArt (src/art-characters-art.js).

import { agg, bana, fyll, hogst, kroppYta, kulYta, mellan, oronYta, oval, pa, ror, spetsora, streck, svarvad } from "./nat.js";
import { LEDER, STDKROPP, TUNN, arm, ben, black, del, kinder, ogon, ritat, svans } from "./kropp.js";

const PALS = "#A8BAD1", MAGE = "#E8EFF9", ROSA = "#F5C1CB", NOSFARG = "#E88A9C";
const HUVUD = [[50, 36, 0], [20.5, 20.5, 19.5]], NOS = [[50, 45, 9], [8.5, 6, 13]], DJUP = 0.82;

const huvud = kulYta(...HUVUD), ansikte = hogst(huvud, kulYta(...NOS)), kropp = kroppYta(STDKROPP, DJUP);

function ora(dir) {
  const x = 50 + dir * 14, tre = [[x - dir * 4.2, 24], [x + dir * 3.9, 5.5], [x + dir * 10, 21]], yta = oronYta(...tre, 5, 0);
  return [
    del("huvud", spetsora(...tre, 5, 0), PALS),
    ritat("huvud", pa(mellan([[x - dir * 1.5, 19], [x + dir * 4, 8.5]], [[x + dir * 8, 17], [x + dir * 4, 8.5]], 10, 6), yta, 0.7), ROSA),
  ];
}

/** Morrhår: från kinden ut i luften och bakåt, så att de syns också från sidan. */
const morrhar = (dir, y0, y1) =>
  black("huvud", ror([[50 + dir * 16, y0, huvud(50 + dir * 16, y0) - 0.3], [50 + dir * 21, (y0 + y1) / 2, 8], [50 + dir * 26, y1, 0]], TUNN / 2, { nu: 6, nv: 4 }));

export const KATT = {
  matt: {
    namn: "Katten", id: "cat", leder: LEDER, vila: { armV: 31, armH: 55 },
    kropp: { profil: STDKROPP, djup: DJUP }, hals: { nacke: 61, axlar: 4.5 },
  },
  delar: [
    ...ben("benV", 40, PALS), ...ben("benH", 60, PALS),
    del("bal", svarvad(STDKROPP, DJUP, 32), PALS),
    ritat("bal", pa(fyll(oval(50, 87, 12.5, 13.5, 24), [50, 87], 5), kropp, 0.5), MAGE, { glod: 0.5 }),
    ...arm("armV", "M37 66 Q29 72 28 80", [28, 81], PALS),
    ...arm("armH", "M63 66 Q75 68 78 75", [79, 77], PALS),
    // svans som ringlar
    ...svans([[50, 95, -13], [60, 98, -18], [72, 98.5, -18], [81, 94, -16], [83.5, 85, -14], [80.5, 79, -12], [74, 78, -11]], 3.5, PALS, { kant: 2.25, nu: 10, nv: 18 }),
    ...ora(-1), ...ora(1),
    del("huvud", agg(...HUVUD, 28, 18), PALS),
    del("huvud", agg(...NOS, 18, 12), PALS, { kant: 2.2 }),
    del("huvud", agg([50, 41.5, 20.6], [3.2, 2.5, 2.4], 12, 8), NOSFARG, { kant: 0 }),
    black("huvud", pa(streck(bana("M46 45 Q48 48 50 45 Q52 48 54 45", 6), TUNN), ansikte, 0.45)),
    ...[-1, 1].flatMap((d) => [morrhar(d, 41, 40), morrhar(d, 45, 46)]),
    ...ogon(huvud), ...kinder(huvud),
  ],
};
