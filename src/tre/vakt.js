// ============================================================================
// Nivåvakten för 3D-spelen: vakt.js  (#959, utbruten ur Gruvan i #966)
// ----------------------------------------------------------------------------
// Håller koll på om datorn klarar 3D:
//   • under 24 bilder/s i 3 sekunder → nivån sänks ett steg
//   • under 15 på Låg               → spelets 2D-reserv, och fliken minns det
//   • WebGL tappas                  → 2D-reserven
// Orkar datorn mer än så höjs skärpan (skarpa.js, #976). Först när dagens upplösning inte räcker
// gäller stegen ovan: mätningen vilar medan bilden är höjd och börjar om när den är tillbaka.
// Bilderna räknas inte medan en fråga är öppen eller fliken är dold. När helskärmen slås av
// eller på, eller fönstret ändrar storlek, börjar mätningen om efter en lugn stund (#960):
// långsamma sekunder från före eller under bytet säger inget om den nya storleken.
// ============================================================================

import { skapaNivavakt, sparaNiva } from "./niva.js";
import { lyssna } from "../helskarm.js";
import { lager, markeraLangsam } from "./val.js";

const LUGN_MS = 1500; // efter ett storleksbyte
const HINNER_MS = 4500; // så lång tid behöver mätningen för att hinna sänka nivån
const UPPSKOV_MS = 10000; // så länge i sträck får fönstrets storlek skjuta upp mätningen

/**
 * @param {object} o
 * @param {HTMLCanvasElement} o.canvas
 * @param {number} o.niva                nivån från start
 * @param {(n:number)=>void} o.satNiva   scenen byter nivå
 * @param {object} o.skarpa              spelets skärpa (skapaSkarpa)
 * @param {() => void} o.satSkarpa       faktorn är ändrad: ställ om duken och rita om direkt
 * @param {() => void} o.tillReserv      byt till 2D-reserven
 * @param {string} o.nivaNyckel          spelets egna nycklar i sessionStorage: den sänkta nivån …
 * @param {string} o.langsamNyckel       … och att datorn var för långsam (samma som till skapaVal)
 */
export function skapaVakt({ canvas, niva, satNiva, skarpa, satSkarpa, tillReserv, nivaNyckel, langsamNyckel }) {
  let matning = null;
  let vilade = false; // mätningen börjar om efter en paus
  let varHojd = false; // skärpan var höjd i förra bildrutan
  const tappad = () => {
    skarpa.tappad();
    tillReserv();
  };
  const synlighet = () => { vilade = true; };
  let byte = null; // "helskarm" | "fonster": sedan förra bildrutan
  let omstart = false;
  let lugnTill = -Infinity;
  let uppskovFran = 0;
  const nyStorlek = (typ) => {
    byte = typ;
    if (skarpa.avbryt()) satSkarpa(); // direkt, också med en fråga öppen
  };
  const nyttFonster = () => nyStorlek(byte || "fonster");
  const slutaLyssna = lyssna(() => nyStorlek("helskarm"));
  window.addEventListener("resize", nyttFonster);
  // Laddas sidan om mitt i en höjning är det ingen krasch (#980).
  window.addEventListener("pagehide", skarpa.stada);

  /** Sant medan bilden lugnar sig efter ett storleksbyte. Sedan börjar en helt ny mätning. */
  function lugnarSig(nu) {
    if (byte) {
      if (nu > lugnTill + HINNER_MS) uppskovFran = nu;
      // Ett fönster som ändras hela tiden får inte stänga av vakten.
      if (byte === "helskarm" || nu - uppskovFran < UPPSKOV_MS) {
        lugnTill = nu + LUGN_MS;
        omstart = true;
      }
      byte = null;
    }
    if (nu < lugnTill) return true;
    if (omstart) {
      matning = skapaNivavakt({ niva: matning ? matning.niva() : niva, nu });
      skarpa.borjaOm(nu, 0);
      omstart = vilade = varHojd = false;
      return true;
    }
    return false;
  }

  canvas.addEventListener("webglcontextlost", tappad);
  document.addEventListener("visibilitychange", synlighet);
  return {
    /** Efter varje ritad bild. nu = rAF-tiden i ms, vila = en fråga är öppen, lugnt = skärpan får höjas nu. */
    bildruta(nu, vila, lugnt = true) {
      if (vila) {
        vilade = true;
        return;
      }
      if (lugnarSig(nu)) return;
      if (!matning) matning = skapaNivavakt({ niva, nu });
      else if (vilade) matning.satt(matning.niva(), nu); // en lugn sekund, sedan mäts det igen
      if (vilade) skarpa.borjaOm(nu);
      vilade = false;
      const hojd = skarpa.arHojd();
      if (varHojd && !hojd) matning.satt(matning.niva(), nu + 1000); // en lugn sekund, sedan tre att gå på
      varHojd = hojd;
      const h = hojd ? null : matning.bildruta(nu);
      if (!h) {
        if (skarpa.bildruta(nu, lugnt)) satSkarpa();
        return;
      }
      if (h.typ === "sankt") {
        satNiva(h.niva);
        sparaNiva(lager("sessionStorage"), nivaNyckel, h.niva);
      } else {
        markeraLangsam(langsamNyckel);
        tillReserv();
      }
    },
    stada() {
      skarpa.stada();
      canvas.removeEventListener("webglcontextlost", tappad);
      document.removeEventListener("visibilitychange", synlighet);
      window.removeEventListener("resize", nyttFonster);
      window.removeEventListener("pagehide", skarpa.stada);
      slutaLyssna();
    },
  };
}
