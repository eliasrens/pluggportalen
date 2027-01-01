// ============================================================================
// Rummet i 3D (#1014): sammansatta former till vardagsrummet, sovrummet och dekoren. Ren data,
// byggd av delarna i delar.js. Alla ger en lista med delar, utom `skiva` och `ror` som ger en.
//
//   ror(a, b, radie, farg)            rör från punkt a till b. radie = tal eller [vid b, vid a]
//   bojtRor(punkter, radie, farg)     rör genom flera punkter
//   remsa(punkter, tjock, djup, farg) band genom punkter [x, y], `djup` brett längs z
//   skiva(radie, tjock, farg, pos)    rund platta med framsidan mot +z
//   stjarna(radie, farg, pos, val)    femuddig stjärna mot +z. val: tjock, kant, glod, ligger (platt, sedd uppifrån),
//                                     fri (syns bakifrån också: konturen är en tunnare platta mitt i)
//   medKant(del, kant, bak)           en platt del på en annan, med jämn kontur runt om. bak = så långt bakom framsidan
//   lutad(v, ut)                      `vrid` för en del som är vänd åt v runt lodlinjen och lutar `ut` radianer åt det hållet
//   plus(storlek, farg, pos)          litet kors som lyser
// ============================================================================

import { INK, cyl, lada } from "./delar.js";

// Konturen gör en del lika mycket större åt alla håll. I en skarv hade den synts som en ring tvärs över röret. Därför är
// biten nästan platt och uttänjd med `skala`: då växer konturen runt om men inte på längden.
const UTDRAG = 1000;
const mitt = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const langd = (a, b) => Math.hypot(...a.map((v, i) => b[i] - v));
const par = (punkter) => punkter.slice(1).map((p, i) => [punkter[i], p]);

/** `andar: true` ger kontur också runt ändarna, för ett rör som inte sitter ihop med något. */
export function ror(a, b, radie, farg, { andar = false, ...val } = {}) {
  const l = langd(a, b), [dx, dy, dz] = a.map((v, i) => (b[i] - v) / l), [r1, r2] = [radie].flat(), ut = andar ? 1 : UTDRAG;
  return cyl([r1, r2 ?? r1, l / ut], farg, mitt(a, b), { sidor: 10, vrid: [Math.atan2(dz, dy), 0, -Math.asin(dx)], skala: [1, ut, 1], ...val });
}

/** I varje krök går bitarna lite in i varandra, så att det inte blir någon glipa i konturen på utsidan. */
export const bojtRor = (punkter, radie, farg, val = {}) => par(punkter).map(([a, b], i) => {
  const rikt = a.map((v, k) => (b[k] - v) / langd(a, b)), ut = (radie + (val.kant ?? 0.028)) * 0.3;
  const flytta = (p, s) => p.map((v, k) => v + rikt[k] * s);
  return ror(i ? flytta(a, -ut) : a, i < punkter.length - 2 ? flytta(b, ut) : b, radie, farg, val);
});

/** Bitarna är så långa att det inte blir någon glipa på utsidan av en krök. */
export function remsa(punkter, tjock, djup, farg, { z = 0, ...val } = {}) {
  const bitar = par(punkter).map(([a, b]) => ({ a, b, v: Math.atan2(b[1] - a[1], b[0] - a[0]) }));
  const krok = Math.max(0, ...par(bitar).map(([a, b]) => Math.abs(b.v - a.v)));
  return bitar.map(({ a, b, v }) => lada([(langd(a, b) + tjock * Math.tan(krok / 2)) / UTDRAG, tjock, djup], farg, [...mitt(a, b), z],
    { runda: 0, vrid: [0, 0, v], skala: [UTDRAG, 1, 1], ...val }));
}

export const skiva = (radie, tjock, farg, pos, val = {}) => cyl([radie, radie, tjock], farg, pos, { vrid: [Math.PI / 2, 0, 0], ...val });

/** Fem romber som möts i mitten. Dalarna ligger på 0,44 av radien, som i bilderna i shoppen. */
const uddar = (r, tjock, farg, pos, { ligger, ...val }) => Array.from({ length: 5 }, (_, i) => {
  const v = Math.PI / 2 + (i * 2 * Math.PI) / 5, ut = 0.356 * r;
  const [x, y, z] = pos, dx = Math.cos(v) * ut, dy = Math.sin(v) * ut;
  return cyl([1, 1, tjock], farg, ligger ? [x + dx, y, z - dy] : [x + dx, y + dy, z],
    { sidor: 4, vrid: [ligger ? 0 : Math.PI / 2, v + Math.PI / 2, 0], skala: [0.259 * r, 1, 0.644 * r], kant: 0, ...val });
});

/** Konturen är en större mörk stjärna bakom. Annars hade varje udde fått sin egen kontur. */
export function stjarna(r, farg, [x, y, z], { tjock = 0.03, kant = 0.02, fri = false, ...val } = {}) {
  const bak = kant ? uddar(r + kant / 0.373, fri ? tjock / 2 : tjock, INK, [x, y, fri ? z : z - Math.min(tjock, kant) / 2], {}) : [];
  return [...bak, ...uddar(r, tjock, farg, [x, y, z], val)];
}

/**
 * Den vanliga konturen hamnar till största delen inne i ytan under, och syns då bara på ena sidan. Här är den i stället en
 * egen, lite större mörk platta. `bak` ska vara mindre än det som delen sticker ut, annars göms plattan i ytan.
 */
export function medKant(del, kant = 0.012, bak = 0.004) {
  const { form, matt: [b, h, d], pos: [x, y, z], skala = [1, 1, 1], sidor } = del, ligger = form === "cyl" && !del.vrid;
  const mer = (kant * (sidor === 3 ? 2 : 1)) / b; // en trekants sidor ligger halva radien från mitten
  const storre = form === "lada" ? { matt: [b + 2 * kant, h + 2 * kant, d] } : { skala: [skala[0] + mer, skala[1], skala[2] + mer] };
  return [{ ...del, ...storre, farg: INK, glod: false, kant: 0, pos: ligger ? [x, y - bak, z] : [x, y, z - bak] }, { ...del, kant: 0 }];
}

/** Först lutningen framåt, sedan varvet runt. Delarnas `vrid` tar axlarna i en annan ordning. */
export function lutad(v, ut) {
  const [s, c, su, cu] = [Math.sin(v), Math.cos(v), Math.sin(ut), Math.cos(ut)];
  return [Math.atan2(su, c * cu), Math.asin(s * cu), Math.atan2(-s * su, c)];
}

export const plus = (storlek, farg, pos) => [[storlek, storlek / 4, 0.01], [storlek / 4, storlek, 0.01]]
  .map((matt) => lada(matt, farg, pos, { runda: 0, kant: 0, glod: true }));
