// ============================================================================
// Pluggporten – köksmöblernas konst (#923, epic Köket)
// ----------------------------------------------------------------------------
// Samma serie som art-furniture.js: kontur #3B3350 (LINE/THIN), tvåtonade ytor
// (mintgröna skåp med ljusare luckor, trä-bänkskiva, vitt/krom på vitvarorna),
// små högdagrar och mjuk kontaktskugga under varje golvsak. Samma schema:
// id → { viewBox, w (rem), art }. Id:na och katalogen: kok-katalog.js.
//
// BÄNKRADEN: alla golvmoduler (bänk, hörnbänk, diskbänk, spis, diskmaskin) är
// 76 höga med golvet på y 70 och bänkskivan y 18–26 ända ut i kanterna; skalan
// är 0,06 rem per enhet (60 breda = 3,6 rem). Ställda kant i kant (rummet
// snäpper ihop dem, rad i katalogen) blir skivan en obruten linje. De höga
// skåpen (ugnsskåp, kyl och frys) har kylskåpets höjd 112 med golvet på y 106.
// Väggsakerna (vagg) har ingen skugga.
//
// Laddas LAZY (#271) via art-furniture-vyer-kok.js (registreraKok) från
// loadCollectionArt() i art-items.js – modulen får aldrig importeras statiskt
// från bootgrafen. Rummet, butiken och kamratbesöket väntar redan på konsten.
// ============================================================================

import { LINE, THIN, limb, shadow, stjarna } from "./art-style.js";
import {
  WOOD, WOOD_DARK, WOOD_LIGHT, PORSLIN, PORSLIN_SKUGGA, KROM, KROM_MORK, VATTEN, VATTEN_LJUS, HOGDAGER, droppe,
} from "./art-furniture-badrum.js";

// Färger och delar delas med sidovyerna (art-furniture-vyer-kok.js).
export const STOMME = "#9ED9C0"; // skåpstommen (mint)
export const STOMME_MORK = "#7FC4A8"; // sidogavlar och baksidor
export const LUCKA = "#C9F0DC"; // luckor och lådfronter (ljusmint)
export const SOCKEL = "#5E9C86";
export const GLOD = "#F49E4C";
export const MORKT = "#46557A";

/** Bänkskivan ända ut i kanterna (x0 … x0+w) med högdager. */
export const skiva = (x0, w, y = 18) =>
  `<rect x="${x0 + 1.5}" y="${y}" width="${w - 3}" height="8" rx="2.5" fill="${WOOD}" ${LINE}/>` +
  `<path d="M${x0 + 6} ${y + 3} H${x0 + w * 0.45}" stroke="${WOOD_LIGHT}" stroke-width="2.4" stroke-linecap="round"/>`;

/** Golvmodulens stomme: skugga, indragen sockel, skåp (färg) och bänkskiva. */
export const stomme = (w, fill = STOMME, { medSkiva = true } = {}) =>
  shadow(w / 2, 70, w / 2 - 4) +
  `<rect x="5" y="62" width="${w - 10}" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
  `<rect x="3" y="24" width="${w - 6}" height="41" rx="3" fill="${fill}" ${LINE}/>` +
  (medSkiva ? skiva(0, w) : "");

/** En lucka med lodrätt handtag (hx = handtagets x). */
export const lucka = (x, y, w, h, hx) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${LUCKA}" ${THIN}/>` +
  `<rect x="${hx - 1.5}" y="${y + 3}" width="3" height="9" rx="1.5" fill="${KROM_MORK}" ${THIN}/>` +
  `<path d="M${x + 3.5} ${y + h - 4} V${y + h - 9}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`;

/** En lådfront med vågrätt handtag i mitten. */
export const lada = (x, y, w, h) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.2" fill="${LUCKA}" ${THIN}/>` +
  `<rect x="${x + w / 2 - 6}" y="${y + h / 2 - 1.5}" width="12" height="3" rx="1.5" fill="${KROM_MORK}" ${THIN}/>`;

/** Liten kryddkruka med basilika (står på bänkskivan, botten y 18). */
const kruka = (x) =>
  `<path d="M${x - 4} 6 Q${x - 9} 1 ${x - 5} 0.8 Q${x - 1} 2 ${x - 2} 8 Z" fill="#6FC66F" ${THIN}/>` +
  `<path d="M${x + 3} 6 Q${x + 9} 0 ${x + 6} 2 Q${x + 2} 3 ${x + 1} 8 Z" fill="#6FC66F" ${THIN}/>` +
  `<path d="M${x - 5.5} 8 L${x + 5.5} 8 L${x + 4} 18 L${x - 4} 18 Z" fill="${GLOD}" ${THIN}/>`;

