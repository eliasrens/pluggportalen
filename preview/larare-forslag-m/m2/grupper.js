// ============================================================================
// Skiss M2 – Detaljer vid behov (issue 1007): menygrupperna. Var och en öppnas och
// stängs för sig, och vilka som är öppna sparas i webbläsaren. Är lagringen spärrad
// eller innehållet trasigt gäller utgångsläget, och menyn fungerar som vanligt.
// ============================================================================

import { GRUPPER } from "../../larare-forslag/sidor.js";

const NYCKEL = "larare-forslag-m2-grupper", FORSTA = ["klassen", "undervisning"];
const FALLBARA = GRUPPER.filter((g) => g.namn).map((g) => g.id);

/** De sparade grupperna, eller null om inget går att använda. */
function las() {
  try {
    const v = JSON.parse(localStorage.getItem(NYCKEL));
    return Array.isArray(v) && v.every((id) => FALLBARA.includes(id)) ? v : null;
  } catch { return null; }
}
function spara() {
  try { localStorage.setItem(NYCKEL, JSON.stringify([...oppna])); } catch { /* gäller ändå, till nästa omladdning */ }
}
/** Laddades sidan om? Ligger skissen i skalet är det skalet som laddas om. */
function omladdad() {
  let w = window;
  try { if (top.performance) w = top; } catch { /* i en ram på en annan adress */ }
  return w.performance.getEntriesByType("navigation")[0]?.type === "reload";
}

const sparade = las();
export const oppna = new Set(sparade ?? FORSTA);

export function vaxla(id) {
  if (!oppna.delete(id)) oppna.add(id);
  spara();
}
/** Öppnar gruppen för sidan man kommer till. Hem hör inte till någon grupp. */
export function oppnaFor(id) {
  if (!FALLBARA.includes(id) || oppna.has(id)) return;
  oppna.add(id);
  spara();
}
/** En omladdning är inget sidbyte: gruppen man stängde på sidan ska fortsätta vara stängd. */
export function aterstall() {
  if (!sparade || !omladdad()) return;
  oppna.clear();
  sparade.forEach((id) => oppna.add(id));
  spara();
}
