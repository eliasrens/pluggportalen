// ============================================================================
// Figurerna i 3D (#1032): figurens mått, `matt`. Kläderna läser bara det här, så att samma plagg passar alla kroppar.
// Allt är i bildens mått (nat.js): x åt höger, y nedåt, z framåt. Mitten är x = 50.
//
//   vila     { armV, armH }        armarnas vinkel i dagens bild, grader ut från kroppen. Och det som skiljer i rörelserna:
//            ga = när figuren går, mer för den som har ull, skal eller taggar som armen ska svänga förbi
//            sving = hur långt fram och bak armen svänger, 1 = som de andra. upp = när figuren vinkar, mindre för den
//            som har ett brett huvud. lut = så mycket framåt, i radianer. sova = i sängen, sitt = när den sitter
//            bar = höger arm när den bär något: så långt ut att saken går fri från kroppen, också på en vinge
//   leder    alla leder            { i, vid } ur LEDER, med receptets egna ändringar
//   kropp    { profil, djup, yta(x, y), runt(a, y) }     bålen. yta = z framtill. runt = [x från mitten, z] på höjden y åt
//            hållet a (0 = rakt fram), till det som går runt kroppen också när den inte är rund: skal, låda
//   huvud    { mitt, r, topp, bredd(y), djup(y), yta(x, y) }   utan öron och nos. topp = hjässans y, halva bredden och djupet
//   ansikte  { yta(x, y), ogon: { y, dx, r }, mun: { y }, brattet, bandslut }     yta = z längst fram, med nos eller näbb
//            brattet = { over, under, bredd, djup } kanten på figurens egen luva, eller null. Glas och masker ligger utanpå den
//            bandslut = graderna från rakt fram där ett band runt huvudet går in under manen eller taggarna, eller null
//   hatt     { kant, bredd, djup, lut, platt }  hattens nederkant (y) och dess halva bredd och djup där. lut = grader bakåt,
//            platt = huvudet är platt ovanpå
//            luva = så mycket högre de smala hattarna står på den som har en egen luva
//   sticker  [{ namn, fot, spets, r }]   det som sticker upp genom hatten: öron, horn, antenn
//   hals     { nacke, fram, axel, lyft, skagg, haka, utanpa, mellan }      bandets höjd (y) bak och fram. Bandet ligger nära kroppen, innanför armarna.
//            axel = [från, till] grader från rakt fram där armen sitter, null när en lyft arm går fri från hela bandet
//            lyft = så mycket högre de tjocka plaggen sitter vid sidorna (se halsar.js), skagg = skäggets yta(x, y)
//            haka = yta(x, y) för annat som sticker fram vid hakan. Tomteskägget ligger utanpå båda
//            utanpa och mellan = { runt(a, y), lyft } vägen förbi axelplattor, för breda och smala plagg (krage i halsar.js)
//   hand     { V, H, r }            händernas mitt [x, y, z]. H är till höger i bilden, där saker bärs (led handH)
//   rygg     { yta(x, y), djup, sjunk, vingar }   yta = z baktill (negativt),
//            djup = hur långt bak ryggen når, sjunk = så mycket djupare än andra den trycks ner i madrassen (skal, taggar),
//            vingar = { x, y, z } mitten av figurens egen högra vinge, eller null
//   svans    { fast, r } eller null       där svansen lämnar ryggen: en mantel måste ge plats
//   fot      { x, y, z, r, kant, horn }   mitt, radier och konturens tjocklek. x = avståndet från mitten, horn = de runda
//            hörnens radie när foten är en låda, annars null
//   golv     y under fötterna, med konturen.   buk = y under magen, med konturen: där figuren sitter
// ============================================================================

import { LEDER, LINJE, OGON } from "./delar.js";
import { kroppYta, kulYta } from "./bildform.js";
import { radieVid } from "./nat.js";

/** Hatten som alla hattar är ritade för. passaHatt flyttar den till figurens huvud. */
export const HATT = { kant: 21, bredd: 18.3, djup: 18.3, lut: 0 };
const FOT = { x: 10, y: 109, z: 3, r: [6.5, 3.7, 9], kant: LINJE, horn: null };
export const HAND = { V: LEDER.handV.vid, H: LEDER.handH.vid, r: 4.4 };

const rund = (v) => Math.sqrt(Math.max(0, 1 - v * v));

