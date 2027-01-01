// Kepsen i 3D. Måtten kommer ur art-wearables-hatt.js, och baksidan ur bak-plagg.js.

import { TUNN, black, del, ritat } from "../delar.js";
import { HATT, passaHatt } from "../fasten.js";
import { insida } from "../hattar.js";
import { bana, fyll, pa, streck } from "../bildform.js";
import { agg, antal, klam, ror, rutnat, utat } from "../nat.js";

const ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948";

const KANT_Y = HATT.kant, TOPP_Y = -0.5, BRED = HATT.bredd; // kepsens nederkant, topp och halva bredd
/** Kupolen: bildens lite fyrkantiga kulle. h = 0 vid nederkanten, 1 i toppen. */
export const kulle = (h) => BRED * (1 - klam(h) ** 3.5) ** (1 / 2.5);
const kulYta = (x, y) => Math.sqrt(Math.max(0, kulle((KANT_Y - y) / (KANT_Y - TOPP_Y)) ** 2 - (x - 50) ** 2));

function keps(lutar) {
  const N = antal(9, 5), M = antal(32, 14);
  const kupol = rutnat(antal(24, 12), N + 1, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, h = Math.sin((Math.min(j, N) / N) * Math.PI / 2), r = j > N ? 0 : kulle(h);
    return [50 + r * Math.cos(a), KANT_Y - (KANT_Y - TOPP_Y) * h, r * Math.sin(a)];
  });
  const ring = Array.from({ length: M + 1 }, (_, i) => { const a = (i / M) * 2 * Math.PI; return [50 + (BRED + 0.2) * Math.cos(a), KANT_Y - 1.6, (BRED + 0.2) * Math.sin(a)]; });
  // En hatt som lutar står på huvudet med kanten. Ett streck längs den döljer den ojämna linjen där de skär varandra. Det
  // är tunt fram, där kanten går fri under skärmen. På en rak hatt fyller det glipan mellan kullen och skärmen. Bågen börjar och slutar mitt fram.
  const mote = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [50 + (BRED + 0.2) * Math.sin(a), KANT_Y + 1, (BRED + 0.2) * Math.cos(a)]; });
  // Skärmen: en böjd platta framåt, tunnast ytterst. Vid sidorna följer den kullens kant, så att huvudet inte syns emellan.
  const boj = lutar ? 1 : 2;
  const skarm = rutnat(antal(18, 8), antal(10, 6), (u, v) => {
    const a = (Math.PI / 2) * Math.sin((u - 0.5) * Math.PI), b = v * 2 * Math.PI, ut = 1 - (0.5 - 0.5 * Math.cos(b)), upp = Math.sin(b) * 1.1;
    const inre = BRED - 2.5, langd = 13.5 * Math.cos(a) ** 0.7 + 2.2, r = inre + langd * ut;
    const x = r * Math.sin(a) * (1 - 0.16 * ut), z = r * Math.cos(a);
    return [50 + x, KANT_Y - 1.2 - upp + 4 * ut * Math.max(0, Math.cos(a)) ** boj, z];
  });
  return [
    del("huvud", utat(kupol), ROD),
    insida(BRED, KANT_Y, ROD_MORK),
    del("huvud", utat(skarm), ROD_MORK, { kant: 2.6 }),
    del("huvud", agg([50, -2, 0], [2.4, 1.9, 2.4], 12, 8), GUL, { kant: 1.9 }),
    black("huvud", ror(ring, 0.9, { nu: 6, nv: 32 })), // strecket mellan kullen och skärmen
    black("huvud", ror(mote, lutar ? (t) => 0.8 + 1.5 * Math.min(1, 2.4 * Math.sin(Math.PI * t) ** 2) : 1.2, { nu: 6, nv: 24 })),
    // sömmen fram, och öppningen med spännband i nacken
    black("huvud", pa(streck(bana("M50 1 Q53.5 8 52.6 16", 8), 1.9), kulYta, 0.35)),
    ritat("huvud", pa(fyll(bana("M41 21.6 Q41 10 50 10 Q59 10 59 21.6 L50 21.6 L41 21.6", 8), [50, 18], 3), kulYta, 0.35, -1), ROD_MORK),
    black("huvud", pa(streck(bana("M41 21.4 Q41 10 50 10 Q59 10 59 21.4", 8), TUNN), kulYta, 0.55, -1)),
    black("huvud", pa(streck([[40.5, 20], [45, 20.4], [50, 20.5], [55, 20.4], [59.5, 20]], 4.6), kulYta, 0.6, -1)),
    ritat("huvud", pa(streck([[40.8, 20], [45, 20.4], [50, 20.5], [55, 20.4], [59.2, 20]], 2.4), kulYta, 0.85, -1), ROD),
  ];
}

export const recept = { plats: "hatt", stick: { ut: 0 }, delar: ({ hatt }) => passaHatt(keps(!!hatt.lut), hatt) };
