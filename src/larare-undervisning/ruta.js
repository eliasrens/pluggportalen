// ============================================================================
// Pluggporten – en ruta över sidan, i lärarsidans utseende (#740, #996)
// ----------------------------------------------------------------------------
// Används när ett val har flera fält eller följder: Kör i klass, Öppna och Stäng ett
// prov, Omprov. Aldrig confirm(). Kräver former.css (.uv-ruta), som sidan laddar.
// ============================================================================

import { el, esc } from "../teacher-shared.js";
import { temaAttribut } from "./vy.js";

/** `html` är rutans innehåll. Returnerar { box, stang }. Esc, klick utanför, [data-avbryt] och ett sidbyte stänger. */
export function ruta(html, { etikett }) {
  const bakgrund = el(`<div class="provl-bakgrund larare-ui uv-ruta" ${temaAttribut()}><div class="provl-ruta uv-rutinnehall uv-form teacher-dark" role="dialog" aria-modal="true" aria-label="${esc(etikett)}">${html}</div></div>`);
  const box = bakgrund.firstElementChild;
  const fore = document.activeElement;
  const stang = () => {
    bakgrund.remove();
    document.removeEventListener("keydown", tangent, true);
    window.removeEventListener("hashchange", stang);
    fore?.focus?.();
  };
  // Först av alla: Esc stänger rutan, inte detaljytan under den.
  const tangent = (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    stang();
  };
  document.addEventListener("keydown", tangent, true);
  window.addEventListener("hashchange", stang); // rutan följer inte med till en annan sida
  bakgrund.addEventListener("click", (e) => { if (e.target === bakgrund) stang(); });
  box.querySelectorAll("[data-avbryt]").forEach((b) => b.addEventListener("click", stang));
  document.body.append(bakgrund);
  (box.querySelector("[autofocus]") || box.querySelector("select, input, button"))?.focus();
  return { box, stang };
}
