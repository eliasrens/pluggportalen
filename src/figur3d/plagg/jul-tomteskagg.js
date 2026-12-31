// Tomteskägget i 3D. Måtten kommer ur jul-art-kostymer.js. Skägget hänger från kinderna ner framför hakan och halsen, och
// mustaschen ligger på nosen. Munnen syns emellan, som i bilden.

import { TUNN, black, del, ritat } from "../delar.js";
import { framsida, lins, omkrets } from "../ansikten.js";
import { bana, mjuk, pa, slinga, streck, strimma } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("skagg", 60, 34), KANT = 3 * B.s, SNO = "#EEF3F8";
const UPPE = "M5.4 8 Q10 13 18 13 Q24 19 30 18 Q36 19 42 13 Q50 13 54.6 8", NERE = "M4 9 Q2.5 20 12 27 Q20 32 30 31 Q40 32 48 27 Q57.5 20 56 9";
const MUSTASCH = "M30 8 Q22 3 14 7 Q9 10 11 14 Q20 15 30 11 Q40 15 49 14 Q51 10 46 7 Q38 3 30 8";

function tomteskagg(matt) {
  const { huvud, hals, hatt } = matt, eget = hatt.platt || !!hals.skagg, fram = framsida(matt, { max: 2 }), brett = huvud.bredd(46) + 7, djup = huvud.djup(46), [n, ut] = hatt.platt ? [2.4, 0.85] : [2, 0.72]; // en låda är platt fram
  // Där kinden viker bakåt lyfts skägget mer, så att det är lika långt från ytan överallt.
  const lyft = (x, y) => 1.5 * Math.min(3, Math.hypot(1, (huvud.yta(x + 0.2, y) - huvud.yta(x - 0.2, y)) / 0.4));
  const utanpa = (x, y) => Math.max(...[hals.skagg, hals.haka].map((f) => (f ? f(x, y) + 0.8 : 0)));
  // Välvt runt ansiktet, och rakt ner från hakan. En halsduk får plats bakom.
  const z = (x, y) => Math.max(djup * (ut + 0.12 * mjuk(48, 60, y)) * Math.max(0, 1 - Math.abs((x - 50) / brett) ** n) ** (1 / n), fram(x, y) + (hatt.platt ? lyft(x, y) : 1.5), utanpa(x, y), matt.kropp.yta(x, y) + 5.5 * mjuk(46, 56, y));
  const skagg = strimma(bana(B.d(UPPE), 7), bana(B.d(NERE), 7), { z, fram: 3.6, bak: eget ? 1.5 : 6, inn: KANT / 2, nu: 40, nv: 14 });
  const lapp = omkrets(matt, [B.y(6), B.y(13)], { nos: true }), mustasch = lins(B.d(MUSTASCH), [B.x(30), B.y(9.8)], (x) => lapp.z(x) + 1.6, "#ffffff", TUNN * B.s, { tjock: 1.6, bak: hals.skagg ? 3 : 1.6, varv: 5 });
  // På en låda viker kinden tvärt, och utanpå figurens eget skägg är det trångt. Där går konturskalet ner i ansiktet, så
  // ett eget streck följer skäggets kant.
  const kanten = [...bana(B.d(UPPE), 7), ...bana(B.d(NERE), 7).reverse()], streckad = eget ? [black("huvud", slinga([...kanten, kanten[0]].map(([x, y]) => [x, y, z(x, y)]), KANT / 2, 6))] : [];
  return [
    del("huvud", skagg, SNO, { kant: KANT, fram: 1.2, glod: 0.5 }), ...streckad,
    ...["M16 21 Q20 26 24 22", "M27 26 Q30 29 33 26", "M36 22 Q40 26 44 21"].map((d) => ritat("huvud", pa(streck(bana(B.d(d), 6), 1.8 * B.s), skagg.yta, hals.skagg ? 1.4 : 0.5), "#C9D7E6", { glod: 0.5 })),
    { ...mustasch.del, glod: 0.6 },
  ];
}

export const recept = { plats: "ansikte", delar: tomteskagg };
