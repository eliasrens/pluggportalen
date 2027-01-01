// Startdata för preview-rum-3d-app.html (#1011).
//   elev1 Alva   tre rum (normalt, normalt, litet), 2D-rummen möblerade, tio djur av alla slag, skörd och Mysterymat, 1000 mynt.
//                Ett av äggen kläcks en minut efter att databasen skapades (?reset).
//                Leder en karta i Hitta rätt! och har schackpokalen: två pokaler, den ena uppställd i 2D (#1019).
//                Kläder till alla fem platser på figuren, flera av varje, och hängmatta, enkelsäng och barnstol (#1045).
//   elev2 Bilal  ett rum och få saker: "Fler rum finns i shoppen."
//   elev3 Cleo   alla rum och alla saker som finns, för en full låda.
//   elev4 Dana   klasskamrat att besöka: tre rum möblerade i 3D (ett litet, ett tomt), djur, ett ägg och en pizza (#1020).
//   elev5 Emil   klasskamrat med låst hus.
//   elev6 Frida  går i 4B, där läraren har slagit på Rumstid (#1022): 6 mynt i dag från övningar, och en häst som inte har ätit. Gus är klasskamrat.
import { myntDag } from "../../src/mynt-dag.js";
import { ROOM_UPGRADE_IDS, SHOP_ITEMS, isAnimalItem, isGardenItem, isHouseItem, isMultiItem } from "../../src/shop-items.js";

const grund = { xp: 120, progress: {}, questionRotation: {}, avatarItems: [], avatarChosen: true, husSkalId: null, husLast: false, appleCount: 3, floorApples: [] };
const djur = (uid, id, name) => ({ uid, id, name, pos: { x: 50, y: 80 }, stowed: false });
const allt = SHOP_ITEMS.filter((v) => ["mobler", "dekor"].includes(v.category) && !isAnimalItem(v.id) && !isHouseItem(v.id) && !isGardenItem(v.id)).map((v) => v.id);

export const SEED = {
  "students/elev1": { namn: "Alva", username: "elev1", classId: "4a", classIds: ["4a"] },
  "students/elev2": { namn: "Bilal", username: "elev2", classId: "4a", classIds: ["4a"] },
  "students/elev3": { namn: "Cleo", username: "elev3", classId: "4a", classIds: ["4a"] },
  "students/elev4": { namn: "Dana", username: "elev4", classId: "4a", classIds: ["4a"] },
  "students/elev5": { namn: "Emil", username: "elev5", classId: "4a", classIds: ["4a"] },
  "classes/4a": { name: "4A", by: "Björkby", order: 1, studentIds: ["elev1", "elev2", "elev3", "elev4", "elev5"] },
  "students/elev6": { namn: "Frida", username: "elev6", classId: "4b", classIds: ["4b"] },
  "students/elev7": { namn: "Gus", username: "elev7", classId: "4b", classIds: ["4b"] },
  "classes/4b": { name: "4B", by: "Granby", order: 2, studentIds: ["elev6", "elev7"], rumstid: true },
  [`studentData/elev6/myntDag/${myntDag()}`]: { dag: myntDag(), kalla: "ovning", ovning: 6 },
  "hittaRattPokaler/elev1": { packs: { "sverige-lan": { titel: "Sveriges län", typ: "area" } } },
  "studentData/elev1": {
    ...grund, coins: 1000, avatarId: "fox",
    ownedItems: [
      "soffa", "bokhylla", "lampa", "rum-2", "skrivbord", "byra", "rum-litet-1", "stol", "matbord", "matta", "sang", "nattduksbord", "lavalampa",
      "dator", "tavla", "poster-varld", "vaggklocka", "krukvaxt", "tv", "fatolj", "akvarium", "nallebjorn", "kok-bank", "kok-diskho", "kylskap",
      "cafebord", "koksstol", "garderob", "girlang", "mat-pizza", "mat-tarta", "keps", "halsduk", "trad",
      "hangmatta", "barnstol", "enkelsang", "trollkarlshatt", "jul-luciakrona", "hjartglasogon", "myst-stjarnglas", "medalj", "ballong", "gitarr", "cape", "jul-tomtesack",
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
  },  "studentData/elev4": {
    ...grund, coins: 80, avatarId: "cat", avatarItems: ["keps"], ownedItems: ["keps", "soffa", "lampa", "matta", "bokhylla", "matbord", "mat-pizza", "sang", "nattduksbord", "lavalampa", "rum-litet-1", "rum-2"],
    ownedCounts: {}, matTugg: { "mat-pizza": 1 },
    room: { paletteId: "persika", placements: {}, tre: { v: 1, golv: "rutigt", saker: {
      matta: { x: 0, z: 0, r: 0 }, soffa: { x: -1, z: -2.25, r: 0 }, lampa: { x: 1.25, z: -2.5, r: 0 }, bokhylla: { x: 2.75, z: -2.5, r: 0 },
      matbord: { x: 1.5, z: 1, r: 0 }, "mat-pizza": { pa: "matbord", x: 0, z: 0, r: 0 },
    }, djur: { "hund#1": { x: -2, z: 0.5 }, p2: { x: 0, z: 2 } } } },
    extraRooms: {
      0: { paletteId: "mint", placements: {}, tre: { v: 1, saker: { sang: { x: -0.5, z: -1.75, r: 0 }, nattduksbord: { x: 1, z: -2.5, r: 0 }, lavalampa: { pa: "nattduksbord", x: 0, z: 0, r: 0 } }, djur: { p1: { x: 0, z: 1 } } } },
      1: { paletteId: "sol", placements: {} },
    },
    roomAnimals: [djur("hund#1", "hund", "Bamse")],
    pets: [
      { id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 2, feedCount: 12, pos: { x: 40, y: 80 } },
      { id: "p2", name: null, eggBoughtAt: Date.now(), speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: { x: 60, y: 80 } },
    ],
  },
  "studentData/elev6": {
    ...grund, coins: 60, avatarId: "fox", ownedItems: ["soffa", "lampa", "matta", "bokhylla", "matbord", "krukvaxt", "rum-2"], ownedCounts: {}, pets: [], roomAnimals: [djur("hund#1", "hund", "Bamse")],
    room: { paletteId: "himmel", placements: {}, tre: { v: 1, saker: { matta: { x: 0, z: 0, r: 0 }, soffa: { x: -1, z: -2.25, r: 0 }, bokhylla: { x: 2.75, z: -2.5, r: 0 } }, djur: { "hund#1": { x: 1.5, z: 1 } } } },
    farm: { animals: [{ uid: "animal_horse#1", id: "animal_horse", name: "Blixten", trivsel: 70, lastFedAt: Date.now() - 86400000 * 1.5 }], gardenTier: 0, barnLevel: 0, inventoryHarvest: {}, placedAnimals: [] },
  },
  "studentData/elev7": { ...grund, coins: 10, avatarId: "bear", ownedItems: ["soffa"], ownedCounts: {}, pets: [], roomAnimals: [], room: { placements: {}, tre: { v: 1, saker: { soffa: { x: 0, z: 0, r: 0 } } } } },
  "studentData/elev5": { ...grund, coins: 10, avatarId: "fox", husLast: true, ownedItems: [], ownedCounts: {}, room: { placements: {} }, pets: [], roomAnimals: [] },
};
