// Låtsasdata (#934): samma frågestunder som admin/qa-fraga-934-seed.mjs.
export const FRAGESTUNDER = {
  "qa-fp-live": { titel: "Fredag och veckan", visning: "live", fragor: [
    { typ: "rosta", text: "Vad ska vi göra på fredag?", alternativ: [
      { text: "Titta på film", emoji: "🎬" }, { text: "Spela spel", emoji: "🎲" }, { text: "Leka ute", emoji: "⚽" }, { text: "Pyssla", emoji: "🎨" }] },
    { typ: "onska", text: "Vad vill du lära dig mer om?", exempel: "rymden" },
    { typ: "skala", text: "Hur kändes veckan?", minEtikett: "Inte bra", maxEtikett: "Jättebra", stil: "smileys" },
  ] },
  // Värsta fallet för layouten: 200 tecken i frågan och 8 långa alternativ.
  "qa-fp-lang": { titel: "Lång", visning: "live", fragor: [
    { typ: "rosta", text: "Om du fick bestämma helt själv över en hel skoldag nästa vecka, med lektioner, raster, mat och aktiviteter, vad skulle du då allra helst vilja att vi gjorde tillsammans i klassen den dagen?", alternativ: Array.from({ length: 8 }, (_, i) => ({ text: `Ett långt alternativ nr ${i + 1} som tar plats på raden`, emoji: "🎈" })) },
  ] },
  "qa-fp-tyst": { titel: "Högläsning", visning: "tyst", fragor: [
    { typ: "rosta", text: "Vilken bok ska vi läsa högt?", alternativ: [
      { text: "Bröderna Lejonhjärta", emoji: "🦁" }, { text: "Harry Potter", emoji: "🧙" }, { text: "Pippi", emoji: "🐴" }] },
  ] },
};
export const SVAR = [
  [0, ["Rymden", "Dinosaurier"], 4], [0, ["rymden!"], 5], [2, ["Vikingarna", "Hajar"], 3], [0, ["Rymden", "Djur i havet"], 4],
  [1, ["Dinosaurier"], 5], [2, ["Vulkaner"], 2], [0, ["Hajar", "rymden"], 4], [1, ["Fotboll", "Vikingarna"], 5],
  [0, ["Hur man bygger robotar"], 3], [3, ["Djur i havet"], 4], [0, ["Rymden"], 5], [2, ["Dinosaurier", "Egypten"], 4],
  [1, ["Vulkaner", "Rymden"], 3], [0, ["Vikingarna"], 4], [2, ["Rita serier"], 5], [0, ["Hajar"], 4],
  [1, ["Rymden", "Svarta hål"], 2], [0, ["Dinosaurier"], 4],
];
export const docs = (n = SVAR.length) => SVAR.slice(0, n).map(([f1, f2, f3], i) => ({ id: `qa-elev-${i + 1}`, svar: { f1: [f1], f2, f3 } }));
