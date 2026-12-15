// ============================================================================
// Pluggporten – köksmöblernas katalog (#923, epic Köket)
// ----------------------------------------------------------------------------
// Tolv "mobler" i sub-fliken 🍳 Kök (MOBLER_UNDERGRUPPER, #922), billigt → dyrt.
// Ren katalog utan konst. Lazy (#271, bootgrafen oförändrad, shop-items.js vid
// sin 400-radersgräns): art-furniture-kok.js slår in raderna i SHOP_ITEMS
// (registerShopItems) när loadCollectionArt() laddar konsten, och butikKop på
// servern läser samma rader via functions/butik/ (admin/sync-butik-functions.mjs).
//
//   vagg: true   hänger på väggen (väggzonen i rummet, som väggdekor) – ingen
//                golvsak, ingen kontaktskugga.
//   rad: "bank"  golvmoduler som snäpper ihop kant i kant när de dras intill
//                varandra (samma höjd, varandras underkant); rad: "vagg" =
//                väggskåpen och fläkten. Kylskåpet (shop-items.js) är också "bank".
// Emoji-fallbacken är Emoji ≤ 12 (#590). Id:na sparas i Firestore – byt dem aldrig.
// ============================================================================

const vara = (id, name, emoji, price, extra = {}) =>
  ({ id, name, emoji, category: "mobler", price, undergrupp: "kok", ...extra });

/** Köksmöblerna i butiksordning (priset stiger). */
export const KOK_VAROR = [
  vara("kok-hylla", "Kökshylla med burkar", "🥫", 60, { vagg: true }),
  vara("kok-mikro", "Mikrovågsugn", "📦", 70),
  vara("kok-bank", "Köksbänk", "🗄️", 80, { rad: "bank" }),
  vara("kok-overskap", "Väggskåp", "🚪", 90, { vagg: true, rad: "vagg" }),
  vara("kok-hornbank", "Hörnbänk", "🗄️", 95, { rad: "bank" }),
  vara("kok-flakt", "Köksfläkt", "💨", 100, { vagg: true, rad: "vagg" }),
  vara("kok-diskho", "Diskbänk med kran", "🚰", 120, { rad: "bank" }),
  vara("kok-diskmaskin", "Diskmaskin", "🍽️", 140, { rad: "bank" }),
  vara("kok-spis", "Spis med ugn", "🍳", 160, { rad: "bank" }),
  vara("kok-ugn", "Ugnsskåp", "🍞", 180, { rad: "bank" }),
  vara("kok-o", "Köksö", "🍋", 220),
  vara("kok-kylfrys", "Kyl och frys", "🧊", 250, { rad: "bank" }),
];
