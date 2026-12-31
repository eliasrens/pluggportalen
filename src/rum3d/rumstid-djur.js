// ============================================================================
// Rumstid (#1022): hästen, kon och grisen får mat och ger sin gåva också när tiden är slut. De tappar trivsel utan mat.
// De andra djuren förlorar inget på att vänta. Syns gården matas de där i stället, och den kostar ingen tid.
//
//   attSkota(sd)                    gårdsdjuren som inte har ätit i dag, eller som har en gåva att hämta
//   await skotOm(sd, meId) → text   matar dem och hämtar gåvorna, med gårdens egna funktioner
// ============================================================================

import { claimFarmAnimalGift, feedFarmAnimalHay } from "../data-farm.js";
import { farmFromData, giftReadyIn, sammaDygn } from "../farm-core.js";
import { GARDEN_SYNS } from "../gard-syns.js";

const omatad = (a) => !sammaDygn(a.lastFedAt, Date.now());

export const attSkota = (sd) => (GARDEN_SYNS ? [] : farmFromData(sd || {}).animals.filter((a) => omatad(a) || giftReadyIn(a)));

export async function skotOm(sd, meId) {
  let mynt = 0, gick = true;
  for (const djur of attSkota(sd)) {
    let nu = djur;
    if (omatad(djur)) {
      const res = await feedFarmAnimalHay(djur.uid, meId);
      if (res.ok) nu = res.animal;
      else gick = false;
    }
    if (!giftReadyIn(nu)) continue;
    const gava = await claimFarmAnimalGift(djur.uid, meId);
    if (gava.ok) mynt += gava.coins;
    else gick = false;
  }
  if (!gick) return "Allt gick inte just nu. Försök igen om en stund.";
  return mynt ? `Djuren är mätta, och du fick ${mynt} mynt!` : "Djuren är mätta.";
}
