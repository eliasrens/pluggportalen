// ============================================================================
// Prov (#741, spec §6.1): rättningens tangenter.
//   1 rätt · 2 delvis · 3 fel · + / − ±0,5 p (#764) · Tab nästa svar ·
//   Enter poäng/kommentar · N nästa fråga
// Laddas av prov-ratta-sida.js, som kopplar på och av lyssnaren.
// ============================================================================

import { TANGENT_RATT } from "./prov-rattning-logik.js";

/** Lyssnaren för keydown. `nasta()` går till nästa fråga och svarar true, eller false när det inte går. */
export function rattaTangenter({ vy, innehall, nasta }) {
  return (e) => {
    if (!vy.isConnected || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".provl-bakgrund")) return;
    const kort = e.target.closest?.(".provl-r-kort");
    const paKortet = kort && e.target === kort;
    if (e.key === "Tab" && paKortet) {
      const alla = [...innehall.querySelectorAll(".provl-r-kort")];
      const till = alla[alla.indexOf(kort) + (e.shiftKey ? -1 : 1)];
      if (till) {
        e.preventDefault();
        till.focus();
        till.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
      return;
    }
    if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (kort && e.key in TANGENT_RATT) {
      e.preventDefault();
      kort.__kort?.bedom(TANGENT_RATT[e.key]);
    } else if (kort && ["+", "-", "−"].includes(e.key)) {
      // #764: + och − ändrar poängen med 0,5.
      e.preventDefault();
      kort.__kort?.stega(e.key === "+" ? 1 : -1);
    } else if (paKortet && e.key === "Enter") {
      e.preventDefault();
      kort.querySelector(".provl-r-poang-falt:not(:disabled), .provl-r-kommentar-falt:not(:disabled)")?.focus();
    } else if ((e.key === "n" || e.key === "N") && nasta()) {
      e.preventDefault();
    }
  };
}
