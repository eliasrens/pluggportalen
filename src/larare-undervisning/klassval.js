// ============================================================================
// Pluggporten – klassen i menyn är förvald i formulär med flera klasser (#996)
// ----------------------------------------------------------------------------
// Live (Ny match) och Mattematchen har kryssrutor för klasserna. Laddas med sidorna,
// aldrig i bootgrafen (#271).
// ============================================================================

import { onKlass } from "../teacher-classes-store.js";

/**
 * Klassen i menyn är förvald i formuläret (rutorna name="klass"). Byts den i menyn byts den
 * här också, så länge läraren inte har kryssat i andra klasser själv. Svarar med en funktion
 * som slutar följa; det sker av sig självt vid nästa byte när formuläret är borta.
 */
export function foljKlassen(host, startKlass) {
  let forvald = null;
  const valj = (id) => {
    const rutor = [...host.querySelectorAll('input[name="klass"]')];
    const ny = rutor.find((r) => r.value === id);
    if (!ny || rutor.some((r) => r.checked && r.value !== forvald)) return;
    for (const r of rutor) r.checked = r === ny;
    forvald = id;
    ny.dispatchEvent(new Event("change", { bubbles: true }));
  };
  valj(startKlass);
  const sluta = onKlass((id) => (host.isConnected ? valj(id) : sluta()));
  return sluta;
}
