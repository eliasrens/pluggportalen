// ============================================================================
// Matchdagen: måtten på elevens avatar ovanför kaptenen (#981)
// ----------------------------------------------------------------------------
// Bilden har luft runt figuren, för hattar sticker upp ovanför dess ruta. Planerna
// (3D och 2D) gör skylten lika mycket större, så att figuren behåller storlek och plats.
// ============================================================================

export const FIGUR_B = 128, FIGUR_H = 154, LUFT = 12; // px
export const DUK_B = FIGUR_B + 2 * LUFT, DUK_H = FIGUR_H + 2 * LUFT;
/** Så många gånger bredare och högre än figuren är bilden. */
export const SKALA_B = DUK_B / FIGUR_B, SKALA_H = DUK_H / FIGUR_H;
