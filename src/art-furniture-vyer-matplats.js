// ============================================================================
// Pluggporten – matplatsens extra vyer för ⟳ Rotera (#924, epic Köket)
// ----------------------------------------------------------------------------
// Samma regler som art-furniture-vyer.js: varje vy ritas i SAMMA viewBox-höjd
// som framsidan (art-furniture-matplats.js) med fötterna/skuggan på samma y, så
// möbeln står kvar på golvpunkten när den vrids. Sidan = profilen vänd ÅT HÖGER
// (sitter man på stolen tittar man åt höger); andra sidan = sidan spegelvänd.
// Så vänds stolar och bänk mot bordet: till vänster om bordet ⟳ en gång, till
// höger tre gånger, framför bordet två gånger (ryggen mot oss).
// Laddas LAZY (#271) via art-furniture-matplats.js – aldrig från bootgrafen.
// ============================================================================

import { LINE, THIN, limb, shadow } from "./art-style.js";

const WOOD = "#B0805A";
const WOOD_DARK = "#8A6242";
const WOOD_LIGHT = "#E0B98C";
const HOGDAGER = (d) => `<path d="${d}" stroke="${WOOD_LIGHT}" stroke-width="2.4" stroke-linecap="round"/>`;
// Dynan i profil/bakifrån (utan söm – sömmen syns bara framifrån).
const dyna = (x, y, w, fill) => `<rect x="${x}" y="${y}" width="${w}" height="10" rx="5" fill="${fill}" ${LINE}/>`;

// Stolens/bänkens profil (46×76, framsidan åt höger): bakben + ryggstolpe i ett,
// framben, sarg, sits och dyna. `rygg` = ryggens delar på stolpen.
const sittProfil = (rygg, dynFarg) =>
  shadow(23, 71, 18) +
  limb("M14 52 L16 66", WOOD_DARK, 4) +
  limb("M34 52 L36 66", WOOD_DARK, 4) +
  limb("M10 68 L12 48 L9 6", WOOD, 4.5) +
  rygg +
  limb("M12 60 L39 60", WOOD_DARK, 3) +
  limb("M38 50 L40 68", WOOD, 4.5) +
  `<rect x="6" y="44" width="36" height="9" rx="4" fill="${WOOD}" ${LINE}/>` +
  HOGDAGER("M11 48.5 H28") +
  dyna(10, 36, 30, dynFarg);

