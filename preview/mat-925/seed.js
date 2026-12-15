// Startdata för preview-mat-925-app.html (#925): elev1 med en dukad matplats i
// rum 1 och 2000 mynt. Sex rätter ägs: tårta och pizza (redan på 1/2 – matTugg 2)
// på matbordet, soppgrytan på köksbänken, fruktskålen i fönstret, bullarna på
// mattan och glassen på golvet. Resten köps i butiken (Möbler & prylar → 🍰 Mat) – butikKop körs i
// sidan med den riktiga kärnan. elev2 (Noah) är klasskamraten som tittar in.
// Ritordning: dekormaten ritas alltid ovanpå möblerna (varld-rum.js).
export const SEED = {
  "students/elev1": { namn: "Elev Ett", username: "elev1", classId: "4a" },
  "students/elev2": { namn: "Noah", username: "elev2", classId: "4a" },
  "classes/4a": { name: "4A", by: "Björkby", order: 1, studentIds: ["elev1", "elev2"] },
  "studentData/elev1": {
    coins: 2000, xp: 120, progress: {}, questionRotation: {},
    ownedItems: ["matbord", "stol", "kok-bank", "matta", "mat-tarta", "mat-pizza", "mat-bullar", "mat-frukt", "mat-soppa", "mat-glass"],
    ownedCounts: { stol: 2 },
    matTugg: { "mat-pizza": 2 },
    avatarItems: [], avatarId: "fox", avatarChosen: true,
    room: {
      paletteId: "persika",
      placements: {
        matta: { x: 44, y: 86 },
        "kok-bank": { x: 84, y: 70 },
        stol: { x: 28, y: 80 },
        "stol#2": { x: 60, y: 80 },
        matbord: { x: 44, y: 80 },
        "mat-tarta": { x: 39.5, y: 74.6 },
        "mat-pizza": { x: 48.5, y: 75.8 },
        "mat-soppa": { x: 84, y: 62.5 },
        "mat-frukt": { x: 50, y: 56 },
        "mat-bullar": { x: 62, y: 91 },
        "mat-glass": { x: 14, y: 88 },
      },
    },
    husSkalId: null, husLast: false, pets: [], roomAnimals: [],
    appleCount: 2, floorApples: [],
  },
  "studentData/elev2": {
    coins: 50, xp: 80, progress: {}, questionRotation: {}, ownedItems: [], ownedCounts: {},
    avatarItems: [], avatarId: "bear", avatarChosen: true,
    room: { paletteId: "mint", placements: {} }, husSkalId: null, husLast: false, pets: [], roomAnimals: [],
    appleCount: 0, floorApples: [],
  },
};
