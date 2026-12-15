// ============================================================================
// Pluggporten – 🍰 Dekormat (#925, epic Köket)
// ----------------------------------------------------------------------------
// Tio rätter man ställer ut som dekor (på ett bord, en bänk eller golvet) och
// kan ÄTA: varje klick i rummet tar en tugga, konsten visar hel → 3/4 → 1/2 →
// 1/4, och tuggan efter 1/4 skickar rätten tillbaka till lådan, hel igen.
// Vanliga möbler (category "mobler") i den egna sub-fliken 🍰 Mat
// (MOBLER_UNDERGRUPPER, #922). `mat: true` = dekormat: köps EN gång (ownedItems,
// isMultiItem säger nej), ställs fritt (inte bara golvzonen) och ritas ovanpå
// möblerna. Ingen djurmat – rör aldrig appleCount, data-pet.js eller djuren.
//
// Tuggsteget sparas i studentData.matTugg = { <id>: 1|2|3 } (saknas = hel), se
// docs/DATAMODELL.md och matTuggOk i firestore.rules – listan MAT_IDS där måste
// följa id:na här (test/dekormat.test.js håller dem i synk).
//
// Ren katalog utan konst. Lazy (#271, bootgrafen oförändrad, shop-items.js vid
// sin 400-radersgräns): art-mat.js slår in raderna i SHOP_ITEMS
// (registerShopItems) via loadCollectionArt(), och butikKop på servern läser
// samma rader via functions/butik/ (admin/sync-butik-functions.mjs).
// Emoji-fallbacken är Emoji ≤ 12 (#590). Id:na sparas i Firestore – byt dem aldrig.
// ============================================================================

const ratt = (id, name, emoji, price) => ({ id, name, emoji, category: "mobler", price, undergrupp: "mat", mat: true });

/** Dekormaten i butiksordning, billigt → dyrt. */
export const MAT_VAROR = [
  ratt("mat-kakor", "Fat med kakor", "🍪", 25),
  ratt("mat-bullar", "Fat med bullar", "🥐", 30),
  ratt("mat-glass", "Skål med glass", "🍨", 30),
  ratt("mat-frukt", "Fruktskål", "🍎", 35),
  ratt("mat-mackor", "Fat med mackor", "🥪", 35),
  ratt("mat-pannkakor", "Pannkakor med sylt", "🥞", 40),
  ratt("mat-soppa", "Soppgryta", "🍲", 45),
  ratt("mat-tacos", "Tacotallrik", "🌮", 50),
  ratt("mat-pizza", "Pizza", "🍕", 55),
  ratt("mat-tarta", "Tårta", "🎂", 70),
];

/** Antal tuggor tills rätten är uppäten (hel → 3/4 → 1/2 → 1/4 → tillbaka i lådan). */
export const MAT_TUGGOR = 4;
