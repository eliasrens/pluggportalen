// ============================================================================
// Ramen som visas i helskärm: helskarmsram.js  (#960, utbruten ur äventyren i #966)
// ----------------------------------------------------------------------------
// Allt under spelet ligger inuti den: startskärmen, spelytan
// (3D eller 2D), frågerutan, bytestexten och resultatet. Spelet ritar om i
// `mount`, men ramen och knappen ligger kvar. Därför överlever helskärmen bytet
// 3D → 2D och omspel. Lämnar eleven sidan (hashchange) avslutas den, eller med `stada`.
//
// Laddas bara av lata moduler, aldrig av bootgrafen. Logiken för själva helskärmen ligger
// i src/helskarm.js och utseendet i games.css (.adv-ram).
// ============================================================================

import { createFullscreenButton, goUt, helskarmElement, lyssna } from "./helskarm.js";

export const HELSKARM_KLASS = "adv-helskarm-pa";

/**
 * Lägg ramen i `plats`.
 * @param {HTMLElement} plats
 * @returns {{el:HTMLElement, mount:HTMLElement, stada:() => void}}  el = helskärmselementet (lägg frågerutorna här),
 *   mount = där spelet ritar, stada = avsluta helskärmen när spelet stängs utan att sidan byts.
 *   Saknar webbläsaren helskärm finns ramen men ingen knapp.
 */
export function skapaHelskarmsram(plats) {
  const el = document.createElement("div");
  el.className = "adv-ram";
  const mount = document.createElement("div");
  mount.className = "adv-ram-spel";
  const knapp = createFullscreenButton(el, { cls: "adv-helskarm" });
  if (knapp) el.append(knapp.el);
  el.append(mount);
  plats.replaceChildren(el);
  if (!knapp) return { el, mount, stada() {} };

  // Mellanslag och Enter på knappen gäller knappen, inte kristallen. Efteråt släpper den
  // fokus, så att nästa tryck går till spelet igen.
  knapp.el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") e.stopPropagation();
  });
  knapp.el.addEventListener("click", () => knapp.el.blur());

  // Esc lämnar bara helskärmen. De flesta webbläsare skickar inte trycket till sidan, men
  // gör de det ska en öppen fråga ligga kvar (window i capture-fas går före frågerutan).
  const paEsc = (e) => {
    if (e.key !== "Escape" || helskarmElement() !== el) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    goUt();
  };
  const slutaLyssna = lyssna(() => el.classList.toggle(HELSKARM_KLASS, helskarmElement() === el));
  const stada = () => {
    window.removeEventListener("hashchange", stada);
    window.removeEventListener("keydown", paEsc, true);
    slutaLyssna();
    knapp.destroy(); // lämnar också helskärmen
  };
  window.addEventListener("keydown", paEsc, true);
  window.addEventListener("hashchange", stada);
  return { el, mount, stada };
}
