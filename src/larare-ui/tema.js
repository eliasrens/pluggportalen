// ============================================================================
// Pluggporten – lärarsidans läge: mörkt eller ljust (#994, #999)
// ----------------------------------------------------------------------------
// Läraren väljer i profilmenyn (larare-ram/profil.js). Valet sparas i webbläsaren,
// inte på kontot: det gäller skärmen man sitter vid. Mörkt är standard.
// Bara .larare-ui följer läget. Elevsidan, projektorvyerna och "Förhandsvisa som
// elev" ligger utanför och ändras aldrig.
// ============================================================================

const NYCKEL = "pp:larare:tema";
let valt = null; // gäller även när lagringen är spärrad

/** "mork" eller "ljus". */
export function lasTema() {
  if (valt) return valt;
  try {
    return localStorage.getItem(NYCKEL) === "ljus" ? "ljus" : "mork";
  } catch {
    return "mork";
  }
}

export function sparaTema(tema) {
  valt = tema === "ljus" ? "ljus" : "mork";
  try {
    localStorage.setItem(NYCKEL, valt);
  } catch { /* gäller ändå, till nästa omladdning */ }
}

/** Spara läget och byt på allt som visas nu. Det som ritas senare läser lasTema(). */
export function bytTema(tema) {
  sparaTema(tema);
  for (const e of document.querySelectorAll(".larare-ui")) e.setAttribute("data-tema", valt);
}
