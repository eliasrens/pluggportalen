// ============================================================================
// Läxor (#937, spec §2) – bilagetypen "lank": en adress + valfri rubrik.
// Eleven ser ett stort kort som öppnar länken i ny flik. Bara https: – inga
// javascript:-, data:- eller http:-adresser.
//   { url, rubrik }
// ============================================================================

import { GRANS, arText, resultat, tecken, trimmad, valfriText } from "./delat.js";

/** Är adressen en giltig https-adress med ett värdnamn? */
export function arHttps(url) {
  if (typeof url !== "string" || /\s/.test(url.trim()) || !/^https:\/\//i.test(url.trim())) return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" && u.hostname.length > 0 && !u.username && !u.password;
  } catch {
    return false;
  }
}

export default {
  id: "lank",
  namn: "Länk",
  ikon: "🔗",
  beskrivning: "En adress till en webbsida som eleven öppnar i en ny flik.",

  validera(b) {
    const fel = [];
    const url = trimmad(b.url);
    if (!arText(url)) fel.push('adressen ("url") saknas');
    else if (tecken(url) > GRANS.url) fel.push(`adressen är för lång (högst ${GRANS.url} tecken)`);
    else if (!arHttps(url)) fel.push("adressen måste börja med https://");
    const rubrik = valfriText(b.rubrik, GRANS.rubrik, "rubriken", fel);
    return resultat(fel, [], { url, rubrik });
  },
};
