// ============================================================================
// Pluggporten – äventyret i 3D: vakt.js  (#959)
// ----------------------------------------------------------------------------
// Håller koll på om datorn klarar 3D (uppdragets §6):
//   • under 24 bilder/s i 3 sekunder → nivån sänks ett steg
//   • under 15 på Låg               → vanliga kartan, och fliken minns det
//   • WebGL tappas                  → vanliga kartan
// Bilderna räknas inte medan en fråga är öppen eller fliken är dold.
// ============================================================================

import { skapaNivavakt, sparaNiva } from "../../tre/niva.js";
import { NIVA_NYCKEL, lager, markeraLangsam } from "../val.js";

/**
 * @param {object} o
 * @param {HTMLCanvasElement} o.canvas
 * @param {number} o.niva                nivån från start
 * @param {(n:number)=>void} o.satNiva   scenen byter nivå
 * @param {() => void} o.tillReserv      byt till vanliga kartan
 */
export function skapaVakt({ canvas, niva, satNiva, tillReserv }) {
  let matning = null;
  let vilade = false; // mätningen börjar om efter en paus
  const tappad = () => tillReserv();
  const synlighet = () => { vilade = true; };
  canvas.addEventListener("webglcontextlost", tappad);
  document.addEventListener("visibilitychange", synlighet);
  return {
    /** Efter varje ritad bild. nu = rAF-tiden i ms, vila = en fråga är öppen. */
    bildruta(nu, vila) {
      if (vila) {
        vilade = true;
        return;
      }
      if (!matning) matning = skapaNivavakt({ niva, nu });
      else if (vilade) matning.satt(matning.niva(), nu); // en lugn sekund, sedan mäts det igen
      vilade = false;
      const h = matning.bildruta(nu);
      if (!h) return;
      if (h.typ === "sankt") {
        satNiva(h.niva);
        sparaNiva(lager("sessionStorage"), NIVA_NYCKEL, h.niva);
      } else {
        markeraLangsam();
        tillReserv();
      }
    },
    stada() {
      canvas.removeEventListener("webglcontextlost", tappad);
      document.removeEventListener("visibilitychange", synlighet);
    },
  };
}
