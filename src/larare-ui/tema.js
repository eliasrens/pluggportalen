// ============================================================================
// Pluggporten – lärarsidans läge: mörkt eller ljust (#994)
// ----------------------------------------------------------------------------
// Valet sparas i webbläsaren och kan läsas av alla lärarsidor. Mörkt är standard.
// Det visas i profilmenyn först när alla sidor klarar ljust läge (epic #985 H).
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
