// ============================================================================
// Havshoppet (#968): var blocken ligger och var kameran står. Ren räkning, ingen DOM
// och ingen three; testas i Node (test/hopp-vy.test.js).
//
//   blockPlats(i, antal, smal) → {x, z}  blockets plats, figuren står i (0, 0)
//   valjVy({ bredd, hojd, topp, antal }) → { smal, avstand, malZ, topp }
//     Minsta avståndet där alla block (med gung och glid) och figuren syns under
//     frågan. bredd/hojd = spelytan i px, topp = px som frågan täcker upptill.
//   projicera(vy, { bredd, hojd }, p, kam?) → {x, y, skala, djup}  px på spelytan. djup = enheter från kameran
//   radformer(yta, flest, lika) → [smal]  formerna raderna kan få så länge ytan är lika bred
//   korridor(yta, flest, former) → { halv, nara, bort, steg, sidhopp, … }  där blocken kan vara, från figuren
//   blockRuta(vy, yta, plats, kam?) → {x, y, w, h}  blockets ruta i px, för svarsknappen.
//     Rutorna täcker aldrig varandra.
//   plattorRyms(vy, yta, plattor, biom) → bool  får svarens plattor plats på blocken,
//     var blocken än är i sin rörelse? plattor = { bredder: [px], hojd: px }
//
// SMAL SKÄRM: en rad med fyra block blir för små på en mobil. Då ligger de i sicksack,
// två nära och två längre bort, om höjden räcker. Ordningen från vänster är densamma, så 1–4 och
// vänster/höger fungerar likadant.
// ============================================================================

import { BLOCK_AVSTAND, BLOCK_BREDD, GLID, GUNG } from "./hopp-rorelse.js";

export const BLOCK_DJUP = 1.6;
export const BLOCK_TOPP = 0.1; // blockets ovansida, där figurens fötter är (figur.js)
export const BLOCK_BOTTEN = -0.32; // vattenytan
export const RAD_AVSTAND = 4.6; // figuren → raden
export const LYFT = 0.1; // det markerade blocket höjs
export const KOMMER_FRAN = 9; // så långt bort börjar blocken när de flyter in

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
const KAMERA_NARA = 5.6; // så nära figuren kommer kameran aldrig på en smal yta, hur hög ytan och frågan än är
const ADRESSFALT = 0.89; // ytans höjd med mobilens adressfält framme, som del av höjden utan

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
  return { x: bredd / 2 + (p.x - kam.x) * skala, y: vy.topp + fri / 2 - (y * COS - z * SIN) * skala, skala, djup };
}

/** Kamerans plats i 3D för samma vy. */
export const kameraPlats = (vy, kam) => ({ x: kam.x, y: vy.avstand * SIN, z: kam.z + vy.malZ + vy.avstand * COS });

const horn = ({ x, y = 0, z }, glid = 0) =>
  [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [BLOCK_BOTTEN, BLOCK_TOPP].map((h) => (
    { x: x + a * (BLOCK_BREDD / 2 + glid), y: h + y, z: z + (b * BLOCK_DJUP) / 2 }))));

function ram(vy, yta, punkter, kam) {
  let v = Infinity, h = -Infinity, o = Infinity, n = -Infinity;
  for (const q of punkter) {
    const { x, y } = projicera(vy, yta, q, kam);
    if (x < v) v = x;
    if (x > h) h = x;
    if (y < o) o = y;
    if (y > n) n = y;
  }
  return { v, h, o, n };
}

/** Allt av blocket på skärmen, med hörnen som sticker ut i perspektivet. */
export const blockRam = (vy, yta, plats, kam) => ram(vy, yta, horn(plats), kam);

export function blockRuta(vy, yta, plats, kam) {
  const { o, n } = blockRam(vy, yta, plats, kam);
  const { x, skala } = projicera(vy, yta, { x: plats.x, y: plats.y ?? 0, z: plats.z }, kam);
  return { x: x - (skala * BLOCK_BREDD) / 2, y: o, w: skala * BLOCK_BREDD, h: n - o };
}

/** Bredden på det minsta blocket i px (det som ligger längst bort). */
export const minstaBlock = (vy, yta, antal) =>
  Math.min(...Array.from({ length: antal }, (_, i) => blockRuta(vy, yta, blockPlats(i, antal, vy.smal)).w));

