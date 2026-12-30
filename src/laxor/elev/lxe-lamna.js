// ============================================================================
// Läxor (#969): det sista som sparas före en utloggning.
//
//   innanUtloggning(fn) → () => void   fn() → Promise. Returnerar avregistrering.
//
// Efter utloggningen nekas elevens skrivningar. Därför väntar logga ut-knappen i
// ui.js på window.__ppLaxorLamna (högst MAX_MS), samma mönster som Schack. Här
// registrerar sig sparningen (lxe-tabell-spara.js) och mynten (lxe-mynt.js).
// ============================================================================

const MAX_MS = 1500;
const sista = new Set();

export function innanUtloggning(fn) {
  sista.add(fn);
  return () => sista.delete(fn);
}

window.__ppLaxorLamna = () => Promise.race([
  Promise.allSettled([...sista].map((fn) => fn())),
  new Promise((klar) => setTimeout(klar, MAX_MS)),
]);
