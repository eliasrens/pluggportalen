// ============================================================================
// Pluggporten – lärarsidan: elevens detaljer i statistiken (teacher-detalj.js)
// ----------------------------------------------------------------------------
// Statistikens tabeller bygger elevens detaljer som en ruta (.cx-modal). Har sidan en
// egen detaljyta (Klassen → Hur går det?, #995) visas samma innehåll där i stället.
// Laddas bara via statistikens moduler, aldrig i bootgrafen (#271).
// ============================================================================

import { lasTema } from "./larare-ui/tema.js";

let sidan = null;

/**
 * Sidan tar emot detaljerna: taEmot(id, el) lägger el i sin detaljyta. Svaret slutar ta emot.
 * @param {(id: string, el: HTMLElement) => void} taEmot
 */
export function taEmotDetaljer(taEmot) {
  sidan = taEmot;
  return () => { if (sidan === taEmot) sidan = null; };
}

/** Visa el i sidans detaljyta. Falskt när sidan inte har någon. */
export function iDetaljytan(id, el) {
  if (!sidan) return false;
  sidan(id, el);
  return true;
}

/**
 * Visa detaljrutan för en elev: i sidans detaljyta (då utan ram, rubrik och Stäng, som finns där),
 * annars ovanpå sidan. Rutan stängs med ✕, Esc, ett klick utanför och när adressen byts (#463).
 * @returns {{close: () => void}}
 */
export function visaDetalj(ruta, student) {
  const topp = ruta.querySelector(".cx-modal-head"), stangKnapp = ruta.querySelector(".cx-modal-close");
  if (sidan) {
    ruta.classList.remove("cx-modal-overlay", "teacher-dark");
    for (const a of ["role", "aria-modal", "aria-label"]) ruta.removeAttribute(a);
    topp.replaceWith(topp.querySelector(".cx-modal-sub"));
    stangKnapp.remove();
    sidan(student.id, ruta);
    return { close: () => ruta.remove() };
  }
  const close = () => {
    ruta.remove();
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", close);
  };
  const onKey = (e) => e.key === "Escape" && close();
  stangKnapp.addEventListener("click", close);
  ruta.addEventListener("click", (e) => e.target === ruta && close());
  document.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", close);
  ruta.classList.add("larare-ui");
  ruta.dataset.tema = lasTema();
  document.body.appendChild(ruta);
  stangKnapp.focus();
  return { close };
}
