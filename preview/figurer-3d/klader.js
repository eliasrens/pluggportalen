// ============================================================================
// Prov: figurernas kläder i 3D (#1030): kepsen och pärlhalsbandet ur shoppen (art-wearables-hatt.js och
// -hals.js, kepsens baksida ur bak-plagg.js). Ett plagg är ett recept som figurerna, men det följer en enda led.
// Halsbandet läggs längs figurens egen kropp, så samma recept passar alla.
// ============================================================================

import { agg, bana, fyll, klam, oval, pa, radieVid, ror, rutnat, streck, utat } from "./nat.js";
import { TUNN, black, del, ritat } from "./kropp.js";

const ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948";

const KANT_Y = 21, TOPP_Y = -0.5, BRED = 18.3; // kepsens nederkant, topp och halva bredd
/** Kupolen: bildens lite fyrkantiga kulle. */
const kulle = (h) => BRED * (1 - klam(h) ** 2.3) ** (1 / 2.1);
const kulYta = (x, y) => Math.sqrt(Math.max(0, kulle((KANT_Y - y) / (KANT_Y - TOPP_Y)) ** 2 - (x - 50) ** 2));

export function keps() {
  const N = 9;
  const kupol = rutnat(24, N + 1, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, h = Math.sin((Math.min(j, N) / N) * Math.PI / 2), r = j > N ? 0 : kulle(h);
    return [50 + r * Math.cos(a), KANT_Y - (KANT_Y - TOPP_Y) * h, r * Math.sin(a)];
  });
  const ring = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 2 * Math.PI; return [50 + (BRED + 0.2) * Math.cos(a), KANT_Y - 1.6, (BRED + 0.2) * Math.sin(a)]; });
  const botten = fyll(oval(50, 0, BRED, BRED, 24), [50, 0], 2);
  // Skärmen: en böjd platta framåt, tunnast ytterst.
  const skarm = rutnat(18, 10, (u, v) => {
    const a = (u - 0.5) * Math.PI, b = v * 2 * Math.PI, ut = 1 - (0.5 - 0.5 * Math.cos(b)), upp = Math.sin(b) * 1.1;
    const inre = BRED - 2.5, langd = 13.5 * Math.cos(a) ** 0.7 + 2.2, r = inre + langd * ut;
    const x = r * Math.sin(a) * (1 - 0.16 * ut), z = r * Math.cos(a);
    return [50 + x, KANT_Y - 1.2 - upp + 4 * ut * Math.cos(a) + 2.2 * Math.sin(a) ** 2 * ut, z];
  });
  return {
    led: "huvud",
    delar: [
      del("huvud", utat(kupol), ROD),
      ritat("huvud", { pos: botten.pos.map(([x, z]) => [x, KANT_Y, z]), tri: [...botten.tri, ...botten.tri.map((t) => [...t].reverse())] }, ROD_MORK),
      del("huvud", utat(skarm), ROD_MORK, { kant: 2.6 }),
      del("huvud", agg([50, -2, 0], [2.4, 1.9, 2.4], 12, 8), GUL, { kant: 1.9 }),
      black("huvud", ror(ring, 0.9, { nu: 6, nv: 32 })), // strecket mellan kullen och skärmen
      // sömmen fram, och öppningen med spännband i nacken
      black("huvud", pa(streck(bana("M50 1 Q53.5 8 52.6 16", 8), 1.9), kulYta, 0.35)),
      ritat("huvud", pa(fyll(bana("M41 21.6 Q41 10 50 10 Q59 10 59 21.6 L50 21.6 L41 21.6", 8), [50, 18], 3), kulYta, 0.35, -1), ROD_MORK),
      black("huvud", pa(streck(bana("M41 21.4 Q41 10 50 10 Q59 10 59 21.4", 8), TUNN), kulYta, 0.55, -1)),
      black("huvud", pa(streck([[40.5, 20], [45, 20.4], [50, 20.5], [55, 20.4], [59.5, 20]], 4.6), kulYta, 0.6, -1)),
      ritat("huvud", pa(streck([[40.8, 20], [45, 20.4], [50, 20.5], [55, 20.4], [59.2, 20]], 2.4), kulYta, 0.85, -1), ROD),
    ],
  };
}
/** hals.nacke = så högt sitter bandet i nacken, hals.axlar = så långt ut det går för att ligga ovanpå armarna. */
export function parlhalsband({ kropp: { profil, djup }, hals }) {
  /** Punkt på kroppen: vinkeln 0 är rakt fram. Bandet hänger djupast där. */
  const vid = (a, luft) => {
    const fram = Math.max(0, Math.cos(a)), y = hals.nacke + (68.4 - hals.nacke) * fram ** 1.8, r = radieVid(profil, y);
    const ut = luft + hals.axlar * Math.exp(-(((Math.abs(a) - 0.85) / 0.4) ** 2));
    return [50 + (r + ut) * Math.sin(a), y, (r * djup + ut) * Math.cos(a)];
  };
  const N = 36, ring = Array.from({ length: N + 1 }, (_, i) => vid((i / N) * 2 * Math.PI, 1.4));
  const parlor = [-1, 1].flatMap((s) => [0.36, 0.64, 0.95, 1.3, 1.7, 2.12, 2.58].map((a) => s * a)).concat(Math.PI);
  return {
    led: "bal",
    delar: [
      del("bal", ror(ring, 0.75, { nu: 6, nv: N }), "#A8BAD1", { kant: 0 }),
      ...parlor.map((a) => del("bal", agg(vid(a, 2.6), [1.7, 1.7, 1.7], 10, 6), "#ffffff", { kant: 1.6 })),
      del("bal", agg(vid(0, 3.6), [3, 3, 2.6], 14, 8), "#7FC7E8", { kant: 2.2 }),
    ],
  };
}

export const KLADER = { keps, parlhalsband };
