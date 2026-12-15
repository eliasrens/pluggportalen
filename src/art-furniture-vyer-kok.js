// ============================================================================
// Pluggporten – köksmöblernas extra vyer för ⟳ Rotera + registreringen (#923)
// ----------------------------------------------------------------------------
// Samma regler som art-furniture-vyer.js: varje vy ritas i SAMMA viewBox-höjd
// som framsidan (art-furniture-kok.js) med golvet/skuggan på samma y, så
// möbeln står kvar på golvpunkten när den vrids. Sidan = framsidan åt höger
// (andra sidan = sidan spegelvänd). Bänkmodulerna delar en sidoprofil: skivan
// sticker ut fram, sockeln är indragen, luckornas kant syns. Hörnbänken är ett
// L – från sidan ser den ut som framsidan spegelvänd.
//
// registreraKok() är köksmöblernas ingång: loadCollectionArt() i art-items.js
// laddar den här modulen LAZY (#271, aldrig statiskt från bootgrafen) och slår
// då in katalogen (kok-katalog.js), konsten och vyerna i registren.
// ============================================================================

import { LINE, THIN, limb, shadow } from "./art-style.js";
import { registerItemArt, registerItemViews } from "./art-items.js";
import { registerShopItems } from "./shop-items.js";
import { KOK_VAROR } from "./kok-katalog.js";
import { WOOD, WOOD_DARK, WOOD_LIGHT, PORSLIN, PORSLIN_SKUGGA, KROM, KROM_MORK, VATTEN, VATTEN_LJUS, HOGDAGER } from "./art-furniture-badrum.js";
import {
  FURNITURE_KOK, STOMME, STOMME_MORK, LUCKA, SOCKEL, GLOD, MORKT, skiva, gryta, kran,
} from "./art-furniture-kok.js";

