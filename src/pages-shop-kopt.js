// ============================================================================
// Pluggporten – Shoppens köpbekräftelse (bruten ur pages-shop.js, #692)
// ----------------------------------------------------------------------------
// Texten i flash-rutan efter ett lyckat köp, per sorts sak: var den hamnar och
// hur eleven använder den. Laddas med import() efter köpet (#271).
// ============================================================================

import { EGG_ITEM_ID, LAMP_ITEM_ID } from "./data-pet.js";
import { APPLE_ITEM_ID } from "./data-pet-mat.js";
import { isAnimalItem, isFarmAnimalItem } from "./shop-items.js";
import { getSpecies } from "./art-pets-creatures.js";
import { GARDEN_SYNS } from "./gard-syns.js";

/** Bekräftelsetexten för ett köp. `state.appleCount` = äpplen efter köpet. */
export function kopMeddelande(item, state) {
  if (item.id === EGG_ITEM_ID) return `Du köpte ett mystiskt ägg! 🥚 Det ruvar nu i Mitt rum.`;
  if (item.hatchSpecies) {
    // Pumpaägg (Halloween, #695) eller julklappsägg (Jul, #912) – äggets namn står på arten.
    const s = getSpecies(item.hatchSpecies);
    return `Du köpte ett ${(s && s.eggName) || "ägg"} med ${item.name} i! ${(s && s.eggEmoji) || "🥚"} Det ruvar nu i Mitt rum.`;
  }
  if (item.id === LAMP_ITEM_ID) return `Du köpte en värmelampa! 🔦 Nu kläcks ägget dubbelt så snabbt.`;
  if (item.id === APPLE_ITEM_ID) {
    return `Du köpte ett äpple! 🍎 Du har nu ${state.appleCount} st – lägg ut dem i Mitt rum så äter husdjuren.`;
  }
  // Sant både i 2D (djuret går på golvet) och i 3D (det väntar i lådan, hur många som än är framme) (#1018).
  if (isAnimalItem(item.id)) return `Du köpte ${item.name}! ${item.emoji} Du hittar den i Mitt rum.`;
  if (isFarmAnimalItem(item.id)) {
    return `Du köpte ${item.name}! ${item.emoji} Du hittar den i Mitt rum.${GARDEN_SYNS ? " I laggården kan du välja om den ska bo i hagen eller ladan." : ""}`;
  }
  if (item.farmUpgrade === "garden") {
    return `Du köpte ${item.name}! ${item.emoji} Odlingsbädden på gården är nu större – så fler grödor där.`;
  }
  if (item.farmUpgrade === "barn") {
    return `Du köpte ${item.name}! ${item.emoji} Laggården är uppgraderad – fler djur får plats i ladan.`;
  }
  if (item.roomUpgrade) {
    return `Du köpte ${item.name}! 🚪 Ett nytt ${item.litet ? "litet " : ""}rum finns nu i ditt hus – byt rum med knapparna högst upp i Mitt rum, eller gå genom dörren.`;
  }
  // Lada-skins (#353): väljs på gården (🛖 Ny lada), inte i 🏠 Nytt hus.
  if (item.barnSkin) return `Du köpte ${item.name}! ${item.emoji} Byt till den via 🛖 Ny lada på gården bakom ditt hus.`;
  if (item.category === "avatar") return `Du köpte ${item.name}! ${item.emoji} Byt till figuren via Byt figur i din profil – den är din för alltid.`;
  if (item.category === "hus") return `Du köpte ${item.name}! ${item.emoji} Byt till det via 🏠 Nytt hus i din husvärld.`;
  if (item.seed) return `Du köpte ${item.name}! ${item.emoji} Så dem i odlingsbädden på gården bakom ditt hus.`;
  if (item.category === "tradgard") {
    return `Du köpte ${item.name}! ${item.emoji} Ställ ut den via 🌳 Trädgård i din husvärld.`;
  }
  return item.category === "klader"
    ? `Du köpte ${item.name}! Sätt på den i Mitt rum, under 🧰 Verktyg och 👗 Kläder.`
    : `Du köpte ${item.name}! Den ligger i lådan i Mitt rum.`;
}
