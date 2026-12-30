// ============================================================================
// Spelet fyller hela ytan bredvid sidomenyn: spelyta.js  (#974)
// ----------------------------------------------------------------------------
//   const sluta = foljSpelyta(plats);
//
// Medan en spelyta (.adventure-stage) finns i `plats` har body klassen spel-lage och
// `plats` klassen spelyta. Då fyller `plats` hela innehållsytan, kant i kant. Spelet säger
// aldrig till själv: klasserna följer med vad som visas. Startskärmen, laddningen och
// resultatet har ingen spelyta och ser ut som vanligt, och vid omspel fylls ytan igen.
// Lämnas sidan (hashchange, eller `plats` tas bort) är det slut.
//
// Utseendet, och hur ett annat spel kopplar på sig: src/styles/64-spelyta.css.
// Laddas bara av lata moduler, aldrig av bootgrafen (#271).
// ============================================================================

export const SPEL_LAGE = "spel-lage";
const PLATS_KLASS = "spelyta";

let slutaForra = null; // ett spel i taget: nästa tar över även om det förra glömde att sluta

/**
 * @param {HTMLElement} plats  elementet som spelet ritas i. Allt i det ligger på spelytan.
 * @returns {() => void}  sluta i förtid. Behövs inte när sidan byts eller `plats` tas bort.
 */
export function foljSpelyta(plats) {
  slutaForra?.();
  const satt = (pa) => {
    document.body.classList.toggle(SPEL_LAGE, pa);
    plats.classList.toggle(PLATS_KLASS, pa);
  };
  const folj = () => satt(!!plats.querySelector(".adventure-stage"));
  const vakt = new MutationObserver(() => (plats.isConnected ? folj() : sluta()));
  function sluta() {
    if (slutaForra !== sluta) return; // redan slut: rör inte nästa spels klass
    slutaForra = null;
    vakt.disconnect();
    window.removeEventListener("hashchange", sluta);
    satt(false);
  }
  slutaForra = sluta;
  // Hela sidan, inte bara `plats`: då märks det också när något runt omkring byts ut.
  vakt.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", sluta);
  folj();
  return sluta;
}
