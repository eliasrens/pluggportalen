// ============================================================================
// Pluggporten – matplatsens möbler: konst + registrering (#924, epic Köket)
// ----------------------------------------------------------------------------
// Samma serie som art-furniture.js: kontur #3B3350 (LINE/THIN), tvåtonat trä
// (#B0805A/#8A6242/#E0B98C), små högdagrar och mjuk kontaktskugga under varje
// golvsak. Samma schema: id → { viewBox, w (rem), art }. Samma skala som det
// gamla matbordet (w/bredd = 0.0558 rem per enhet, skivan 49 enheter över
// golvet) så att stolar, bänk och bord passar ihop runt en matplats.
// Id:na och priserna står i matplats-katalog.js (sparas i Firestore).
// Laddas LAZY (#271) via loadCollectionArt() i art-items.js – modulen får aldrig
// importeras statiskt från bootgrafen. Rummet, butiken och kamratbesöket väntar
// redan på loadCollectionArt() före första ritningen.
// ============================================================================

import { LINE, THIN, limb, shadow, stjarna } from "./art-style.js";
import { registerItemArt, registerItemViews } from "./art-items.js";
import { registerShopItems } from "./shop-items.js";
import { MATPLATS_VAROR } from "./matplats-katalog.js";
import { VYER_MATPLATS } from "./art-furniture-vyer-matplats.js";

const WOOD = "#B0805A";
const WOOD_DARK = "#8A6242";
const WOOD_LIGHT = "#E0B98C";
const RUTA = "#F8A3A1"; // rutig duk
const MASSING = "#F2A93B";
const HOGDAGER = (d) => `<path d="${d}" stroke="${WOOD_LIGHT}" stroke-width="2.4" stroke-linecap="round"/>`;
// Stoppad dyna med prickig söm.
const dyna = (x, y, w, fill, som = "#FDEBF2") =>
  `<rect x="${x}" y="${y}" width="${w}" height="10" rx="5" fill="${fill}" ${LINE}/>` +
  `<path d="M${x + 5} ${y + 5} Q${x + w / 2} ${y + 2.5} ${x + w - 5} ${y + 5}" fill="none" stroke="${som}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="0.1 5"/>`;
// Stearinljus i mässingsstake (foten står på y).
const ljus = (x, y) =>
  `<rect x="${x - 3.5}" y="${y - 5}" width="7" height="5" rx="1.6" fill="${MASSING}" ${THIN}/>` +
  `<rect x="${x - 1.8}" y="${y - 15}" width="3.6" height="10" rx="1" fill="#fff" ${THIN}/>` +
  `<path d="M${x} ${y - 23} Q${x + 3} ${y - 18.5} ${x} ${y - 17} Q${x - 3} ${y - 18.5} ${x} ${y - 23} Z" fill="#F7C948" ${THIN}/>`;

