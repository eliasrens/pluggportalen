// ============================================================================
// Pluggporten – HANDRITADE BAKSIDOR: kläderna (#956, epic #953, uppdraget §7.2–7.3)
// ----------------------------------------------------------------------------
// Tre förebilder: kepsen, hjältemanteln och halsduken. Samma format som
// WEARABLES (art-wearables.js): tajt viewBox + `par` som slotens övriga plagg,
// så att plagget hamnar i samma slot-box som framifrån. Rita SOM DET SER UT
// BAKIFRÅN. Ett plagg utan rad här lånar framsidan spegelvänd (avatar-bak.js).
// ============================================================================

import { LINE, THIN } from "../art-style.js";

const ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948";

/** id → { viewBox, par, art } */
export const BAK_PLAGG = {
  // Kupolen utan skärm, med öppningen och spännbandet i nacken.
  keps: {
    viewBox: "0 0 60 36",
    par: "xMidYMax",
    art:
      // kepsens insida ovanför hjässan – annars ser man rakt igenom den
      `<path d="M20 29 Q19 17 30 17 Q41 17 40 29 Q30 22.5 20 29 Z" fill="${ROD_MORK}" stroke="none"/>` +
      `<path d="M9 29 Q7 5 30 5 Q53 5 51 29 Q46 31.5 41 32 Q41 17 30 17 Q19 17 19 32 Q14 31.5 9 29 Z" fill="${ROD}" ${LINE}/>` +
      `<path d="M30 5 L30 17 M20 8 Q14 16 14 30 M40 8 Q46 16 46 30" fill="none" ${THIN}/>` +
      `<path d="M18.5 29 Q30 31.5 41.5 29 L41.5 32.6 Q30 35 18.5 32.6 Z" fill="${ROD_MORK}" ${THIN}/>` +
      `<circle cx="30" cy="4.5" r="2.6" fill="${GUL}" ${THIN}/>`,
  },
  // Hela manteln syns: guldkragen runt nacken och tyget i mjuka veck.
  cape: {
    viewBox: "0 0 52 44",
    par: "xMidYMin",
    art:
      `<path d="M14 9 Q26 5 38 9 Q43 20 47 36 Q42 41 37 37.5 Q32 42.5 26 38.5 Q20 42.5 15 37.5 Q10 41 5 36 Q9 20 14 9 Z" fill="${ROD}" ${LINE}/>` +
      `<path d="M20 15 Q17 26 15.4 36 M32 15 Q35 26 36.6 36 M26 16 L26 37" fill="none" stroke="${ROD_MORK}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M12.5 7 Q26 12 39.5 7 Q42 11 39.5 14.5 Q26 20 12.5 14.5 Q10 11 12.5 7 Z" fill="${GUL}" ${LINE}/>`,
  },
  // Varvet runt halsen och den andra änden, som hänger ner på ryggen.
  halsduk: {
    viewBox: "0 0 48 42",
    par: "xMidYMin",
    art:
      `<path d="M13 15 L24 17 Q23 26 24 34 L15 35 Q11 26 13 15 Z" fill="${ROD}" ${LINE}/>` +
      `<path d="M16 35 L16 39 M19.5 34.6 L19.6 38.6 M23 34.2 L23.2 38.2" fill="none" ${THIN}/>` +
      `<path d="M5 4 Q24 11 43 4 Q46 10 43 14 Q24 22 5 14 Q2 10 5 4 Z" fill="${ROD}" ${LINE}/>` +
      `<path d="M10 9 Q24 14.5 38 9" fill="none" stroke="${ROD_MORK}" stroke-width="2.4" stroke-linecap="round"/>`,
  },
};

/** Hattar och halssaker som ser likadana ut bakifrån: framsidan duger, klart. */
export const SAMMA_BAK = new Set([
  "partyhatt", "krona", "vintermossa", "strahatt", "kockmossa", "vikinghjalm",
  "fjaderboa", "myst-blomkrans", "myst-stjarnkrona",
  "hw-monsterhorn", "jul-renhorn", "jul-oronmuffar", "jul-luciakrona",
]);
