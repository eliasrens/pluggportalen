// ============================================================================
// Så skarp får 3D-bilden bli: skarpa-tak.js  (#976, #980, utbruten ur skarpa.js)
// ----------------------------------------------------------------------------
//   skarpast(täthet, area)  faktorn för full skärpa: en bildpunkt per bildpunkt på skärmen
//   finast(täthet, area)    faktorn för FINARE: fler än så, som webbläsaren förminskar till jämna kanter
// area = ytans storlek i CSS-bildpunkter i kvadrat.
// ============================================================================

const TAK_FAKTOR = 2;
const TAK_PUNKTER = 4e6;        // över en bildpunkt per CSS-bildpunkt: minnet
const FINAST = 2;               // gånger skärmens täthet
export const FIN_MINST = 1.45;  // under det syns skillnaden knappt, och vid 1,39 blev kanterna hackigare

/** Den skarpaste faktorn som är någon idé: skärmens egen täthet, med ett tak för minnet. */
export function skarpast(devicePixelRatio, area) {
  const skarm = Math.min(TAK_FAKTOR, devicePixelRatio || 1);
  return skarm <= 1 ? skarm : Math.max(1, Math.min(skarm, Math.sqrt(TAK_PUNKTER / area)));
}

/** Faktorn för FINARE, eller skärmens egen när det inte är någon idé: skärmen är redan tät, eller ytan för stor. */
export function finast(devicePixelRatio, area) {
  const skarp = skarpast(devicePixelRatio, area);
  const fin = Math.min(TAK_FAKTOR, FINAST * skarp, Math.sqrt(TAK_PUNKTER / area));
  return fin < FIN_MINST * skarp ? skarp : fin;
}
