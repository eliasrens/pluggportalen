// ============================================================================
// Rummet i 3D (#1009): slumpade elever ur hela varukatalogen, med fast frö så att ett
// fel går att köra om. Anropa installeraFirebaseStubbe()/riggen före första import().
// ============================================================================

import { ROOM_UPGRADE_IDS, SHOP_ITEMS, isAnimalItem, isGardenItem, isHouseItem, isMultiItem, isWearable } from "../../src/shop-items.js";

/** Slump med frö (mulberry32) → { tal(), hel(n), ur(lista), chans(p) } */
export function slump(fro) {
  let a = fro >>> 0;
  const tal = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hel = (n) => Math.floor(tal() * n);
  return { tal, hel, ur: (l) => l[hel(l.length)], chans: (p) => tal() < p };
}

/** Varorna 2D-rummets låda visar: samma villkor som roomItemsOwned i src/varld-rum.js, utskrivet här för sig. */
export const rumsvaror = () => SHOP_ITEMS.filter((v) =>
  !isWearable(v.id) && !isAnimalItem(v.id) && !isHouseItem(v.id) && !isGardenItem(v.id) && v.id !== "mystery-egg"
  && v.category !== "avatar" && !v.mysteryBox && !v.consumable && !v.farmAnimal && !v.hatchSpecies);

const ARTER = ["hund", "katt", "kanin", "fisk", "papegoja", "hamster"];

/** n djur, blandade husdjur, ägg, vanliga djur och gårdsdjur. */
export function djurFalt(s, n) {
  const ut = { pets: [], roomAnimals: [], farm: { animals: [], placedAnimals: [], inventoryHarvest: { crop_carrot: 2 } } };
  const pos = () => ({ x: s.hel(100), y: 60 + s.hel(30) });
  for (let i = 0; i < n; i++) {
    const slag = s.hel(4);
    if (slag === 0) ut.pets.push({ id: `p${i}abc`, name: s.chans(0.5) ? `Djur ${i}` : null, eggBoughtAt: 1, speciesId: "drake", hatchedAt: 2, stage: 2, feedCount: 12, pos: pos(), stowed: s.chans(0.3) });
    else if (slag === 1) ut.pets.push({ id: `p${i}agg`, name: null, eggBoughtAt: 1, speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: pos() });
    else if (slag === 2) {
      const id = s.ur(ARTER);
      ut.roomAnimals.push({ uid: `${id}#${i}x`, id, pos: pos(), name: null, stowed: s.chans(0.3) });
    } else ut.farm.animals.push({ uid: `animal_cow#${i}y`, id: "animal_cow", name: null, pos: pos(), trivsel: 70 });
  }
  return ut;
}

/** En elev med ett inrett 2D-rum och ännu inget 3D-rum. */
export function slumpadElev(fro) {
  const s = slump(fro);
  const varor = rumsvaror();
  const ownedItems = [];
  const ownedCounts = {};
  for (let i = s.hel(60); i > 0; i--) {
    const v = s.ur(varor);
    if (ownedItems.includes(v.id)) continue;
    ownedItems.push(v.id);
    if (isMultiItem(v.id) && s.chans(0.6)) ownedCounts[v.id] = 1 + s.hel(5);
  }
  for (const id of ROOM_UPGRADE_IDS) if (s.chans(0.35)) ownedItems.splice(s.hel(ownedItems.length + 1), 0, id);
  // Det här äger eleven också, men det hör inte hemma i ett rum.
  for (const v of SHOP_ITEMS) if (["klader", "tradgard", "avatar", "hus"].includes(v.category) && !v.roomUpgrade && s.chans(0.05)) ownedItems.push(v.id);
  if (s.chans(0.2)) ownedItems.push("dinosaurie"); // djur köpt som möbel förr

  const rum2d = () => ({
    placements: Object.fromEntries(ownedItems.filter(() => s.chans(0.3)).map((id) => [id, { x: s.hel(100), y: s.hel(100), rot: s.hel(4) }])),
    paletteId: s.ur([null, "persika", "mynta"]),
    ...(s.chans(0.5) ? { window: { x: s.hel(100), y: s.hel(40), removed: s.chans(0.3) } } : {}),
    ...(s.chans(0.5) ? { doors: { next: { x: 90, y: 30 } } } : {}),
  });
  const mat = varor.filter((v) => v.mat && ownedItems.includes(v.id));
  return {
    coins: s.hel(900), ownedItems, ownedCounts, room: rum2d(), extraRooms: { 0: rum2d(), 1: rum2d() },
    garden: { placements: { buske: { x: 5, y: 80 } } }, avatarItems: [], husLast: false,
    ...djurFalt(s, s.hel(12)),
    ...(mat.length ? { matTugg: { [mat[0].id]: 1 + s.hel(3) } } : {}),
    ...(s.chans(0.4) ? { brakdrake: { id: "drake-1", level: 3, name: "Gnista", pos: { x: 40, y: 80 }, stowed: false, room: 0 } } : {}),
  };
}

/** Allt utom 3D-uppgifterna: ska vara lika före och efter varje 3D-ändring. */
export function utan3d(sd, { mat = true } = {}) {
  const kopia = structuredClone(sd);
  delete kopia.room?.tre;
  if (kopia.room && !Object.keys(kopia.room).length) delete kopia.room;
  for (const [n, r] of Object.entries(kopia.extraRooms || {})) {
    delete r.tre;
    if (!Object.keys(r).length) delete kopia.extraRooms[n];
  }
  if (!Object.keys(kopia.extraRooms || {}).length) delete kopia.extraRooms;
  if (!mat) delete kopia.matTugg;
  return kopia;
}

/** Alla saker i lådan som { id: antal }. */
export const iLadan = (lada) => Object.fromEntries([...lada.flikar.flatMap((f) => f.saker), ...lada.okanda].map((s) => [s.id, s.antal]).sort());
