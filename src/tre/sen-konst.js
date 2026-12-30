// ============================================================================
// Bilden av en figur vars konst laddas för sig (#981)
// ----------------------------------------------------------------------------
// Säsongernas figurer och kläder (Halloween, Jul) hämtas med import(). I ett dokument
// byter avatars.js ut platshållaren när de kommit, men en canvas måste ritas om. Filen
// kan dröja, gå fel eller aldrig svara, så inget spel väntar på den:
//   figuren saknas   → inget ritas (spelets egen platshållare syns) förrän den finns
//   ett plagg saknas → figuren ritas genast utan det, och en gång till när det finns
// En figur som inte behöver någon sådan konst ritas en gång, utan att ladda något.
// ============================================================================

import { avatarKonstKlar, avatarMarkup } from "../avatars.js";

const FIGUR_SAKNAS = /data-av-vantar/, SAKNAS = /data-av-vantar|af-kostym-vantar/; // platshållarna i avatars.js
const TITTA_MS = 60000; // så länge räcker det att just den här figurens konst har kommit

const paus = (ms) => new Promise((los) => setTimeout(los, ms));

/**
 * @param {{avatarId:string, avatarItems:string[]}} figur
 * @param {() => Promise<void>} rita  ritar figuren med den konst som finns
 * @param {() => boolean} [galler]  false = en nyare bild har tagit över, sluta
 */
export async function ritaNarKonstenFinns({ avatarId, avatarItems }, rita, galler = () => true) {
  let ritad = null;
  /** Ritar om något nytt har kommit. Svarar true när inget saknas. */
  const titta = async () => {
    const markup = avatarMarkup(avatarId, avatarItems);
    if (markup !== ritad && !FIGUR_SAKNAS.test(markup)) {
      ritad = markup;
      await rita();
    }
    return !SAKNAS.test(markup);
  };
  if (await titta()) return;
  let svarat = false;
  const alla = avatarKonstKlar().then(() => { svarat = true; });
  // En samlings fil kan ha kommit fast en annan aldrig svarar: titta efter den, inte bara efter alla.
  for (let gatt = 0, steg = 50; gatt < TITTA_MS && !svarat; gatt += steg, steg = Math.min(steg * 1.5, 1000)) {
    await Promise.race([alla, paus(steg)]);
    if (!galler() || await titta()) return;
  }
  await alla;
  if (galler()) await titta();
}