/** id → { viewBox, w (rem i rummet), art } */
export const FURNITURE_MATPLATS = {
  // Bordslöpare: rutig duk som hänger över bordskanten, med ett ljus på.
  // Ställs ovanpå ett bord (ingen golvskugga).
  bordslopare: {
    viewBox: "0 0 36 48",
    w: 2.0,
    art:
      ljus(18, 28) +
      `<path d="M6 26 L30 26 L32 31 L4 31 Z" fill="#EF6F6C" ${THIN}/>` +
      `<path d="M8 30 L28 30 L28 42 L18 45 L8 42 Z" fill="#EF6F6C" ${LINE}/>` +
      `<path d="M13 31 V41.5 M18 31 V43.5 M23 31 V41.5" stroke="${RUTA}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M9 36 H27" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>` +
      `<path d="M10 43.5 L10 46 M14 44.8 L14 47 M18 46 L18 47.5 M22 44.8 L22 47 M26 43.5 L26 46" fill="none" ${THIN}/>`,
  },
  // Barstol: hög rund sits med gul dyna, marinblå metallben och fotring.
  barstol: {
    viewBox: "0 0 44 92",
    w: 2.45,
    art:
      shadow(22, 87, 17) +
      limb("M18 42 L16 82", "#46557A", 3.5) +
      limb("M26 42 L28 82", "#46557A", 3.5) +
      limb("M14 42 L7 84", "#5A6C96", 4) +
      limb("M30 42 L37 84", "#5A6C96", 4) +
      `<rect x="8" y="63.5" width="28" height="5" rx="2.5" fill="#C6D6E8" ${LINE}/>` +
      `<rect x="4" y="33" width="36" height="10" rx="5" fill="${WOOD}" ${LINE}/>` +
      `<ellipse cx="22" cy="32" rx="17" ry="6" fill="#F7C948" ${LINE}/>` +
      `<path d="M12 31 Q17 28.5 24 28.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>`,
  },
  // Köksstol: spjälrygg i trä och en röd sittdyna.
  koksstol: {
    viewBox: "0 0 52 76",
    w: 2.9,
    art:
      shadow(26, 71, 20) +
      limb("M12 50 L11 6", WOOD_DARK, 4.5) +
      limb("M40 50 L41 6", WOOD_DARK, 4.5) +
      limb("M20 12 L20 44", WOOD, 3) +
      limb("M26 12 L26 44", WOOD, 3) +
      limb("M32 12 L32 44", WOOD, 3) +
      `<rect x="8" y="3" width="36" height="9" rx="4.5" fill="${WOOD}" ${LINE}/>` +
      HOGDAGER("M13 6.5 H30") +
      limb("M15 52 L15 66", WOOD_DARK, 4) +
      limb("M37 52 L37 66", WOOD_DARK, 4) +
      limb("M12 60 L40 60", WOOD_DARK, 3) +
      limb("M10 52 L8 68", WOOD, 4.5) +
      limb("M42 52 L44 68", WOOD, 4.5) +
      `<rect x="4" y="44" width="44" height="9" rx="4" fill="${WOOD}" ${LINE}/>` +
      HOGDAGER("M9 48.5 H26") +
      dyna(7, 36, 38, "#EF6F6C"),
  },
  // Barnstol: hög gul stol med stjärna på ryggen, rosa bricka och en skål med sked.
  barnstol: {
    viewBox: "0 0 60 96",
    w: 3.35,
    art:
      shadow(30, 91, 22) +
      limb("M22 56 L18 86", WOOD_DARK, 4) +
      limb("M38 56 L42 86", WOOD_DARK, 4) +
      limb("M18 56 L9 88", WOOD, 4.5) +
      limb("M42 56 L51 88", WOOD, 4.5) +
      `<rect x="14" y="70" width="32" height="5" rx="2.5" fill="${WOOD}" ${LINE}/>` +
      `<rect x="15" y="8" width="30" height="42" rx="11" fill="#F7C948" ${LINE}/>` +
      `<path d="M20 16 Q22 12 26 11" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>` +
      stjarna(30, 25, 1.6, "#fff") +
      `<rect x="13" y="48" width="34" height="9" rx="4" fill="#F2A93B" ${LINE}/>` +
      `<rect x="6" y="40" width="48" height="8" rx="4" fill="#F890B7" ${LINE}/>` +
      `<path d="M11 43.5 H19 M41 43.5 H49" stroke="#FDEBF2" stroke-width="2.2" stroke-linecap="round"/>` +
      limb("M36 33 L42 26", "#C6D6E8", 2.4) +
      `<path d="M21 33 Q30 47 39 33 Z" fill="#7FC7E8" ${THIN}/>`,
  },
  // Bänk med ryggstöd: två ryggbrädor och två blå dynor – för långsidan av ett bord.
  matbank: {
    viewBox: "0 0 112 76",
    w: 6.25,
    art:
      shadow(56, 71, 48) +
      limb("M12 50 L12 8", WOOD_DARK, 4.5) +
      limb("M100 50 L100 8", WOOD_DARK, 4.5) +
      `<rect x="8" y="6" width="96" height="10" rx="5" fill="${WOOD}" ${LINE}/>` +
      `<rect x="8" y="20" width="96" height="10" rx="5" fill="${WOOD}" ${LINE}/>` +
      HOGDAGER("M14 10 H60") +
      HOGDAGER("M14 24 H44") +
      limb("M16 52 L16 66", WOOD_DARK, 4) +
      limb("M96 52 L96 66", WOOD_DARK, 4) +
      limb("M14 60 L98 60", WOOD_DARK, 3) +
      limb("M10 52 L8 68", WOOD, 4.5) +
      limb("M56 52 L56 68", WOOD, 4.5) +
      limb("M102 52 L104 68", WOOD, 4.5) +
      `<rect x="4" y="44" width="104" height="9" rx="4" fill="${WOOD}" ${LINE}/>` +
      HOGDAGER("M10 48.5 H50") +
      dyna(8, 36, 47, "#7FC7E8", "#fff") +
      dyna(57, 36, 47, "#7FC7E8", "#fff"),
  },
  // Bord för två: litet bord med rutig duk, två koppar och en liten blomvas.
  cafebord: {
    viewBox: "0 0 64 80",
    w: 3.57,
    art:
      shadow(32, 75, 26) +
      limb("M20 38 L20 69", WOOD_DARK, 4) +
      limb("M44 38 L44 69", WOOD_DARK, 4) +
      limb("M13 38 L11 72", WOOD, 4.5) +
      limb("M51 38 L53 72", WOOD, 4.5) +
      `<path d="M3 26 H61 L59 41 Q32 45 5 41 Z" fill="#fff" ${LINE}/>` +
      `<path d="M10 28 V41.5 M18 28 V42.6 M26 28 V43.2 M38 28 V43.2 M46 28 V42.6 M54 28 V41.5" stroke="${RUTA}" stroke-width="3" opacity="0.75"/>` +
      `<path d="M5 32.5 H59" stroke="${RUTA}" stroke-width="3" opacity="0.75"/>` +
      `<path d="M3 26 H61 L59 41 Q32 45 5 41 Z" fill="none" ${LINE}/>` +
      `<path d="M21 18 Q26 18 25 22.5 Q24 25 21 24" fill="none" ${THIN}/>` +
      `<rect x="11" y="16" width="11" height="10" rx="2.5" fill="#fff" ${THIN}/>` +
      `<path d="M14 12 Q12 9 14 6 M18 12 Q16 9 18 6" fill="none" stroke="#C6D6E8" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M43 18 Q38 18 39 22.5 Q40 25 43 24" fill="none" ${THIN}/>` +
      `<rect x="42" y="16" width="11" height="10" rx="2.5" fill="#7FC7E8" ${THIN}/>` +
      `<path d="M32 18 L32 11" stroke="#6FC66F" stroke-width="2.2" stroke-linecap="round"/>` +
      `<circle cx="32" cy="9" r="3.6" fill="#F890B7" ${THIN}/>` +
      `<path d="M29 18 Q28 26 32 26 Q36 26 35 18 Z" fill="#B79BE0" ${THIN}/>`,
  },
  // Runt matbord: rund skiva på en pelarfot med tre tassar och en fruktskål.
  rundbord: {
    viewBox: "0 0 96 80",
    w: 5.36,
    art:
      shadow(48, 75, 36) +
      limb("M48 66 L26 72", WOOD_DARK, 4.5) +
      limb("M48 66 L70 72", WOOD_DARK, 4.5) +
      limb("M48 38 L48 66", WOOD_DARK, 7) +
      limb("M48 66 L48 73", WOOD, 5) +
      `<path d="M4 31 L4 36 A44 7 0 0 0 92 36 L92 31 Z" fill="${WOOD}" ${LINE}/>` +
      `<ellipse cx="48" cy="31" rx="44" ry="7" fill="${WOOD_LIGHT}" ${LINE}/>` +
      `<ellipse cx="48" cy="31" rx="30" ry="4.2" fill="none" stroke="${WOOD}" stroke-width="1.8" opacity="0.6"/>` +
      `<circle cx="42" cy="22" r="5" fill="#F49E4C" ${THIN}/>` +
      `<circle cx="54" cy="21" r="5" fill="#EF6F6C" ${THIN}/>` +
      `<circle cx="48" cy="17" r="4.5" fill="#6FC66F" ${THIN}/>` +
      `<path d="M34 25 Q48 37 62 25 Z" fill="#7FC7E8" ${LINE}/>` +
      `<path d="M39 28 Q44 31 49 31" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`,
  },
  // Långbord: stadigt bord för många, plankskiva, två ljus och en vas med tulpaner.
  langbord: {
    viewBox: "0 0 132 80",
    w: 7.37,
    art:
      shadow(66, 75, 56) +
      limb("M24 38 L24 68", WOOD_DARK, 4) +
      limb("M108 38 L108 68", WOOD_DARK, 4) +
      limb("M14 38 L12 72", WOOD, 5.5) +
      limb("M118 38 L120 72", WOOD, 5.5) +
      `<rect x="10" y="34" width="112" height="7" rx="2" fill="${WOOD_DARK}" ${LINE}/>` +
      `<rect x="4" y="26" width="124" height="10" rx="4" fill="${WOOD}" ${LINE}/>` +
      `<path d="M46 27.5 V34.5 M86 27.5 V34.5" stroke="${WOOD_DARK}" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>` +
      HOGDAGER("M10 30 H38") +
      ljus(36, 26) + ljus(96, 26) +
      `<path d="M62 14 L60 9 M66 13 L66 6 M70 14 L72 9" stroke="#6FC66F" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M57 9 Q57 4 60 5 Q63 4 63 9 Q60 11 57 9 Z" fill="#EF6F6C" ${THIN}/>` +
      `<path d="M63 6 Q63 1 66 2 Q69 1 69 6 Q66 8 63 6 Z" fill="#F7C948" ${THIN}/>` +
      `<path d="M69 9 Q69 4 72 5 Q75 4 75 9 Q72 11 69 9 Z" fill="#F890B7" ${THIN}/>` +
      `<path d="M60 14 Q58 26 66 26 Q74 26 72 14 Z" fill="#7FC7E8" ${THIN}/>`,
  },
};

let klar = false;

/** Slå in matplatsens varor, konst och ⟳-vyer i registren (idempotent). */
export function registreraMatplats() {
  if (klar) return;
  klar = true;
  registerShopItems(MATPLATS_VAROR);
  registerItemArt(FURNITURE_MATPLATS);
  registerItemViews(VYER_MATPLATS);
}