/** Ett runt huvud. */
export const kulHuvud = (mitt, r) => ({
  mitt, r, topp: mitt[1] - r[1],
  bredd: (y) => r[0] * rund((y - mitt[1]) / r[1]),
  djup: (y) => r[2] * rund((y - mitt[1]) / r[1]),
  yta: kulYta(mitt, r),
});

/** Huvudet när det är övre delen av en svarvad kropp, ner till höjden `till`. */
export function aggHuvud(profil, djup, till) {
  const topp = profil[0][1], y = (topp + till) / 2, r = radieVid(profil, y);
  return {
    mitt: [50, y, 0], r: [r, (till - topp) / 2, r * djup], topp,
    bredd: (v) => radieVid(profil, v),
    djup: (v) => radieVid(profil, v) * djup,
    yta: kroppYta(profil, djup),
  };
}

/** Vinkeln där höger hand är så långt utanför kroppen att det den bär går fritt. Bara vingar och breda robotar behöver lyfta armen för det. */
function barvinkel([x, y], [ax, ay], armH, sidan) {
  const ut = 50 + sidan + LINJE / 2 + 10;
  if (x > ut) return armH;
  const langd = Math.hypot(x - ax, y - ay), grader = (v) => (v * 180) / Math.PI;
  return armH + grader(Math.asin(Math.min(0.9, (ut - ax) / langd))) - grader(Math.atan2(x - ax, y - ay));
}

/** Fyller i det som är lika för de flesta figurer. Receptet anger bara det som skiljer. */
export function skapaMatt({ kropp, huvud, ansikte = huvud.yta, vila, leder = {}, ogon = OGON, mun = 46, brattet = null, bandslut = null, hals = {}, svans = null, sticker = [], hatt, hand, fot, rygg, golv, buk }) {
  const fotter = { ...FOT, ...fot }, hander = { ...HAND, ...hand }, bal = kropp.yta ?? kroppYta(kropp.profil, kropp.djup);
  const under = golv ?? fotter.y + fotter.r[1] + fotter.kant;
  const egna = { rot: { vid: [50, under, 0] }, handV: { vid: hander.V }, handH: { vid: hander.H }, ogon: { vid: [50, ogon.y, 12] }, blund: { vid: [50, ogon.y + 1, 12] }, ...leder };
  const djup = Math.max(...kropp.profil.map(([r]) => r)) * kropp.djup;
  const runt = kropp.runt ?? ((a, y) => { const r = radieVid(kropp.profil, y); return [r * Math.sin(a), r * kropp.djup * Math.cos(a)]; });
  return {
    vila: { ga: Math.min(25, vila.armV, vila.armH), sving: 1, upp: 138, lut: 0.25, sova: 22, sitt: 24, bar: barvinkel(hander.H, egna.armH?.vid ?? LEDER.armH.vid, vila.armH, runt(Math.PI / 2, hander.H[1])[0]), ...vila }, sticker, svans, huvud,
    leder: Object.fromEntries(Object.entries(LEDER).map(([namn, led]) => [namn, { ...led, ...egna[namn] }])),
    kropp: { ...kropp, runt, yta: bal },
    ansikte: { yta: ansikte, ogon, mun: { y: mun }, brattet, bandslut },
    hatt: { ...HATT, ...hatt },
    hals: { nacke: 61, fram: 68.4, axel: [62, 114], ...hals },
    hand: hander,
    rygg: { yta: (x, y) => -bal(x, y), djup, sjunk: 0, vingar: null, ...rygg },
    fot: fotter,
    golv: under,
    buk: buk ?? kropp.profil.at(-1)[1] + LINJE,
  };
}

/**
 * Flyttar en hatt som är ritad för HATT till figurens huvud. Konturen är lika tjock på alla. vila = höjden där hatten möter
 * hjässan på ett runt huvud: på ett platt huvud ska den punkten ner till kanten, annars svävar hatten.
 */
export function passaHatt(delar, { kant, bredd, djup, lut, platt }, vila = HATT.kant) {
  const b = bredd / HATT.bredd, d = djup / HATT.djup, h = (b + d) / 2;
  if (b === 1 && d === 1 && kant === HATT.kant && !lut) return delar;
  const c = Math.cos((lut * Math.PI) / 180), s = Math.sin((lut * Math.PI) / 180);
  const flytta = ([x, y0, z0]) => { const y = (y0 - (platt ? vila : HATT.kant)) * h, z = z0 * d; return [50 + (x - 50) * b, kant + y * c - z * s, z * c + y * s]; };
  return delar.map((del) => ({ ...del, nat: { tri: del.nat.tri, pos: del.nat.pos.map(flytta) } }));
}
