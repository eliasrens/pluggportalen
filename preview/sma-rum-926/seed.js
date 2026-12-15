// Startdata för preview-sma-rum-926-app.html (#926): elev1 med tre rum och 1000 mynt.
//   Rum 1 (grundrummet, normalt): soffa, bokhylla, lampa.
//   Rum 2 (Extra rum, normalt): skrivbord och byrå.
//   Rum 3 (Litet rum – köpt efter Extra rum, halva golvet): en köksrad (två bänkar +
//     diskbänk) med väggskåp, ett café-bord med köksstol, pizza (halväten) på bänken,
//     tårta på bordet, hunden som bor där – och två lägen som sparats UTANFÖR ramen
//     (katten och kylskåpet, som om de flyttats hit från ett stort rum) så att
//     klampningen syns: de ritas innanför husväggen.
// Kammare och Pentry köps i butiken (Hus); "Blir rum 4 · litet rum" visar ordningen.
// ?som=elev2 = klasskamraten Noah tittar in i elev1:s hem (läsläge, bläddra till Rum 3).
export const SEED = {
  "students/elev1": { namn: "Elev Ett", username: "elev1", classId: "4a" },
  "students/elev2": { namn: "Noah", username: "elev2", classId: "4a" },
  "classes/4a": { name: "4A", by: "Björkby", order: 1, studentIds: ["elev1", "elev2"] },
  "studentData/elev1": {
    coins: 1000, xp: 120, progress: {}, questionRotation: {},
    ownedItems: [
      "soffa", "bokhylla", "lampa", "rum-2", "skrivbord", "byra", "rum-litet-1",
      "kok-bank", "kok-diskho", "kok-overskap", "kylskap", "cafebord", "koksstol", "mat-pizza", "mat-tarta",
    ],
    ownedCounts: { "kok-bank": 2 },
    matTugg: { "mat-pizza": 2 },
    avatarItems: [], avatarId: "fox", avatarChosen: true,
    room: {
      paletteId: "persika",
      placements: { soffa: { x: 34, y: 74 }, bokhylla: { x: 86, y: 58 }, lampa: { x: 12, y: 66 } },
    },
    extraRooms: {
      0: { paletteId: "mint", placements: { skrivbord: { x: 30, y: 70 }, byra: { x: 70, y: 66 } } },
      1: {
        paletteId: "sol",
        placements: {
          "kok-bank": { x: 33, y: 70 },
          "kok-diskho": { x: 40.5, y: 70 },
          "kok-bank#2": { x: 48, y: 70 },
          "kok-overskap": { x: 40, y: 34 },
          kylskap: { x: 92, y: 62 }, // utanför ramen (flyttad från ett stort rum)
          cafebord: { x: 60, y: 84 },
          koksstol: { x: 68, y: 86, rot: 3 },
          "mat-pizza": { x: 33, y: 63 },
          "mat-tarta": { x: 60, y: 78 },
        },
      },
    },
    farm: {
      animals: [], gardenTier: 0, barnLevel: 0, inventoryHarvest: {},
      placedAnimals: [{ petId: "hund#1", location: "room:2" }, { petId: "katt#1", location: "room:2" }],
    },
    roomAnimals: [
      { uid: "hund#1", id: "hund", pos: { x: 55, y: 80 }, name: "Bamse", stowed: false },
      { uid: "katt#1", id: "katt", pos: { x: 8, y: 88 }, name: "Misse", stowed: false }, // utanför ramen
    ],
    husSkalId: null, husLast: false, pets: [],
    appleCount: 3, floorApples: [],
  },
  "studentData/elev2": {
    coins: 50, xp: 80, progress: {}, questionRotation: {}, ownedItems: [], ownedCounts: {},
    avatarItems: [], avatarId: "bear", avatarChosen: true,
    room: { paletteId: "mint", placements: {} }, husSkalId: null, husLast: false, pets: [], roomAnimals: [],
    appleCount: 0, floorApples: [],
  },
};
