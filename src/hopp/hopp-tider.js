// ============================================================================
// Havshoppet (#968): spelets tider i sekunder. Slingan (hopp-spel.js) byter läge
// efter dem och scenen animerar efter samma tal, så att bild och regler går i takt.
// ============================================================================

export const HOPP = 0.6;       // avstamp → landning
export const EFTER_RATT = 0.25; // landning → nästa fråga syns
export const FLYT_IN = 0.9;    // blocken flyter in. EFTER_RATT + FLYT_IN ≤ 1,5 (uppdraget §2)
export const VISA_SVAR = 2.5;  // plasket och den rätta lösningen
export const SLOJA = 0.3;      // bilden tonas bort, scenen ställs om, bilden tonas in
export const O_UPP = 0.6;      // ön efter tio rätt dyker upp
export const O_LANDAT = 0.3;   // figuren står på ön innan bilden tonas
