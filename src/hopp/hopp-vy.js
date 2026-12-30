// ============================================================================
// Havshoppet (#968): var blocken ligger och var kameran står. Ren räkning, ingen DOM
// och ingen three; testas i Node (test/hopp-vy.test.js).
//
//   blockPlats(i, antal, smal) → {x, z}  blockets plats, figuren står i (0, 0)
//   valjVy({ bredd, hojd, topp, antal }) → { smal, avstand, malZ, topp }
//     Minsta avståndet där alla block (med gung och glid) och figuren syns under
//     frågan. bredd/hojd = spelytan i px, topp = px som frågan täcker upptill.
//   projicera(vy, { bredd, hojd }, p, kam?) → {x, y, skala}  px på spelytan
//   blockRuta(vy, yta, plats, kam?) → {x, y, w, h}  blockets ruta i px, för svarsknappen.
//     Rutorna täcker aldrig varandra.
//
// SMAL SKÄRM: en rad med fyra block blir för små på en mobil. Då ligger de i sicksack,
// två nära och två längre bort. Ordningen från vänster är densamma, så 1–4 och
// vänster/höger fungerar likadant.
// ============================================================================

import { BLOCK_AVSTAND, BLOCK_BREDD, GLID, GUNG } from "./hopp-rorelse.js";

export const BLOCK_DJUP = 1.6;
export const BLOCK_TOPP = 0.1; // blockets ovansida, där figurens fötter är (figur.js)
export const BLOCK_BOTTEN = -0.32; // vattenytan
export const RAD_AVSTAND = 4.6; // figuren → raden
export const LYFT = 0.1; // det markerade blocket höjs

const SMAL_BREDD = 1.55; // mitt till mitt i sicksack
const SMAL_NARA = 4.4;
const SMAL_BORTA = 7.8;
const SMAL_YTA = 560; // px

export const LUTNING = (30 * Math.PI) / 180; // kameran ser snett nedåt
export const SYNFALT = 46; // grader, lodrätt
const SIN = Math.sin(LUTNING), COS = Math.cos(LUTNING);
const TAN = Math.tan((SYNFALT * Math.PI) / 360);
const KANT = 12; // px luft runt om
const MAX_GLID = Math.max(...GLID);

export function blockPlats(i, antal, smal) {
  const x = i - (antal - 1) / 2;
  if (!smal || antal < 3) return { x: x * BLOCK_AVSTAND, z: -RAD_AVSTAND };
  return { x: x * SMAL_BREDD, z: i % 2 ? -SMAL_BORTA : -SMAL_NARA };
}

/** Kameran står i mal + avstand snett bakåt uppåt, mal = (kam.x, 0, kam.z + malZ). */
export function projicera(vy, { bredd, hojd }, p, kam = { x: 0, z: 0 }) {
  const y = p.y - vy.avstand * SIN;
  const z = p.z - kam.z - vy.malZ - vy.avstand * COS;
  const djup = -y * SIN - z * COS;
  const fri = hojd - vy.topp;
  const skala = fri / 2 / TAN / djup; // px per enhet där punkten är
  return { x: bredd / 2 + (p.x - kam.x) * skala, y: vy.topp + fri / 2 - (y * COS - z * SIN) * skala, skala };
}

/** Kamerans plats i 3D för samma vy. */
export const kameraPlats = (vy, kam) => ({ x: kam.x, y: vy.avstand * SIN, z: kam.z + vy.malZ + vy.avstand * COS });

const horn = ({ x, y = 0, z }, glid = 0) =>
  [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [BLOCK_BOTTEN, BLOCK_TOPP].map((h) => (
    { x: x + a * (BLOCK_BREDD / 2 + glid), y: h + y, z: z + (b * BLOCK_DJUP) / 2 }))));

function ram(vy, yta, punkter, kam) {
  const p = punkter.map((q) => projicera(vy, yta, q, kam));
  const xs = p.map((q) => q.x), ys = p.map((q) => q.y);
  return { v: Math.min(...xs), h: Math.max(...xs), o: Math.min(...ys), n: Math.max(...ys) };
}

/** Allt av blocket på skärmen, med hörnen som sticker ut i perspektivet. */
export const blockRam = (vy, yta, plats, kam) => ram(vy, yta, horn(plats), kam);

export function blockRuta(vy, yta, plats, kam) {
  const { o, n } = blockRam(vy, yta, plats, kam);
  const { x, skala } = projicera(vy, yta, { x: plats.x, y: plats.y ?? 0, z: plats.z }, kam);
  return { x: x - (skala * BLOCK_BREDD) / 2, y: o, w: skala * BLOCK_BREDD, h: n - o };
}

/** Allt som måste synas när eleven väljer: blocken som högst och längst ut, och figuren. */
function maste(antal, smal) {
  const block = Array.from({ length: antal }, (_, i) => blockPlats(i, antal, smal))
    .flatMap((p) => [-GUNG, GUNG + LYFT].flatMap((y) => horn({ ...p, y }, MAX_GLID)));
  const figur = [-0.8, 0.8].flatMap((x) => [{ x, y: 1.8, z: 0 }, { x, y: 0, z: 0.9 }]);
  return [...block, ...figur];
}

const HUVUD = { x: 0, y: 1.7, z: 0 };

function halvera(lag, hog, forLiten) {
  for (let i = 0; i < 30; i++) {
    const m = (lag + hog) / 2;
    if (forLiten(m)) lag = m;
    else hog = m;
  }
  return hog;
}

function passa(yta, topp, antal, smal) {
  const punkter = maste(antal, smal);
  const framkant = { x: 0, y: BLOCK_TOPP + GUNG, z: Math.max(...Array.from({ length: antal }, (_, i) => blockPlats(i, antal, smal).z)) + BLOCK_DJUP / 2 };
  const mitt = topp + (yta.hojd - topp) / 2;
  const vid = (avstand) => {
    // Större malZ = kameran längre bak = innehållet högre upp i bild. Lägg det mitt i ytan.
    const malZ = halvera(-15, 10, (z) => {
      const r = ram({ avstand, malZ: z, topp }, yta, punkter);
      return (r.o + r.n) / 2 > mitt;
    });
    return { smal, avstand, malZ, topp };
  };
  const avstand = halvera(5, 120, (a) => {
    const vy = vid(a);
    const r = ram(vy, yta, punkter);
    // För nära skymmer figurens huvud svaren i mitten.
    if (projicera(vy, yta, HUVUD).y < projicera(vy, yta, framkant).y) return true;
    return r.v < KANT || r.h > yta.bredd - KANT || r.o < topp + KANT || r.n > yta.hojd - KANT;
  });
  return vid(avstand);
}

export function valjVy({ bredd, hojd, topp = 0, antal = 4 }) {
  const yta = { bredd, hojd };
  const rad = passa(yta, topp, antal, false);
  if (antal < 3 || bredd >= SMAL_YTA) return rad;
  const smal = passa(yta, topp, antal, true);
  const vidd = (vy) => blockRuta(vy, yta, blockPlats(0, antal, vy.smal)).w;
  return vidd(smal) > vidd(rad) ? smal : rad;
}
