// Startdata för preview-rum-3d-app.html (#1011).
//   elev1 Alva   tre rum (normalt, normalt, litet), 2D-rummen möblerade, tio djur av alla slag, skörd och Mysterymat, 1000 mynt.
//                Ett av äggen kläcks en minut efter att databasen skapades (?reset).
//                Leder en karta i Hitta rätt! och har schackpokalen: två pokaler, den ena uppställd i 2D (#1019).
//   elev2 Bilal  ett rum och få saker: "Fler rum finns i shoppen."
//   elev3 Cleo   alla rum och alla saker som finns, för en full låda.
import { ROOM_UPGRADE_IDS, SHOP_ITEMS, isAnimalItem, isGardenItem, isHouseItem, isMultiItem } from "../../src/shop-items.js";

const grund = { xp: 120, progress: {}, questionRotation: {}, avatarItems: [], avatarChosen: true, husSkalId: null, husLast: false, appleCount: 3, floorApples: [] };
const djur = (uid, id, name) => ({ uid, id, name, pos: { x: 50, y: 80 }, stowed: false });
const allt = SHOP_ITEMS.filter((v) => ["mobler", "dekor"].includes(v.category) && !isAnimalItem(v.id) && !isHouseItem(v.id) && !isGardenItem(v.id)).map((v) => v.id);

export const SEED = {
  "students/elev1": { namn: "Alva", username: "elev1", classId: "4a" },
  "students/elev2": { namn: "Bilal", username: "elev2", classId: "4a" },
  "students/elev3": { namn: "Cleo", username: "elev3", classId: "4a" },
  "classes/4a": { name: "4A", by: "Björkby", order: 1, studentIds: ["elev1", "elev2", "elev3"] },
  "hittaRattMeta/ledare": { packs: { "sverige-lan": { uids: ["elev1"], titel: "Sveriges län", typ: "area" } } },
  "studentData/elev1": {
    ...grund, coins: 1000, avatarId: "fox",
    ownedItems: [
      "soffa", "bokhylla", "lampa", "rum-2", "skrivbord", "byra", "rum-litet-1", "stol", "matbord", "matta", "sang", "nattduksbord", "lavalampa",
      "dator", "tavla", "poster-varld", "vaggklocka", "krukvaxt", "tv", "fatolj", "akvarium", "nallebjorn", "kok-bank", "kok-diskho", "kylskap",
      "cafebord", "koksstol", "garderob", "girlang", "mat-pizza", "mat-tarta", "keps", "halsduk", "trad",
    ],
    ownedCounts: { "kok-bank": 2, stol: 4, soffa: 2, lavalampa: 2 },
    matTugg: { "mat-pizza": 2 },
    room: { paletteId: "persika", placements: { soffa: { x: 34, y: 74 }, bokhylla: { x: 86, y: 58 }, lampa: { x: 12, y: 66 }, "hrpokal-sverige-lan": { x: 60, y: 62 } } },
    schack: { pokaler: { damen: 1 } },
    extraRooms: {
      0: { paletteId: "mint", placements: { skrivbord: { x: 30, y: 70 }, byra: { x: 70, y: 66 } }, window: { x: 30, y: 45, removed: false } },
      1: { paletteId: "sol", placements: { "kok-bank": { x: 33, y: 70 }, cafebord: { x: 60, y: 84 }, "mat-tarta": { x: 60, y: 78 } } },
    },
    farm: {
      animals: [{ uid: "animal_cow#1", id: "animal_cow", name: "Rosa", trivsel: 80 }, { uid: "animal_horse#1", id: "animal_horse", name: null, trivsel: 40 }],
      gardenTier: 0, barnLevel: 0, inventoryHarvest: { crop_carrot: 3, crop_clover: 2, crop_berries: 2 },
      placedAnimals: [{ petId: "hund#1", location: "room:2" }, { petId: "animal_cow#1", location: "barn" }, { petId: "animal_horse#1", location: "paddock" }],
    },
    roomAnimals: [djur("hund#1", "hund", "Bamse"), djur("katt#1", "katt", "Misse"), djur("katt#2", "katt", null), djur("kanin#1", "kanin", null)],
    pets: [
      { id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 2, feedCount: 12, pos: { x: 40, y: 80 } },
      { id: "p2", name: null, eggBoughtAt: Date.now(), speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: { x: 60, y: 80 } },
      { id: "p3", name: null, eggBoughtAt: Date.now() - 86400000 + 60000, eggSpecies: "pumpis", speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: { x: 70, y: 80 } },
    ],
    brakdrake: { id: "drake-1", level: 11, name: "Bråkis", pos: { x: 40, y: 80 }, stowed: false, room: 0 },
  },
  "studentData/elev2": {
    ...grund, coins: 50, avatarId: "bear", ownedItems: ["soffa", "lampa"], ownedCounts: {}, room: { paletteId: "himmel", placements: {} }, pets: [], roomAnimals: [],
  },
  "studentData/elev3": {
    ...grund, coins: 5000, avatarId: "cat", ownedItems: [...ROOM_UPGRADE_IDS, ...allt], ownedCounts: Object.fromEntries(allt.filter(isMultiItem).map((id) => [id, 3])),
    room: { placements: {} }, pets: [], roomAnimals: Array.from({ length: 6 }, (_, i) => djur(`hund#${i}`, "hund", `Hund ${i + 1}`)),
  },
};