/** id → { sida, bak, sida2? } där varje vy är { viewBox, art } (eller bak: "spegel"). */
export const VYER_MATPLATS = {
  // --- Köksstol (52×76): sidan = profilen, bakifrån = spjälryggen framför dynan
  koksstol: {
    sida: {
      viewBox: "0 0 46 76",
      art: sittProfil(`<rect x="3" y="3" width="11" height="9" rx="4.5" fill="${WOOD}" ${LINE}/>`, "#EF6F6C"),
    },
    bak: {
      viewBox: "0 0 52 76",
      art:
        shadow(26, 71, 20) +
        limb("M15 52 L15 66", WOOD_DARK, 4) +
        limb("M37 52 L37 66", WOOD_DARK, 4) +
        limb("M12 60 L40 60", WOOD_DARK, 3) +
        `<rect x="4" y="44" width="44" height="9" rx="4" fill="${WOOD}" ${LINE}/>` +
        dyna(7, 36, 38, "#EF6F6C") +
        limb("M10 68 L11 6", WOOD, 4.5) +
        limb("M42 68 L41 6", WOOD, 4.5) +
        limb("M20 12 L20 44", WOOD, 3) +
        limb("M26 12 L26 44", WOOD, 3) +
        limb("M32 12 L32 44", WOOD, 3) +
        `<rect x="8" y="3" width="36" height="9" rx="4.5" fill="${WOOD_DARK}" ${LINE}/>`,
    },
  },

  // --- Bänk med ryggstöd (112×76): sidan = kortänden, bakifrån = ryggbrädorna
  matbank: {
    sida: {
      viewBox: "0 0 46 76",
      art: sittProfil(
        `<rect x="3" y="6" width="12" height="10" rx="5" fill="${WOOD}" ${LINE}/>` +
        `<rect x="4" y="20" width="12" height="10" rx="5" fill="${WOOD}" ${LINE}/>`,
        "#7FC7E8"
      ),
    },
    bak: {
      viewBox: "0 0 112 76",
      art:
        shadow(56, 71, 48) +
        limb("M16 52 L16 66", WOOD_DARK, 4) +
        limb("M96 52 L96 66", WOOD_DARK, 4) +
        limb("M56 52 L56 66", WOOD_DARK, 4) +
        limb("M14 60 L98 60", WOOD_DARK, 3) +
        `<rect x="4" y="44" width="104" height="9" rx="4" fill="${WOOD}" ${LINE}/>` +
        dyna(8, 36, 47, "#7FC7E8") +
        dyna(57, 36, 47, "#7FC7E8") +
        limb("M10 68 L12 8", WOOD, 4.5) +
        limb("M102 68 L100 8", WOOD, 4.5) +
        `<rect x="8" y="6" width="96" height="10" rx="5" fill="${WOOD_DARK}" ${LINE}/>` +
        `<rect x="8" y="20" width="96" height="10" rx="5" fill="${WOOD_DARK}" ${LINE}/>`,
    },
  },

  // --- Barnstol (60×96): sidan = profilen med brickan framåt, bakifrån = ryggen
  barnstol: {
    sida: {
      viewBox: "0 0 56 96",
      art:
        shadow(28, 91, 21) +
        limb("M20 56 L12 86", WOOD_DARK, 4) +
        limb("M36 56 L44 86", WOOD_DARK, 4) +
        limb("M18 56 L8 88", WOOD, 4.5) +
        limb("M38 56 L48 88", WOOD, 4.5) +
        `<rect x="12" y="70" width="32" height="5" rx="2.5" fill="${WOOD}" ${LINE}/>` +
        `<rect x="9" y="8" width="11" height="44" rx="5.5" fill="#F7C948" ${LINE}/>` +
        `<rect x="10" y="48" width="32" height="9" rx="4" fill="#F2A93B" ${LINE}/>` +
        limb("M16 38 L42 38", "#F890B7", 3) +
        `<rect x="34" y="35" width="20" height="8" rx="4" fill="#F890B7" ${LINE}/>` +
        `<path d="M39 29 Q45 41 51 29 Z" fill="#7FC7E8" ${THIN}/>`,
    },
    bak: {
      viewBox: "0 0 60 96",
      art:
        shadow(30, 91, 22) +
        limb("M18 56 L9 88", WOOD_DARK, 4) +
        limb("M42 56 L51 88", WOOD_DARK, 4) +
        `<rect x="6" y="40" width="48" height="8" rx="4" fill="#F890B7" ${LINE}/>` +
        `<rect x="14" y="70" width="32" height="5" rx="2.5" fill="${WOOD}" ${LINE}/>` +
        `<rect x="13" y="48" width="34" height="9" rx="4" fill="#F2A93B" ${LINE}/>` +
        limb("M22 56 L18 86", WOOD, 4.5) +
        limb("M38 56 L42 86", WOOD, 4.5) +
        `<rect x="15" y="8" width="30" height="42" rx="11" fill="#F2A93B" ${LINE}/>` +
        `<path d="M21 16 L21 42 M39 16 L39 42" stroke="#F7C948" stroke-width="2.4" stroke-linecap="round"/>`,
    },
  },

  // --- Långbord (132×80): sidan = kortänden; bakifrån ser det ut som framifrån
  langbord: {
    sida: {
      viewBox: "0 0 56 80",
      art:
        shadow(28, 75, 22) +
        limb("M16 38 L16 68", WOOD_DARK, 4) +
        limb("M40 38 L40 68", WOOD_DARK, 4) +
        limb("M10 38 L8 72", WOOD, 5.5) +
        limb("M46 38 L48 72", WOOD, 5.5) +
        `<rect x="6" y="34" width="44" height="7" rx="2" fill="${WOOD_DARK}" ${LINE}/>` +
        `<rect x="2" y="26" width="52" height="10" rx="4" fill="${WOOD}" ${LINE}/>` +
        HOGDAGER("M8 30 H24") +
        `<rect x="31" y="21" width="7" height="5" rx="1.6" fill="#F2A93B" ${THIN}/>` +
        `<rect x="32.7" y="11" width="3.6" height="10" rx="1" fill="#fff" ${THIN}/>` +
        `<path d="M34.5 3 Q37.5 7.5 34.5 9 Q31.5 7.5 34.5 3 Z" fill="#F7C948" ${THIN}/>` +
        `<path d="M18 9 Q18 4 21 5 Q24 4 24 9 Q21 11 18 9 Z" fill="#F890B7" ${THIN}/>` +
        `<path d="M21 14 L21 10" stroke="#6FC66F" stroke-width="2.2" stroke-linecap="round"/>` +
        `<path d="M15 14 Q13 26 21 26 Q29 26 27 14 Z" fill="#7FC7E8" ${THIN}/>`,
    },
    bak: "spegel",
  },
};
