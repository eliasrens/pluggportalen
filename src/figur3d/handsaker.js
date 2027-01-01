// ============================================================================
// Figurerna i 3D (#1037): det som handsakerna delar. De är ritade i dagens bild, i figurens mått, och följer leden handH.
//
//   handrecept(bygg, { lut, fram, ut, sover })   receptet. bygg() ritar saken som i bilden, med z = 0 i handens mitt
//   liggvinkel(recept, matt, over)               så mycket saken lutar bakåt i sängen, i radianer. over = så högt över figurens rygg den vilar
//   stang, kors, skiva, kula, penna, flytt, bada formerna
//
// Bilden ligger på samma plats på alla figurer. I 3D följer saken handen i stället, så att den aldrig släpper den.
// ============================================================================

import { LINJE, del, ritat } from "./delar.js";
import { HAND } from "./fasten.js";
import { kudde, kulYta, pa, streck } from "./bildform.js";
import { agg, normaler, ror } from "./nat.js";
import { LIGGARM, SJUNK } from "./rorelser.js";

const G = Math.PI / 180;
/** Där handen håller i saken: mitt för rutan och på handens höjd i bilden. */
export const GREPP = [81, 77];

/**
 * lut = grader som saken lutar framåt runt handen. Framifrån syns det inte, men det som är högt går fritt från öronen.
 * fram = så långt framför handens mitt den ligger, för det som är för tjockt att hålla i. Mindre på en smal hand. ut = så mycket längre ut än i bilden, också mindre på en smal hand.
 * sover = "upp": den pekar rakt upp i sängen, som en ballong. Annars ligger den ner.
 */
export const handrecept = (bygg, { lut = 14, fram = 0, ut = 0, sover } = {}) => ({
  plats: "hand", sover,
  delar({ hand: { H: [hx, hy, hz], r } }) {
    const c = Math.cos(lut * G), s = Math.sin(lut * G), framme = fram && fram - HAND.r + r;
    return bygg().map((d) => ({ ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map(([x, y0, z]) => {
      const y = y0 - GREPP[1];
      return [hx + x - GREPP[0] + (ut * r) / HAND.r, hy + y * c + z * s, hz + framme + z * c - y * s];
    }) } }));
  },
});

/** Saken ligger så lågt den kan utan att gå ner i madrassen, med handen kvar runt den. */
export function liggvinkel({ sover, delar }, matt, over = 0) {
  if (sover === "upp") return -80 * G;
  const { hand: { H: [hx, hy, hz] }, leder: { armH: { vid: [ax, ay, az] } }, rygg, vila } = matt;
  const arm = Math.hypot(hx - ax, hy - ay) * Math.cos(Math.min(vila.bar, LIGGARM) * G);
  const hojd = rygg.djup + LINJE - SJUNK - rygg.sjunk + az + 0.1 * arm + hz - over; // handens höjd över madrassen eller täcket, med armen lite framåt (sova i rorelser.js)
  const p = delar(matt).flatMap((d) => { const n = normaler(d.nat); return d.nat.pos.map(([, y, z], i) => [hy - y - n[i][1] * d.kant, z - hz + n[i][2] * d.kant]); }).filter(([upp]) => upp > 4);
  for (let v = 60; v > -80; v -= 2) {
    const c = Math.cos(v * G), s = Math.sin(v * G);
    if (p.every(([upp, z]) => z * c - upp * s > -hojd - 0.5)) return v * G;
  }
  return -80 * G;
}

export const flytt = (nat, dx, dy = 0, dz = 0) => ({ tri: nat.tri, pos: nat.pos.map(([x, y, z]) => [x + dx, y + dy, z + dz]) });
/** Samma märke på framsidan och baksidan, som i dagens bild bakifrån. f(sida) = lista av delar. */
export const bada = (f) => [1, -1].flatMap(f);

/** Ett skal runt formen i en annan färg än bläck, vänt inåt som den vanliga konturen. */
export const konturfarg = (led, nat, tjock, farg) => {
  const n = normaler(nat);
  return ritat(led, { pos: nat.pos.map((p, i) => p.map((v, k) => v + n[i][k] * tjock)), tri: nat.tri.map(([a, b, c]) => [c, b, a]) }, farg, { glod: 1 });
};
/** En rak eller böjd pinne genom punkterna [[x, y] …]. kontur = [tjocklek, färg] när bilden har en egen färg runt om. */
export function stang(p, r, farg, { kontur, kant = 0, nu = 8, nv = 8, ...val } = {}) {
  const nat = ror(p.map(([x, y, z = 0]) => [x, y, z]), r, { nu, nv });
  return [del("handH", nat, farg, { kant, ...val }), ...(kontur ? [konturfarg("handH", nat, ...kontur)] : [])];
}
/** Ett litet svävande glitter: streck i kors, lika från alla håll. z = så långt framför saken det svävar. Det tredje strecket
 * är en aning snett, för ror() klarar inte en linje rakt framåt. */
export const kors = (x, y, r, bredd, farg, z = 0) =>
  [[[x, y - r, z], [x, y + r, z]], [[x - r, y, z], [x + r, y, z]], [[x - 0.1, y, z - r], [x + 0.1, y, z + r]]].map((p) => ritat("handH", ror(p, bredd / 2, { nu: 6, nv: 3 }), farg, { glod: 0.9 }));

/** En platt sak ur bildens path. kant = bildens streck, i figurens mått. Svarar med delen och ytan, fram och bak är lika. */
export function skiva(d, mitt, tjock, farg, kant, val = {}) {
  const nat = kudde(d, mitt, { fram: tjock, inn: kant / 2, varv: 3, ...val });
  return { del: del("handH", nat, farg, { kant }), yta: nat.yta };
}
/** En kula ur en <circle>. kant = bildens streck. */
export const kula = ([x, y, z = 0], r, farg, kant, val = {}) => {
  const c = [x, y, z], halv = (val.platt ?? [1, 1, 1]).map((v) => (r - kant / 2) * v);
  return { del: del("handH", agg(c, halv, val.nu ?? 16, val.nv ?? 10), farg, { kant }), yta: kulYta(c, halv) };
};
/** Ett streck målat på en yta. */
export const penna = (p, bredd, yta, farg, sida = 1, val = {}) => ritat("handH", pa(streck(p, bredd), yta, 0.35, sida), farg, { glod: 0.5, ...val });