/** Ånga som ringlar upp ur en gryta. */
const anga = (x, y) =>
  `<path d="M${x} ${y} q-2.5 -2 0 -4 q2.5 -2 0 -4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>`;

/** Röd gryta med lock på spishällen (botten y 18). Delas med sidovyn. */
export const gryta = (x) =>
  anga(x - 3, 5) + anga(x + 4, 6) +
  `<rect x="${x - 10}" y="9" width="20" height="9" rx="2.5" fill="#EF6F6C" ${LINE}/>` +
  `<path d="M${x - 10} 12 H${x - 13} M${x + 10} 12 H${x + 13}" fill="none" ${LINE}/>` +
  `<path d="M${x - 11} 9.5 Q${x} 4 ${x + 11} 9.5 Z" fill="#F890B7" ${THIN}/>` +
  `<circle cx="${x}" cy="6.3" r="1.8" fill="${KROM_MORK}" ${THIN}/>` +
  `<path d="M${x - 6} 12.5 V15.5" stroke="#FFB1B8" stroke-width="2" stroke-linecap="round"/>`;

/** Svanhalskranen (pipen åt höger) – från bänkskivan upp och ut över hon. */
export const kran = (x) =>
  limb(`M${x} 18 L${x} 8 Q${x} 3 ${x + 6} 3 Q${x + 11} 3 ${x + 11} 8 L${x + 11} 9`, KROM_MORK, 3.2) +
  `<rect x="${x - 4}" y="13" width="8" height="5" rx="2" fill="${KROM}" ${THIN}/>` +
  droppe(x + 11, 12);

/** Glas-burk med innehåll (botten på y = botten). */
const burk = (x, botten, w, h, innehall, lock) =>
  `<rect x="${x}" y="${botten - h}" width="${w}" height="${h}" rx="3" fill="${VATTEN_LJUS}" ${THIN}/>` +
  innehall +
  `<rect x="${x - 1}" y="${botten - h - 3.5}" width="${w + 2}" height="4.5" rx="1.8" fill="${lock}" ${THIN}/>` +
  `<path d="M${x + 2.5} ${botten - h + 3} V${botten - h + 8}" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`;

