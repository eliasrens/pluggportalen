// Startdata för preview-aventyr-3d-app.html (#959): elev1 med två områden att spela
// Gruvan i, ett quizområde (so/vikingar) och ett räkneområde med generator (ma/addera).
const fraga = (question, options, answerIndex, explanation) => ({ question, options, answerIndex, explanation });

// ?figur=jul: en köpt säsongsfigur. Annars räv med keps (?figur=hatt: hög hatt), mantel och handsak.
// ?hand=<id> byter handsaken (t.ex. paraply, gitarr, jul-paket), ?hand=ingen tar bort den.
const val = new URLSearchParams(location.search);
const figur = val.get("figur"), hand = val.get("hand");
const jul = figur === "jul";
const plagg = jul ? ["jul-stickad-halsduk", "jul-paket"] : [figur === "hatt" ? "trollkarlshatt" : "keps", "cape", "svard"];
const avatarItems = hand ? [...plagg.slice(0, -1), ...(hand === "ingen" ? [] : [hand])] : plagg; // handsaken står sist

export const SEED = {
  "students/elev1": { namn: "Elev Ett", username: "elev1", classId: "4a" },
  "classes/4a": { name: "4A", by: "Björkby", order: 1, studentIds: ["elev1"] },
  "studentData/elev1": {
    coins: 100, xp: 120, progress: {}, questionRotation: {}, ownedItems: avatarItems, ownedCounts: {},
    avatarItems, avatarId: jul ? "jul-av-ren" : "fox", avatarChosen: true,
    room: { paletteId: "persika", placements: {} }, husSkalId: null, husLast: false, pets: [], roomAnimals: [],
    appleCount: 0, floorApples: [],
  },
  "subjects/so": { name: "SO", order: 1, icon: "🌍" },
  "subjects/so/areas/vikingar": {
    name: "Vikingatiden", order: 1,
    quiz: [
      fraga("Var bodde vikingarna?", ["I Norden", "I Afrika", "I Amerika", "I Asien"], 0, "Vikingarna bodde i Norden."),
      fraga("Vad kallas vikingarnas skrift?", ["Runor", "Bokstäver", "Noter", "Siffror"], 0, "De skrev med runor."),
      fraga("Vad reste vikingarna med?", ["Skepp", "Tåg", "Bil", "Flyg"], 0, "De seglade med skepp."),
      fraga("Vad hette en stor handelsplats?", ["Birka", "Stockholm", "Göteborg", "Malmö"], 0, "Birka var en stor handelsplats."),
    ],
  },
  "subjects/ma": { name: "Matematik", order: 2, icon: "🔢" },
  "subjects/ma/areas/addera": {
    name: "Addition", order: 1, generator: { topic: "addition", variants: ["enkel"], grade: "ak4" },
  },
};
