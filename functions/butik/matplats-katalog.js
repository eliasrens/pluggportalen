// ============================================================================
// Pluggporten – 🍽️ Matplatsens möbler (#924, epic Köket)
// ----------------------------------------------------------------------------
// Vanliga möbler (category "mobler", undergrupp "matplats") som säljs året runt
// under Möbler & prylar → Matplats, bredvid de gamla matbord och stol (Pall).
// Ren katalog utan konst. Lazy (#271, bootgrafen oförändrad, shop-items.js vid
// sin 400-radersgräns): art-furniture-matplats.js slår in raderna i SHOP_ITEMS
// (registerShopItems) via loadCollectionArt(), och butikKop på servern läser
// samma rader via functions/butik/ (admin/sync-butik-functions.mjs).
// Emoji-fallbacken är Emoji ≤ 12 (#590). Id:na sparas i Firestore – byt dem aldrig.
// ============================================================================

const mobel = (id, name, emoji, price) => ({ id, name, emoji, category: "mobler", price, undergrupp: "matplats" });

/** Matplatsens möbler i butiksordning, billigt → dyrt. */
export const MATPLATS_VAROR = [
  mobel("bordslopare", "Bordslöpare med ljus", "🕯️", 30),
  mobel("barstol", "Barstol", "🪑", 45),
  mobel("koksstol", "Köksstol", "🪑", 55),
  mobel("barnstol", "Barnstol", "👶", 65),
  mobel("matbank", "Bänk med ryggstöd", "🪑", 80),
  mobel("cafebord", "Bord för två", "☕", 95),
  mobel("rundbord", "Runt matbord", "🍽️", 140),
  mobel("langbord", "Långbord", "🍴", 180),
];
