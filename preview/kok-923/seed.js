// Startdata för preview-kok-923-app.html (#923): elev1 med ett möblerat kök i
// rum 1 och 2000 mynt. Alla tolv köksmöbler + kylskåpet ägs; köp fler i butiken
// (Möbler & prylar → 🍳 Kök) – butikKop körs i sidan med den riktiga kärnan.
//   Golvraden (dra en modul intill en annan → den snäpper kant i kant):
//     ugnsskåp, kyl och frys, köksbänk, diskbänk, spis, diskmaskin, hörnbänk
//   Väggen: väggskåp, fläkt över spisen, väggskåp, kökshylla
//   Fristående: köksön (med mikron på) framför, kylskåpet till höger.
export const SEED = {
  "students/elev1": { namn: "Elev Ett", username: "elev1", classId: "4a" },
  "classes/4a": { name: "4A", by: "Björkby", order: 1, studentIds: ["elev1"] },
  "studentData/elev1": {
    coins: 2000, xp: 120, progress: {}, questionRotation: {},
    ownedItems: [
      "kok-ugn", "kok-kylfrys", "kok-bank", "kok-diskho", "kok-spis", "kok-diskmaskin", "kok-hornbank",
      "kok-overskap", "kok-flakt", "kok-hylla", "kok-o", "kok-mikro", "kylskap",
    ],
    ownedCounts: { "kok-overskap": 2 },
    avatarItems: [], avatarId: "fox", avatarChosen: true,
    room: {
      paletteId: "mint",
      placements: {
        "kok-ugn": { x: 6, y: 64 },
        "kok-kylfrys": { x: 16, y: 64 },
        "kok-bank": { x: 26, y: 70 },
        "kok-diskho": { x: 35, y: 70 },
        "kok-spis": { x: 44, y: 70 },
        "kok-diskmaskin": { x: 53, y: 70 },
        "kok-hornbank": { x: 65, y: 70 },
        "kok-overskap": { x: 26, y: 30 },
        "kok-flakt": { x: 44, y: 30 },
        "kok-overskap#2": { x: 53, y: 30 },
        "kok-hylla": { x: 66, y: 34 },
        "kok-o": { x: 40, y: 88 },
        "kok-mikro": { x: 28, y: 62 },
        kylskap: { x: 90, y: 66 },
      },
    },
    husSkalId: null, husLast: false, readingLevel: 2,
    pets: [], roomAnimals: [],
    farm: { barnLevel: 1, gardenTier: 1, gardenSlots: [], inventoryHarvest: {}, animals: [], placedAnimals: [] },
    appleCount: 0, floorApples: [],
  },
};
