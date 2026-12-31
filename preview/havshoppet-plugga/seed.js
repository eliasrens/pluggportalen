// Startdata för preview-havshoppet-plugga.html (#971): eleven ur Gruvans förhandsvisning
// och områden där Havshoppet syns (gangra, vikingar, djur) eller inte (lastext).
import { SEED as GRUND } from "../aventyr-3d/seed.js";

const fraga = (question, options, answerIndex, extra = {}) => ({ question, options, answerIndex, category: "fakta", ...extra });
const DOLT = new URLSearchParams(location.search).get("dolt"); // omrade | klass

export const SEED = {
  ...GRUND,
  ...(DOLT === "klass" ? { "classes/4a": { ...GRUND["classes/4a"], hiddenModes: ["havshoppet"] } } : {}),
  "subjects/ma/areas/gangra": {
    name: "Gångertabeller", order: 2, generator: { topics: [{ topic: "multiplikation", variants: ["tabeller"] }], grade: "ak4" },
    ...(DOLT === "omrade" ? { hiddenModes: ["havshoppet"] } : {}),
  },
  "subjects/so/areas/djur": {
    name: "Djur och natur", order: 2,
    quiz: [
      fraga("Varför byggde vikingarna långa och smala skepp med platt botten, och vad betydde det för hur de kunde resa?", ["För att kunna segla snabbt och ta sig upp i grunda floder", "För att skeppen skulle se farliga ut", "För att de inte hade tillräckligt med trä", "För att få plats med hästar och kor på däck"], 0, { category: "analys" }),
      fraga("En val är en fisk.", ["Sant", "Falskt"], 1),
      fraga("Vad är fotosyntes?", ["Växter gör socker av solljus, vatten och koldioxid", "Djur andas in syre", "Ett sätt att fotografera"], 0, { category: "begrepp" }),
    ],
  },
  "subjects/so/areas/lastext": {
    name: "Bara lästext", order: 3,
    quiz: [fraga("Vad hette hunden i texten?", ["Bosse", "Kalle"], 0, { passage: "Hunden Bosse sprang över ängen." })],
  },
};
