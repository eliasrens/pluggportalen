// ============================================================================
// Läxor (#937, spec §2) – bilagetypen "text": lärarens instruktion med enkel
// formatering (fetstil, listor – visas som text-format.js gör, i C).
//   { text }
// ============================================================================

import { GRANS, arText, resultat, tecken } from "./delat.js";

export default {
  id: "text",
  namn: "Text",
  ikon: "📝",
  beskrivning: "En kort instruktion till eleven, t.ex. \"Läs sidorna och svara på frågorna\".",

  validera(b) {
    const fel = [];
    // Radbrytningar och inledande mellanslag (listor) behålls – bara ytterkanterna trimmas.
    const text = typeof b.text === "string" ? b.text.replace(/^\s*\n|\s+$/g, "") : "";
    if (!arText(text)) fel.push('texten ("text") saknas eller är tom');
    else if (tecken(text) > GRANS.text) fel.push(`texten är för lång (högst ${GRANS.text} tecken)`);
    return resultat(fel, [], { text });
  },
};
