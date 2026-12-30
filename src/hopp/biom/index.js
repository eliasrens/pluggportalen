// ============================================================================
// Havshoppet (#968): biomen i den ordning man kommer till dem. Ett nytt biom är en
// ny fil och en rad här. Efter det sista börjar nästa varv med det första igen.
//
// ETT BIOM ÄR BARA DATA. Reglerna och rörelsen är gemensamma, och hur mycket blocken
// glider följer av platsen i listan (hopp-rorelse.js).
//   id, namn         namnet står i spelet
//   himmel, vatten   färger, också för 2D-reserven. vag = vågstrecken, "#rrggbb"
//   ljus             valfritt: { himmel, vatten, styrka, sol, solstyrka }, annars dagsljus
//   plask            { farg, toner }  plaskets färg och ljud (fx.js)
//   block(T)         delar till slaIhop (tre/geometri.js). Ryms i 2 × 1,6 (BLOCK_BREDD ×
//                    BLOCK_DJUP) med ovansidan på 0,1
//   rorlig           valfritt: { delar(T), led, axel, vinkel }  en del av blocket som vrids
//                    runt leden när eleven står på det (radianer)
//   dyk              valfritt: så mycket lutar blocket när det har sjunkit (radianer)
//   o(T)             startplattformen och ön efter tio rätt, ryms i 6 × 3,4 med ovansidan på 0,1.
//                    Flaggan står i (−1,5, −0,2)
//   dekor(T)         står långt bort, försvinner på nivå Låg. [x, z] räknas från kamerans mål
//   platt            samma sak som SVG-kod för 2D-reserven, i samma mått (svgAv i former.js):
//                    { block, o, dekor, rorlig?: { svg, led, vinkel } }. dekor: y = 0 är horisonten
// ============================================================================

import { ishavet } from "./ishavet.js";
import { skoldpaddslagunen } from "./skoldpaddslagunen.js";
import { nackrosdammen } from "./nackrosdammen.js";

export const BIOM = [ishavet, skoldpaddslagunen, nackrosdammen];