/** Golvmodulens sida (40 bred, fram = höger): skiva med överhäng, gavel, luckkant. */
function bankSida({ front = LUCKA, gavel = STOMME_MORK, topp = "", luckKant = true } = {}) {
  return (
    shadow(20, 70, 16) +
    `<rect x="3" y="62" width="27" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
    `<rect x="3" y="24" width="32" height="41" rx="3" fill="${gavel}" ${LINE}/>` +
    `<path d="M8 30 V58" stroke="${STOMME}" stroke-width="3" stroke-linecap="round"/>` +
    (luckKant ? `<rect x="34" y="28" width="3.5" height="33" rx="1.2" fill="${front}" ${THIN}/>` : "") +
    topp + skiva(0, 40)
  );
}

/** Golvmodulens baksida (bredd w): slät gavel med skruvar och skivan överst. */
function bankBak(w, { gavel = STOMME_MORK, topp = "" } = {}) {
  return (
    shadow(w / 2, 70, w / 2 - 4) +
    `<rect x="5" y="62" width="${w - 10}" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
    `<rect x="3" y="24" width="${w - 6}" height="41" rx="3" fill="${gavel}" ${LINE}/>` +
    [8, w - 8].flatMap((x) => [30, 58].map((y) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${SOCKEL}"/>`)).join("") +
    topp + skiva(0, w)
  );
}

/** Högt skåp från sidan (40 brett, 112 högt, golvet y 106). */
function hogSida(fill, gavelStrimma) {
  return (
    shadow(20, 106, 16) +
    `<rect x="3" y="98" width="27" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
    `<rect x="3" y="4" width="32" height="97" rx="3.5" fill="${fill}" ${LINE}/>` +
    `<path d="M8 12 V92" stroke="${gavelStrimma}" stroke-width="3" stroke-linecap="round"/>`
  );
}

const spegla = (w, art) => `<g transform="translate(${w} 0) scale(-1 1)">${art}</g>`;

/** id → { sida, bak, sida2? } där varje vy är { viewBox, art } (eller bak: "spegel"). */
export const VYER_KOK = {
  "kok-bank": {
    sida: { viewBox: "0 0 40 76", art: bankSida({ topp: `<path d="M14 8 L22 8 L21 18 L15 18 Z" fill="${GLOD}" ${THIN}/>` + `<path d="M16 8 Q13 2 16 1 Q20 3 18 8 Z" fill="#6FC66F" ${THIN}/>` }) },
    bak: { viewBox: "0 0 60 76", art: bankBak(60) },
  },
  // L:et vridet ett kvarts varv = framsidan spegelvänd (gaveln på andra sidan).
  "kok-hornbank": {
    sida: { viewBox: "0 0 96 76", art: spegla(96, FURNITURE_KOK["kok-hornbank"].art) },
    bak: { viewBox: "0 0 96 76", art: bankBak(96) },
  },
  "kok-diskho": {
    sida: {
      viewBox: "0 0 40 76",
      art: bankSida({
        topp: limb("M10 18 L10 8 Q10 3 16 3 Q21 3 21 8 L21 9", KROM_MORK, 3.2) +
          `<rect x="6" y="13" width="8" height="5" rx="2" fill="${KROM}" ${THIN}/>`,
      }),
    },
    bak: { viewBox: "0 0 60 76", art: bankBak(60, { topp: kran(22) }) },
  },
  "kok-spis": {
    sida: {
      viewBox: "0 0 40 76",
      art:
        bankSida({ gavel: PORSLIN, front: PORSLIN_SKUGGA, topp: gryta(18) }) +
        `<rect x="1.5" y="18" width="37" height="8" rx="2.5" fill="#4C4661" ${LINE}/>` +
        `<rect x="36" y="29" width="3" height="3" rx="1" fill="${KROM_MORK}" ${THIN}/>` +
        `<rect x="37" y="38" width="3" height="4" rx="1" fill="${KROM_MORK}" ${THIN}/>` +
        `<path d="M8 34 V58" stroke="${PORSLIN_SKUGGA}" stroke-width="3" stroke-linecap="round"/>`,
    },
    bak: {
      viewBox: "0 0 60 76",
      art:
        bankBak(60, { gavel: PORSLIN, topp: gryta(19) }) +
        `<rect x="1.5" y="18" width="57" height="8" rx="2.5" fill="#4C4661" ${LINE}/>` +
        `<path d="M14 34 H46 M14 39 H46 M14 44 H46" stroke="${PORSLIN_SKUGGA}" stroke-width="2.4" stroke-linecap="round"/>` +
        limb("M44 52 Q52 54 50 62", MORKT, 2.6),
    },
  },
  "kok-diskmaskin": {
    sida: { viewBox: "0 0 40 76", art: bankSida({ gavel: STOMME_MORK, front: PORSLIN }) },
    bak: {
      viewBox: "0 0 60 76",
      art: bankBak(60) + limb("M40 50 Q48 54 46 62", VATTEN, 2.6) + limb("M18 50 Q10 54 12 62", MORKT, 2.6),
    },
  },
  "kok-mikro": {
    sida: {
      viewBox: "0 0 36 40",
      art:
        shadow(18, 35, 14) +
        limb("M8 32 L8 34", KROM_MORK, 2.4) + limb("M28 32 L28 34", KROM_MORK, 2.4) +
        `<rect x="3" y="5" width="30" height="27" rx="4" fill="${PORSLIN}" ${LINE}/>` +
        `<path d="M10 12 V25 M14 12 V25 M18 12 V25" stroke="${PORSLIN_SKUGGA}" stroke-width="2.2" stroke-linecap="round"/>` +
        `<rect x="31" y="9" width="3" height="19" rx="1.2" fill="${MORKT}" ${THIN}/>`,
    },
    bak: {
      viewBox: "0 0 52 40",
      art:
        shadow(26, 35, 21) +
        limb("M9 32 L9 34", KROM_MORK, 2.4) + limb("M43 32 L43 34", KROM_MORK, 2.4) +
        `<rect x="3" y="5" width="46" height="27" rx="4" fill="${PORSLIN}" ${LINE}/>` +
        `<path d="M14 12 H38 M14 17 H38 M14 22 H38" stroke="${PORSLIN_SKUGGA}" stroke-width="2.4" stroke-linecap="round"/>` +
        limb("M40 26 Q46 30 44 34", MORKT, 2),
    },
  },
  "kok-ugn": {
    sida: {
      viewBox: "0 0 40 112",
      art:
        hogSida(STOMME_MORK, STOMME) +
        `<rect x="34" y="8" width="3.5" height="26" rx="1.2" fill="${LUCKA}" ${THIN}/>` +
        `<rect x="34" y="38" width="3.5" height="31" rx="1.2" fill="${KROM}" ${THIN}/>` +
        `<rect x="37" y="40.5" width="2.5" height="3" rx="1" fill="${KROM_MORK}" ${THIN}/>` +
        `<rect x="34" y="73" width="3.5" height="11" rx="1.2" fill="${LUCKA}" ${THIN}/>` +
        `<rect x="34" y="86" width="3.5" height="11" rx="1.2" fill="${LUCKA}" ${THIN}/>`,
    },
    bak: {
      viewBox: "0 0 60 112",
      art:
        shadow(30, 106, 26) +
        `<rect x="5" y="98" width="50" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
        `<rect x="3" y="4" width="54" height="97" rx="3.5" fill="${STOMME_MORK}" ${LINE}/>` +
        `<rect x="18" y="44" width="24" height="18" rx="2" fill="${KROM}" ${THIN}/>` +
        `<path d="M22 49 H38 M22 53 H38 M22 57 H38" stroke="${KROM_MORK}" stroke-width="2" stroke-linecap="round"/>` +
        limb("M42 60 Q50 70 46 100", MORKT, 2.6),
    },
  },
  "kok-kylfrys": {
    sida: {
      viewBox: "0 0 40 112",
      art:
        shadow(20, 106, 16) +
        limb("M12 102 L12 105", KROM_MORK, 3) + limb("M28 102 L28 105", KROM_MORK, 3) +
        `<rect x="6" y="4" width="28" height="99" rx="7" fill="${PORSLIN}" ${LINE}/>` +
        `<path d="M11 12 V95" stroke="${PORSLIN_SKUGGA}" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="M28 6 V101 M28 66 H34 M28 84 H34" fill="none" ${THIN}/>` +
        `<rect x="33" y="14" width="4" height="30" rx="2" fill="${KROM_MORK}" ${THIN}/>` +
        `<rect x="33" y="72" width="4" height="6" rx="2" fill="${KROM_MORK}" ${THIN}/>` +
        `<rect x="33" y="90" width="4" height="6" rx="2" fill="${KROM_MORK}" ${THIN}/>`,
    },
    bak: {
      viewBox: "5 0 56 112",
      art:
        shadow(33, 106, 28) +
        limb("M14 102 L14 105", KROM_MORK, 3) + limb("M52 102 L52 105", KROM_MORK, 3) +
        `<rect x="7" y="4" width="52" height="99" rx="7" fill="${PORSLIN}" ${LINE}/>` +
        `<path d="M19 16 H47 Q51 16 51 20 Q51 24 47 24 H19 Q15 24 15 28 Q15 32 19 32 H47 Q51 32 51 36 Q51 40 47 40 H19 Q15 40 15 44 Q15 48 19 48 H47 Q51 48 51 52 Q51 56 47 56 H19 Q15 56 15 60 Q15 64 19 64 H47" fill="none" stroke="${KROM_MORK}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<rect x="17" y="84" width="32" height="12" rx="3" fill="${KROM_MORK}" ${THIN}/>` +
        `<path d="M22 87 V93 M28 87 V93 M34 87 V93 M40 87 V93" stroke="#3B3350" stroke-width="1.6" stroke-linecap="round" opacity="0.5"/>`,
    },
  },
  // Köksön: kortänden (skivan sticker ut åt båda håll) och baksidan med kokböcker.
  "kok-o": {
    sida: {
      viewBox: "0 0 56 76",
      art:
        shadow(28, 70, 24) +
        `<rect x="10" y="62" width="36" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
        `<rect x="8" y="24" width="40" height="41" rx="3" fill="${STOMME_MORK}" ${LINE}/>` +
        `<path d="M13 30 V58" stroke="${STOMME}" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="M28 18 L28 10" fill="none" ${THIN}/>` +
        `<path d="M14 11 L42 11 Q40 18 28 18 Q16 18 14 11 Z" fill="${VATTEN}" ${LINE}/>` +
        `<circle cx="24" cy="8.5" r="4.4" fill="${GLOD}" ${THIN}/><circle cx="32" cy="8" r="4.4" fill="#EF6F6C" ${THIN}/>` +
        `<path d="M17 11 L39 11 Q37 16 28 16 Q19 16 17 11 Z" fill="${VATTEN}" ${LINE}/>` +
        skiva(0, 56),
    },
    bak: {
      viewBox: "0 0 120 76",
      art:
        shadow(60, 70, 54) +
        `<rect x="10" y="62" width="100" height="8" rx="1.5" fill="${SOCKEL}" ${LINE}/>` +
        `<rect x="8" y="24" width="104" height="41" rx="3" fill="${STOMME_MORK}" ${LINE}/>` +
        `<path d="M8 44.5 H112" fill="none" ${THIN}/>` +
        [[14, "#EF6F6C"], [21, "#F7C948"], [27, "#7FC7E8"], [33, "#B79BE0"], [41, "#6FC66F"], [47, "#F890B7"]]
          .map(([x, f], i) => `<rect x="${x}" y="${30 + (i % 3)}" width="${i === 3 ? 7 : 5.5}" height="${13.5 - (i % 3)}" rx="1.2" fill="${f}" ${THIN}/>`).join("") +
        `<path d="M70 41 L74 33 L104 33 L108 41 Z" fill="${WOOD_LIGHT}" ${THIN}/>` +
        `<path d="M78 36 H100" stroke="${WOOD}" stroke-width="1.8" stroke-linecap="round"/>` +
        `<rect x="16" y="50" width="22" height="11" rx="3" fill="${WOOD_LIGHT}" ${THIN}/>` +
        `<path d="M19 53.5 H35 M19 57.5 H35" stroke="${WOOD}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<circle cx="84" cy="55" r="5" fill="#fff" ${THIN}/><circle cx="96" cy="55" r="5" fill="#fff" ${THIN}/>` +
        skiva(0, 120) +
        `<path d="M18 11 L46 11 Q44 18 32 18 Q20 18 18 11 Z" fill="${VATTEN}" ${LINE}/>` +
        `<rect x="70" y="14.5" width="30" height="4" rx="2" fill="${WOOD_LIGHT}" ${THIN}/>`,
    },
  },
  "kok-overskap": {
    sida: {
      viewBox: "0 0 28 44",
      art:
        `<ellipse cx="14" cy="42" rx="9" ry="1.8" fill="#FDE9A8" opacity="0.8"/>` +
        `<rect x="3" y="3" width="20" height="36" rx="3" fill="${STOMME_MORK}" ${LINE}/>` +
        `<path d="M8 8 V34" stroke="${STOMME}" stroke-width="3" stroke-linecap="round"/>` +
        `<rect x="22" y="6.5" width="3.5" height="29" rx="1.2" fill="${LUCKA}" ${THIN}/>` +
        `<rect x="25" y="29" width="2.4" height="5" rx="1" fill="${KROM_MORK}" ${THIN}/>`,
    },
    bak: {
      viewBox: "0 0 60 44",
      art:
        `<rect x="3" y="3" width="54" height="36" rx="3" fill="${STOMME_MORK}" ${LINE}/>` +
        `<rect x="8" y="7" width="44" height="5" rx="2" fill="${KROM_MORK}" ${THIN}/>` +
        `<circle cx="14" cy="9.5" r="1.3" fill="${MORKT}"/><circle cx="46" cy="9.5" r="1.3" fill="${MORKT}"/>`,
    },
  },
  "kok-flakt": {
    sida: {
      viewBox: "0 0 40 56",
      art:
        `<rect x="6" y="2" width="16" height="26" rx="1.5" fill="${KROM}" ${LINE}/>` +
        `<path d="M10 6 V22" ${HOGDAGER}/>` +
        `<path d="M4 44 L4 25 L24 25 L37 44 Z" fill="${KROM}" ${LINE}/>` +
        `<rect x="2" y="42" width="36" height="8" rx="2.5" fill="${KROM_MORK}" ${LINE}/>` +
        `<ellipse cx="20" cy="52.5" rx="5" ry="1.8" fill="#FDE9A8" stroke="none"/>`,
    },
    bak: {
      viewBox: "0 0 60 56",
      art:
        `<rect x="21" y="2" width="18" height="26" rx="1.5" fill="${KROM_MORK}" ${LINE}/>` +
        `<path d="M7 44 L17 25 L43 25 L53 44 Z" fill="${KROM_MORK}" ${LINE}/>` +
        `<rect x="3" y="42" width="54" height="8" rx="2.5" fill="${KROM_MORK}" ${LINE}/>` +
        `<path d="M24 30 H36 M22 35 H38" stroke="${KROM}" stroke-width="2" stroke-linecap="round"/>`,
    },
  },
  // Kökshyllan: konsolen och burkarna i profil; bakifrån ser den ut som framifrån.
  "kok-hylla": {
    sida: {
      viewBox: "0 0 24 40",
      art:
        limb("M3 34 L3 38 L12 34", WOOD_DARK, 2.6) +
        `<rect x="7" y="12" width="11" height="16" rx="3" fill="${VATTEN_LJUS}" ${THIN}/>` +
        `<path d="M9 27 V19 M11.5 27 V17 M14 27 V20" stroke="#F7C948" stroke-width="2.2" stroke-linecap="round"/>` +
        `<rect x="6" y="8.5" width="13" height="4.5" rx="1.8" fill="#EF6F6C" ${THIN}/>` +
        `<rect x="2" y="28" width="20" height="6" rx="2" fill="${WOOD}" ${LINE}/>`,
    },
    bak: "spegel",
  },
};

let klar = false;

/** Slå in köksmöblernas katalog, konst och vyer i registren (idempotent). */
export function registreraKok() {
  if (klar) return;
  klar = true;
  registerShopItems(KOK_VAROR);
  registerItemArt(FURNITURE_KOK);
  registerItemViews(VYER_KOK);
}
