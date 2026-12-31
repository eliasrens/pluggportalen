// Kepsen i 3D. Måtten kommer ur art-wearables-hatt.js, och baksidan ur bak-plagg.js.

import { BLACK, TUNN, black, del, ritat } from "../delar.js";
import { HATT, passaHatt } from "../fasten.js";
import { agg, antal, bana, fyll, klam, oval, pa, ror, rutnat, streck, utat } from "../nat.js";

const ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948";

const KANT_Y = HATT.kant, TOPP_Y = -0.5, BRED = HATT.bredd; // kepsens nederkant, topp och halva bredd
/** Kupolen: bildens lite fyrkantiga kulle. */
const kulle = (h) => BRED * (1 - klam(h) ** 2.3) ** (1 / 2.1);
const kulYta = (x, y) => Math.sqrt(Math.max(0, kulle((KANT_Y - y) / (KANT_Y - TOPP_Y)) ** 2 - (x - 50) ** 2));

/** under = färgen på undersidan. Den syns bara på en hatt som lutar, och är då mörk som strecket mot hjässan. */
function keps(under) {
  const N = antal(9, 5), M = antal(32, 14);
  const kupol = rutnat(antal(24, 12), N + 1, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, h = Math.sin((Math.min(j, N) / N) * Math.PI / 2), r = j > N ? 0 : kulle(h);
    return [50 + r * Math.cos(a), KANT_Y - (KANT_Y - TOPP_Y) * h, r * Math.sin(a)];
  });
  const ring = Array.from({ length: M + 1 }, (_, i) => { const a = (i / M) * 2 * Math.PI; return [50 + (BRED + 0.2) * Math.cos(a), KANT_Y - 1.6, (BRED + 0.2) * Math.sin(a)]; });
  // En hatt som lutar står på huvudet med kanten. Ett streck längs den döljer den ojämna linjen där de skär varandra. Det
  // är tunt fram, där kanten går fri under skärmen. Bågen börjar och slutar mitt fram.
  const mote = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [50 + (BRED + 0.2) * Math.sin(a), KANT_Y + 1, (BRED + 0.2) * Math.cos(a)]; });
  const botten = fyll(oval(50, 0, BRED, BRED, 24), [50, 0], 2);
  // Skärmen: en böjd platta framåt, tunnast ytterst. Den böjer sig ner vid sidorna, utom på en hatt som lutar: där hade
  // sidorna gått ner i huvudet.
  const ner = under === BLACK ? 0 : 2.2;
  const skarm = rutnat(antal(18, 8), antal(10, 6), (u, v) => {
    const a = (u - 0.5) * Math.PI, b = v * 2 * Math.PI, ut = 1 - (0.5 - 0.5 * Math.cos(b)), upp = Math.sin(b) * 1.1;
    const inre = BRED - 2.5, langd = 13.5 * Math.cos(a) ** 0.7 + 2.2, r = inre + langd * ut;
    const x = r * Math.sin(a) * (1 - 0.16 * ut), z = r * Math.cos(a);
    return [50 + x, KANT_Y - 1.2 - upp + 4 * ut * Math.cos(a) + ner * Math.sin(a) ** 2 * ut, z];
  });
  return [
    del("huvud", utat(kupol), ROD),
    ritat("huvud", { pos: botten.pos.map(([x, z]) => [x, KANT_Y, z]), tri: [...botten.tri, ...botten.tri.map((t) => [...t].reverse())] }, under, { glod: under === BLACK ? 2 : 0 }),
    del("huvud", utat(skarm), ROD_MORK, { kant: 2.6 }),
    del("huvud", agg([50, -2, 0], [2.4, 1.9, 2.4], 12, 8), GUL, { kant: 1.9 }),
    black("huvud", ror(ring, 0.9, { nu: 6, nv: 32 })), // strecket mellan kullen och skärmen
    ...(under === BLACK ? [black("huvud", ror(mote, (t) => 0.8 + 1.5 * Math.min(1, 2.4 * Math.sin(Math.PI * t) ** 2), { nu: 6, nv: 24 }))] : []),
    // sömmen fram, och öppningen med spännband i nacken
    black("huvud", pa(streck(bana("M50 1 Q53.5 8 52.6 16", 8), 1.9), kulYta, 0.35)),
    ritat("huvud", pa(fyll(bana("M41 21.6 Q41 10 50 10 Q59 10 59 21.6 L50 21.6 L41 21.6", 8), [50, 18], 3), kulYta, 0.35, -1), ROD_MORK),
    black("huvud", pa(streck(bana("M41 21.4 Q41 10 50 10 Q59 10 59 21.4", 8), TUNN), kulYta, 0.55, -1)),
    black("huvud", pa(streck([[40.5, 20], [45, 20.4], [50, 20.5], [55, 20.4], [59.5, 20]], 4.6), kulYta, 0.6, -1)),
    ritat("huvud", pa(streck([[40.8, 20], [45, 20.4], [50, 20.5], [55, 20.4], [59.2, 20]], 2.4), kulYta, 0.85, -1), ROD),
  ];
}

export const recept = { plats: "hatt", delar: ({ hatt }) => passaHatt(keps(hatt.lut ? BLACK : ROD_MORK), hatt) };
