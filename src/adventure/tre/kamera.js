// ============================================================================
// Pluggporten – äventyret i 3D: kamera.js  (#958)
// ----------------------------------------------------------------------------
// Kameran som följer mjukt bakom figuren (uppdragets §5). Ren matte i 3D-enheter.
// Den SVÄNGER runt figuren i en båge i stället för att glida rakt mot sin nya plats:
// annars hade den farit genom figuren när fingret vänt den om. Ingen gungning.
//
// Vinklar: radianer i världen, 0 = höger (öster), växer medurs sett uppifrån –
// samma som kompassen och kartan. `yaw` = hållet kameran tittar åt, alltså "framåt".
// ============================================================================

import { vinkelDiff } from "../../tre/vinkel.js";

export const BAKOM = 4.2;
export const UPP = 4.4;
const BLICKHOJD = 0.9;

const FOLJ_TAKT = 9; // hur snabbt kameran hinner ikapp figurens plats (per sekund)
const SVANG_TAKT = 5; // … och figurens riktning
const MAX_SVANG = 4.2; // rad/s: vid en helomvändning syns ansiktet en kort stund
const PEK_SVANG = 1.7; // rad/s när fingret pekar rakt åt sidan

/**
 * @param {object} [o]  måtten är Gruvans från början
 * @param {number} [o.bakom], [o.upp]  kamerans plats räknat från figuren
 * @param {number} [o.blick], [o.fram] blickpunktens höjd, och hur långt framför figuren den är
 * @param {number} [o.svang]         hur snabbt kameran hinner ikapp figurens riktning (per sekund)
 * @param {boolean} [o.lugnt]          prefers-reduced-motion: kameran hoppar i stället för att glida
 */
export function skapaFoljKamera({ bakom = BAKOM, upp = UPP, blick = BLICKHOJD, fram = 0, svang = SVANG_TAKT, lugnt = false } = {}) {
  let x = 0, z = 0, yaw = 0, satt = false;
  return {
    get yaw() { return yaw; },
    /**
     * Ett tidssteg. Första gången ställs kameran direkt på plats.
     * @param {{x:number,z:number}} p  figurens plats
     * @param {number} riktning        figurens riktning
     * @param {boolean} pekar          eleven håller fingret på skärmen. Riktningen räknas då
     *   från kameran, så kameran svänger efter hur mycket fingret pekar åt SIDAN. Rakt ner
     *   svänger den inte alls – annars hade den snurrat så länge fingret hölls kvar.
     * @returns {{x:number,y:number,z:number,mal:{x:number,y:number,z:number}}} kamerans plats och blickpunkt
     */
    folj(p, riktning, dt, pekar = false) {
      if (!satt) {
        satt = true;
        x = p.x; z = p.z; yaw = riktning;
      }
      const f = lugnt ? 1 : 1 - Math.exp(-FOLJ_TAKT * dt);
      x += (p.x - x) * f;
      z += (p.z - z) * f;
      const kvar = vinkelDiff(riktning, yaw);
      const steg = pekar ? Math.sin(kvar) * PEK_SVANG * dt : kvar * (1 - Math.exp(-svang * dt));
      yaw += lugnt && !pekar ? kvar : Math.max(-MAX_SVANG * dt, Math.min(MAX_SVANG * dt, steg));
      return {
        x: x - Math.cos(yaw) * bakom, y: upp, z: z - Math.sin(yaw) * bakom,
        mal: { x: x + Math.cos(yaw) * fram, y: blick, z: z + Math.sin(yaw) * fram },
      };
    },
  };
}

/** Världsvinkel → vinkel på skärmen för kompasspilen (upp = framåt, bort från kameran).
 *  `forra` = pilens förra vinkel: svaret ligger inom ett halvt varv från den, så att
 *  pilens mjuka CSS-rotation aldrig tar en omväg runt hela varvet. */
export function kompassVinkel(varldsVinkel, yaw, forra = 0) {
  return forra + vinkelDiff(varldsVinkel - yaw - Math.PI / 2, forra);
}
