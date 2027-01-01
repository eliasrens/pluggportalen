// ============================================================================
// Pluggporten – lärarsidans vänstermeny: spara klart före utloggningen (#994)
// ----------------------------------------------------------------------------
// En utloggad lärare får inte skriva, så det sista som sparas (poäng och
// kommentarer i rättningen) måste hinna fram först. Sidan ombeds spara, och
// utloggningen väntar tills databasen har svarat, men högst TAK_MS: utan nät ska
// det ändå gå att logga ut. Utan DOM (test/larare-ram.test.js).
// ============================================================================

export const TAK_MS = 3_000;

/**
 * @param {{ spara: () => void, vantaPaSkrivningar: () => Promise<void>, tak?: number }} o
 *   spara = be sidan spara direkt; vantaPaSkrivningar = klar när allt som är på väg har kommit fram
 * @returns {Promise<boolean>} hann allt fram?
 */
export async function sparaKlart({ spara, vantaPaSkrivningar, tak = TAK_MS }) {
  let ur, allt = false;
  const klart = (async () => {
    spara();
    // Två varv: pågår redan en sparning startar sidan nästa först när den är klar.
    for (let varv = 0; varv < 2; varv++) {
      await new Promise((r) => setTimeout(r, 0));
      await vantaPaSkrivningar();
    }
    allt = true;
  })().catch((err) => console.warn("Utloggningen: det sista kunde inte sparas", err));
  await Promise.race([klart, new Promise((r) => { ur = setTimeout(r, tak); })]);
  clearTimeout(ur);
  return allt;
}
