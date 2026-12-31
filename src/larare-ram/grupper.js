// ============================================================================
// Pluggporten – lärarsidans vänstermeny: menygrupperna (#994)
// ----------------------------------------------------------------------------
// Varje grupp öppnas och stängs för sig, och vilka som är öppna sparas i
// webbläsaren. Första gången är Klassen och Undervisning öppna. Är lagringen
// spärrad eller innehållet trasigt gäller samma utgångsläge, och menyn fungerar
// ändå. Utan DOM, så att reglerna testas i node (test/larare-ram.test.js).
// ============================================================================

import { TEACHER_GROUPS } from "../teacher-shared.js";

export const NYCKEL = "pp:larare:menygrupper";
export const FORSTA = ["klassen", "undervisning"];
const FALLBARA = TEACHER_GROUPS.filter((g) => g.rubrik !== false).map((g) => g.key);

/** De sparade grupperna, eller null när inget går att använda. */
function las() {
  try {
    const v = JSON.parse(localStorage.getItem(NYCKEL));
    return Array.isArray(v) && v.every((k) => FALLBARA.includes(k)) ? v : null;
  } catch {
    return null;
  }
}

/** Laddades sidan om? Då är sidan man står på ingen ny sida, och en stängd grupp förblir stängd. */
const omladdad = () => globalThis.performance?.getEntriesByType?.("navigation")?.[0]?.type === "reload";

/** Menygruppernas läge. `arOmladdad` byts i testerna. */
export function skapaGrupper({ arOmladdad = omladdad } = {}) {
  const sparade = las();
  const oppna = new Set(sparade || FORSTA);
  let sida = null; // menyraden man står på

  const spara = () => {
    try {
      localStorage.setItem(NYCKEL, JSON.stringify([...oppna]));
    } catch { /* gäller ändå, till nästa omladdning */ }
  };
  return {
    arOppen: (grupp) => oppna.has(grupp),
    vaxla(grupp) {
      if (!oppna.delete(grupp)) oppna.add(grupp);
      spara();
      return oppna.has(grupp);
    },
    /** Sökningen ledde till en sida i gruppen: den öppnas även när man redan står där. */
    oppna(grupp) {
      if (!FALLBARA.includes(grupp) || oppna.has(grupp)) return;
      oppna.add(grupp);
      spara();
    },
    /** Man kom till en sida. Är den ny öppnas dess grupp; de andra ligger kvar. Svarar om sidan är ny. */
    kom(nySida, grupp) {
      if (nySida === sida) return false;
      const forst = sida === null;
      sida = nySida;
      if (!FALLBARA.includes(grupp) || oppna.has(grupp) || (forst && sparade && arOmladdad())) return true;
      oppna.add(grupp);
      spara();
      return true;
    },
  };
}