const prickar = (pts, r, fill) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`).join("");

/** id → { viewBox, w (rem i rummet), art } */
export const FURNITURE_KOK = {
  // Köksbänk: rak modul med låda, två luckor, en kryddkruka och en randig kökshandduk.
  "kok-bank": {
    viewBox: "0 0 60 76",
    w: 3.6,
    art:
      stomme(60) + kruka(47) +
      lada(7, 28, 46, 9) +
      lucka(7, 40, 22, 21, 25) + lucka(31, 40, 22, 21, 35) +
      `<path d="M16 31 L14 48 L22 48 L21 31 Z" fill="#fff" ${THIN}/>` +
      `<path d="M14.6 41 H21.6 M14.9 44.5 H21.9" stroke="#EF6F6C" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  // Hörnbänk (L): en modul med lucka + den vinklade änden (gaveln) – ↔ Vänd för andra hörnet.
  "kok-hornbank": {
    viewBox: "0 0 96 76",
    w: 5.76,
    art:
      shadow(48, 70, 44) +
      `<rect x="5" y="62" width="86" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
      `<rect x="3" y="24" width="90" height="41" rx="3" fill="${STOMME}" ${LINE}/>` +
      `<rect x="60" y="24" width="33" height="41" rx="3" fill="${STOMME_MORK}" ${LINE}/>` +
      `<path d="M65 30 V58" stroke="${STOMME}" stroke-width="3" stroke-linecap="round"/>` +
      lada(7, 28, 49, 9) + lucka(7, 40, 49, 21, 51) +
      // Grytlapp på en krok på gaveln.
      `<circle cx="80" cy="31" r="1.8" fill="${KROM_MORK}" ${THIN}/>` +
      `<path d="M74 33 Q80 30 86 33 L86 45 Q80 49 74 45 Z" fill="#F890B7" ${THIN}/>` +
      stjarna(80, 40, 0.9, "#fff") +
      skiva(0, 96) + kruka(84),
  },
  // Diskbänk: stålho i skivan, svanhalskran med droppe, diskborste och diskmedel.
  "kok-diskho": {
    viewBox: "0 0 60 76",
    w: 3.6,
    art:
      stomme(60) +
      `<rect x="15" y="18.5" width="30" height="5" rx="1.5" fill="${KROM}" ${THIN}/>` +
      `<path d="M18 21 H32" ${HOGDAGER}/>` +
      kran(22) +
      `<rect x="45" y="8" width="7" height="10" rx="2.5" fill="#6FC66F" ${THIN}/>` +
      `<rect x="47" y="4.5" width="3" height="4" rx="1" fill="#fff" ${THIN}/>` +
      limb("M8 17 L11 10", WOOD_DARK, 2.4) +
      `<rect x="9" y="5" width="6" height="6" rx="2" fill="#F7C948" ${THIN}/>` +
      lucka(7, 29, 22, 32, 25) + lucka(31, 29, 22, 32, 35),
  },
  // Spis med ugn: vit, svart häll med en röd gryta, fyra vred och ugnslucka med bullar.
  "kok-spis": {
    viewBox: "0 0 60 76",
    w: 3.6,
    art:
      stomme(60, PORSLIN, { medSkiva: false }) +
      `<rect x="1.5" y="18" width="57" height="8" rx="2.5" fill="#4C4661" ${LINE}/>` +
      `<path d="M10 21.5 H22 M38 21.5 H50" stroke="#EF6F6C" stroke-width="2" stroke-linecap="round" opacity="0.9"/>` +
      gryta(19) +
      prickar([[12, 30], [22, 30], [38, 30], [48, 30]], 2.6, KROM_MORK) +
      `<rect x="27" y="28" width="6" height="4" rx="1" fill="${VATTEN}" ${THIN}/>` +
      `<rect x="7" y="35" width="46" height="26" rx="3" fill="${PORSLIN_SKUGGA}" ${THIN}/>` +
      `<rect x="10" y="38" width="40" height="3" rx="1.5" fill="${KROM_MORK}" ${THIN}/>` +
      `<rect x="12" y="44" width="36" height="14" rx="2.5" fill="${MORKT}" ${THIN}/>` +
      `<rect x="14" y="46" width="32" height="10" rx="2" fill="${GLOD}" opacity="0.55"/>` +
      `<path d="M15 54 H45" stroke="${KROM_MORK}" stroke-width="1.6" stroke-linecap="round"/>` +
      prickar([[20, 51.5], [30, 51.5], [40, 51.5]], 3.2, "#F2A93B") +
      `<path d="M15 47 L19 47" ${HOGDAGER}/>`,
  },
  // Diskmaskin: integrerad under bänkskivan – vit front med lampor, greppist och glittrande bubblor.
  "kok-diskmaskin": {
    viewBox: "0 0 60 76",
    w: 3.6,
    art:
      stomme(60, PORSLIN) +
      `<path d="M3 33 H57" fill="none" ${THIN}/>` +
      prickar([[9, 29], [14, 29]], 1.8, "#6FC66F") +
      `<rect x="38" y="27" width="14" height="4" rx="1.2" fill="${MORKT}" ${THIN}/>` +
      `<rect x="16" y="36" width="28" height="3.4" rx="1.7" fill="${KROM_MORK}" ${THIN}/>` +
      `<rect x="7" y="42" width="46" height="19" rx="3" fill="${PORSLIN_SKUGGA}" stroke="none"/>` +
      `<circle cx="22" cy="51" r="4.2" fill="#fff" ${THIN}/><circle cx="33" cy="48" r="2.6" fill="#fff" ${THIN}/>` +
      `<circle cx="40" cy="54" r="3.2" fill="#fff" ${THIN}/>` +
      stjarna(46, 46, 0.9, "#F7C948") + stjarna(15, 57, 0.7, VATTEN),
  },
  // Mikrovågsugn: står på bänken – lucka med tallrik och skål, display och knappar.
  "kok-mikro": {
    viewBox: "0 0 52 40",
    w: 3.12,
    art:
      shadow(26, 35, 21) +
      limb("M9 32 L9 34", KROM_MORK, 2.4) + limb("M43 32 L43 34", KROM_MORK, 2.4) +
      `<rect x="3" y="5" width="46" height="27" rx="4" fill="${PORSLIN}" ${LINE}/>` +
      `<rect x="7" y="9" width="27" height="19" rx="2.5" fill="${MORKT}" ${THIN}/>` +
      `<rect x="8.5" y="10.5" width="24" height="16" rx="2" fill="${GLOD}" opacity="0.45"/>` +
      `<ellipse cx="20.5" cy="24.5" rx="9" ry="2" fill="${PORSLIN_SKUGGA}" ${THIN}/>` +
      `<path d="M15 23.5 Q15 17 20.5 17 Q26 17 26 23.5 Z" fill="#EF6F6C" ${THIN}/>` +
      `<path d="M11 13 L14 11" ${HOGDAGER}/>` +
      `<rect x="37" y="9" width="9" height="5" rx="1.2" fill="${VATTEN}" ${THIN}/>` +
      prickar([[39.5, 19], [43.5, 19], [39.5, 23.5], [43.5, 23.5]], 1.6, KROM_MORK) +
      `<rect x="37.5" y="26.5" width="8" height="2.6" rx="1.3" fill="#6FC66F" stroke="none"/>`,
  },
  // Ugnsskåp: högt skåp med inbyggd ugn i ögonhöjd, lucka överst och två lådor under.
  "kok-ugn": {
    viewBox: "0 0 60 112",
    w: 3.6,
    art:
      shadow(30, 106, 26) +
      `<rect x="5" y="98" width="50" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
      `<rect x="3" y="4" width="54" height="97" rx="3.5" fill="${STOMME}" ${LINE}/>` +
      lucka(7, 8, 46, 26, 48) +
      `<rect x="7" y="38" width="46" height="31" rx="3" fill="${KROM}" ${THIN}/>` +
      `<rect x="10" y="40.5" width="40" height="3" rx="1.5" fill="${KROM_MORK}" ${THIN}/>` +
      `<rect x="11" y="47" width="38" height="18" rx="2.5" fill="${MORKT}" ${THIN}/>` +
      `<rect x="13" y="49" width="34" height="14" rx="2" fill="${GLOD}" opacity="0.55"/>` +
      // En limpa på plåten.
      `<path d="M20 61 Q20 53 30 53 Q40 53 40 61 Z" fill="#F2A93B" ${THIN}/>` +
      `<path d="M25 56 L27 54.5 M30 56 L32 54.5 M35 56 L37 54.5" fill="none" stroke="${WOOD_DARK}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M14 62 H46" stroke="${KROM_MORK}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M14 50 L18 50" ${HOGDAGER}/>` +
      lada(7, 73, 46, 11) + lada(7, 86, 46, 11),
  },
  // Kyl och frys: vit, kyldörr ovanpå två frysfack, magneter och en teckning med sol.
  // viewBox beskuren till skåpets kanter → står kant i kant med bänkarna.
  "kok-kylfrys": {
    viewBox: "5 0 56 112",
    w: 3.36,
    art:
      shadow(33, 106, 28) +
      limb("M14 102 L14 105", KROM_MORK, 3) + limb("M52 102 L52 105", KROM_MORK, 3) +
      `<rect x="7" y="4" width="52" height="99" rx="7" fill="${PORSLIN}" ${LINE}/>` +
      `<rect x="11" y="8" width="44" height="54" rx="4" fill="${PORSLIN_SKUGGA}" stroke="none"/>` +
      `<path d="M7 66 H59 M7 84 H59" fill="none" ${LINE}/>` +
      `<rect x="47" y="14" width="4.5" height="30" rx="2.2" fill="${KROM_MORK}" ${THIN}/>` +
      `<rect x="22" y="73" width="22" height="3.6" rx="1.8" fill="${KROM_MORK}" ${THIN}/>` +
      `<rect x="22" y="91" width="22" height="3.6" rx="1.8" fill="${KROM_MORK}" ${THIN}/>` +
      `<rect x="14" y="12" width="12" height="6" rx="1.5" fill="${MORKT}" ${THIN}/>` +
      `<path d="M17 15 H23" stroke="${VATTEN_LJUS}" stroke-width="1.6" stroke-linecap="round"/>` +
      // Teckning med sol och gräs, hålls av en hjärtmagnet; en stjärnmagnet till.
      `<rect x="16" y="30" width="20" height="22" rx="1.5" fill="#FFF3DC" ${THIN}/>` +
      `<circle cx="22" cy="37" r="3.4" fill="#F7C948" stroke="none"/>` +
      `<path d="M18 48 Q26 44 34 48" fill="none" stroke="#6FC66F" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M26 29.5 q-2.2 -2.6 0 -3.6 q2.2 1 0 3.6 q2.2 -2.6 4.4 -1 q0 2 -4.4 4.2 q-4.4 -2.2 -4.4 -4.2 q2.2 -1.6 4.4 1 Z" fill="#EF6F6C" stroke="none"/>` +
      stjarna(40, 26, 1.3, "#F7C948") +
      `<circle cx="40" cy="54" r="2.4" fill="${VATTEN}" ${THIN}/>` +
      `<path d="M13 70 L13 79 M13 88 L13 97" ${HOGDAGER}/>`,
  },
  // Köksö: lång fristående bänk – lådor, luckor, öppen hylla; fruktskål och skärbräda ovanpå.
  "kok-o": {
    viewBox: "0 0 120 76",
    w: 7.2,
    art:
      shadow(60, 70, 54) +
      `<rect x="10" y="62" width="100" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
      `<rect x="8" y="24" width="104" height="41" rx="3" fill="${STOMME}" ${LINE}/>` +
      lada(12, 28, 28, 9.5) + lada(12, 40, 28, 9.5) + lada(12, 52, 28, 9.5) +
      lucka(44, 28, 22, 33, 62) + lucka(68, 28, 22, 33, 72) +
      `<rect x="94" y="28" width="14" height="33" rx="2" fill="${STOMME_MORK}" ${THIN}/>` +
      `<path d="M94 44.5 H108" fill="none" ${THIN}/>` +
      `<rect x="96.5" y="35" width="9" height="9" rx="4.5" fill="#fff" ${THIN}/>` +
      `<rect x="96" y="51" width="10" height="10" rx="2" fill="${WOOD_LIGHT}" ${THIN}/>` +
      skiva(0, 120) +
      // Fruktskål: apelsiner, ett äpple och en banan.
      `<circle cx="27" cy="9" r="4.6" fill="${GLOD}" ${THIN}/><circle cx="36" cy="8" r="4.6" fill="#EF6F6C" ${THIN}/>` +
      `<path d="M21 6 Q30 0 41 4 Q36 8 30 7 Q25 7 21 6 Z" fill="#F7C948" ${THIN}/>` +
      `<path d="M18 11 L46 11 Q44 18 32 18 Q20 18 18 11 Z" fill="${VATTEN}" ${LINE}/>` +
      `<path d="M23 13.5 Q32 16 41 13.5" fill="none" stroke="${VATTEN_LJUS}" stroke-width="2" stroke-linecap="round"/>` +
      // Skärbräda med morot.
      `<rect x="70" y="14.5" width="30" height="4" rx="2" fill="${WOOD_LIGHT}" ${THIN}/>` +
      `<path d="M76 13 L92 10.5 Q94 12.5 92 14 Z" fill="${GLOD}" ${THIN}/>` +
      `<path d="M92 11 L96.5 8 M92.5 12.5 L97 12.5" fill="none" stroke="#6FC66F" stroke-width="2.2" stroke-linecap="round"/>`,
  },
  // Väggskåp: två luckor med glasrutor (koppar och tallrikar), lampa under.
  "kok-overskap": {
    viewBox: "0 0 60 44",
    w: 3.6,
    art:
      `<ellipse cx="30" cy="42" rx="18" ry="2" fill="#FDE9A8" opacity="0.8"/>` +
      `<rect x="3" y="3" width="54" height="36" rx="3" fill="${STOMME}" ${LINE}/>` +
      `<rect x="6.5" y="6.5" width="22" height="29" rx="2.2" fill="${LUCKA}" ${THIN}/>` +
      `<rect x="31.5" y="6.5" width="22" height="29" rx="2.2" fill="${LUCKA}" ${THIN}/>` +
      `<rect x="10" y="10" width="15" height="16" rx="1.5" fill="${VATTEN_LJUS}" ${THIN}/>` +
      `<rect x="35" y="10" width="15" height="16" rx="1.5" fill="${VATTEN_LJUS}" ${THIN}/>` +
      `<path d="M10 18 H25 M35 18 H50" fill="none" ${THIN}/>` +
      // Koppar på övre hyllan, tallrikar på kant på den undre.
      `<path d="M12.5 13 H18 V16 Q18 18 15.25 18 Q12.5 18 12.5 16 Z" fill="#EF6F6C" stroke="none"/>` +
      `<path d="M19.5 14 H23.5 V16.5 Q23.5 18 21.5 18 Q19.5 18 19.5 16.5 Z" fill="#F7C948" stroke="none"/>` +
      `<circle cx="39.5" cy="22" r="3.6" fill="#fff" ${THIN}/><circle cx="45.5" cy="22" r="3.6" fill="#fff" ${THIN}/>` +
      `<rect x="37" y="12.5" width="11" height="5" rx="2" fill="${VATTEN}" stroke="none"/>` +
      `<path d="M12 12 L15 10.5" ${HOGDAGER}/>` +
      `<rect x="23" y="29" width="3" height="5" rx="1.5" fill="${KROM_MORK}" ${THIN}/>` +
      `<rect x="34" y="29" width="3" height="5" rx="1.5" fill="${KROM_MORK}" ${THIN}/>`,
  },
  // Köksfläkt: krom med skorsten, knappar och två små lampor under kåpan.
  "kok-flakt": {
    viewBox: "0 0 60 56",
    w: 3.6,
    art:
      `<rect x="21" y="2" width="18" height="26" rx="1.5" fill="${KROM}" ${LINE}/>` +
      `<path d="M25 6 V22" ${HOGDAGER}/>` +
      `<path d="M7 44 L17 25 L43 25 L53 44 Z" fill="${KROM}" ${LINE}/>` +
      `<path d="M19 29 L13 40" ${HOGDAGER}/>` +
      `<rect x="3" y="42" width="54" height="8" rx="2.5" fill="${KROM_MORK}" ${LINE}/>` +
      prickar([[37, 46], [42, 46], [47, 46]], 1.5, MORKT) +
      `<circle cx="12" cy="46" r="1.6" fill="#6FC66F" stroke="none"/>` +
      `<ellipse cx="20" cy="52.5" rx="5" ry="1.8" fill="#FDE9A8" stroke="none"/>` +
      `<ellipse cx="40" cy="52.5" rx="5" ry="1.8" fill="#FDE9A8" stroke="none"/>`,
  },
  // Kökshylla: trähylla på två konsoler med glasburkar (pasta, bönor, sockerbitar) och en kruka.
  "kok-hylla": {
    viewBox: "0 0 64 40",
    w: 3.84,
    art:
      limb("M12 34 L12 38 L20 34", WOOD_DARK, 2.6) + limb("M52 34 L52 38 L44 34", WOOD_DARK, 2.6) +
      burk(6, 28, 11, 16, `<path d="M8 27 V19 M10.5 27 V17 M13 27 V20 M15 27 V18" stroke="#F7C948" stroke-width="2.2" stroke-linecap="round"/>`, "#EF6F6C") +
      burk(21, 28, 10, 12, prickar([[24, 25.5], [28, 25.5], [26, 22.5], [24, 19.5], [28, 20.5]], 1.9, "#EF6F6C"), WOOD) +
      burk(35, 28, 10, 14, `<rect x="37" y="20" width="3.5" height="3.5" fill="#fff" ${THIN}/><rect x="40.5" y="23.5" width="3.5" height="3.5" fill="#fff" ${THIN}/><rect x="37" y="23.5" width="3.5" height="3.5" fill="#fff" ${THIN}/>`, VATTEN) +
      `<path d="M50 6 Q46 1 49 0.8 Q53 2 52 8 Z" fill="#6FC66F" ${THIN}/>` +
      `<path d="M55 7 Q60 1 58 3 Q56 4 54 9 Z" fill="#6FC66F" ${THIN}/>` +
      `<path d="M48 13 L60 13 L58 28 L50 28 Z" fill="${GLOD}" ${THIN}/>` +
      `<path d="M50 9 Q52 13 54 9 M53 9 Q55 13 57 9" fill="none" stroke="#6FC66F" stroke-width="2" stroke-linecap="round"/>` +
      `<rect x="2" y="28" width="60" height="6" rx="2" fill="${WOOD}" ${LINE}/>` +
      `<path d="M6 30.5 H30" stroke="${WOOD_LIGHT}" stroke-width="2" stroke-linecap="round"/>`,
  },
};