const PLATT_LUFT = 10; // px mellan två plattor i bredd: markeringens ring är 8
const PLATT_LUFT_HOJD = 1;
const BOKSTAV = { bredd: 46, hojd: 40 }; // plattan med A, B, C eller D i minsta storleken

/** Plattan ligger mitt på blockets ruta och kan vara bredare än blocket. */
export function plattorRyms(vy, yta, { bredder, hojd }, biom = 0) {
  const p = bredder.map((w, i) => {
    const r = blockRuta(vy, yta, blockPlats(i, bredder.length, vy.smal));
    const skala = r.w / BLOCK_BREDD;
    return { x: r.x + r.w / 2, y: r.y + r.h / 2, w, dx: GLID[Math.min(biom, GLID.length - 1)] * skala, dy: GUNG * skala * COS, lyft: LYFT * skala * COS };
  });
  return p.every((a, i) => (
    a.x - a.w / 2 - a.dx >= PLATT_LUFT && a.x + a.w / 2 + a.dx <= yta.bredd - PLATT_LUFT
    && p.slice(0, i).every((b) => (
      Math.abs(a.x - b.x) - a.dx - b.dx >= (a.w + b.w) / 2 + PLATT_LUFT
      || Math.abs(a.y - b.y) - a.dy - b.dy - Math.max(a.lyft, b.lyft) >= hojd + PLATT_LUFT_HOJD))));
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
  for (let i = 0; i < 18; i++) {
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

let senast = { nyckel: "", vy: null }; // spelet och kameran frågar om samma yta

export function valjVy({ bredd, hojd, topp = 0, antal = 4 }) {
  const nyckel = [bredd, hojd, topp, antal].join();
  if (senast.nyckel !== nyckel) senast = { nyckel, vy: raknaVy({ bredd, hojd }, topp, antal) };
  return senast.vy;
}

const trang = (yta) => yta.bredd < SMAL_YTA;

function raknaVy(yta, topp, antal) {
  const rad = passa(yta, topp, antal, false);
  if (antal < 3 || !trang(yta)) return rad;
  const smal = passa(yta, topp, antal, true);
  // Under en lång fråga ligger de två raderna så tätt att svaren skulle täcka varandra.
  const ryms = plattorRyms(smal, yta, { bredder: Array(antal).fill(BOKSTAV.bredd), hojd: BOKSTAV.hojd }, GLID.length - 1);
  return ryms && minstaBlock(smal, yta, antal) > minstaBlock(rad, yta, antal) ? smal : rad;
}

/**
 * Formerna raderna kan få på den här ytan: false = en rad, true = sicksack. På en mobil byter de form när frågan blir
 * lång eller adressfältet kommer fram. lika = alla frågor är lika höga och har lika många svar.
 */
export function radformer(yta, flest, lika) {
  if (!trang(yta) || flest < 3) return [false];
  if (!lika) return [false, true];
  return [...new Set([ADRESSFALT, 1, 1 / ADRESSFALT].map((del) => valjVy({ ...yta, hojd: yta.hojd * del, antal: flest }).smal))];
}

/**
 * Vattnet som blocken behöver på den här ytan, vare sig nästa fråga har två, tre eller fyra svar (men aldrig fler än flest), räknat från figuren:
 * halv = ut åt sidorna med glidet, nara … bort = från den närmaste raden till där blocken dyker upp, steg = längsta hoppet framåt,
 * sidhopp = så långt i sidled ett hopp brukar gå, kamera = kamerans minsta avstånd (null = räkna med det den har nu).
 */
export function korridor(yta, flest, former) {
  const rader = [2, 3, 4].filter((antal) => antal <= flest)
    .flatMap((antal) => former.map((smal) => Array.from({ length: antal }, (_, i) => blockPlats(i, antal, smal))));
  const platser = rader.flat();
  const steg = Math.max(...platser.map((p) => -p.z));
  return {
    halv: Math.max(...platser.map((p) => p.x)) + BLOCK_BREDD / 2 + MAX_GLID,
    nara: Math.min(...platser.map((p) => -p.z)), bort: steg + BLOCK_DJUP / 2 + KOMMER_FRAN, steg,
    former, trang: trang(yta), kamera: trang(yta) ? KAMERA_NARA : null,
    sidhopp: Math.max(...rader.map((rad) => Math.sqrt(rad.reduce((sum, p) => sum + p.x ** 2, 0) / rad.length))),
  };
}
