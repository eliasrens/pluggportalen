// ============================================================================
// Pluggporten – lärarsidan: urvalet på Plugga-områden (teacher-content-view.js)
// ----------------------------------------------------------------------------
//   urval()               raden "Visa årskurs · Visa · Sortera" ovanför listan
//                         (årskursfiltret #145, mitt material #679, sorteringen #441)
//   COVER_EMOJI_CHOICES   emojiväljarens snabbval i guiden (teacher-wizard-steg1.js)
// Rena mallar utan sidoeffekter – kopplingen sker i teacher-content.js.
// ============================================================================

import { GRADES } from "./grades.js";
import { h } from "./larare-ui/index.js";

// Curerat rutnät av skol-relevanta emojis för områdets omslags-symbol (issue #307).
// Bara ett snabbval – läraren kan skriva in vilken emoji som helst i fältet bredvid.
export const COVER_EMOJI_CHOICES = [
  "📖", "📚", "✏️", "📝", "🔢", "➗", "🧮", "📐",
  "🔬", "🧪", "🌍", "🗺️", "🏛️", "⚔️", "🛶", "📜",
  "⏳", "🎨", "🎵", "🎭", "⚽", "🏃", "🌱", "🌳",
  "🐛", "🦋", "🦕", "🐬", "🌊", "☀️", "🌙", "🔭",
  "🌋", "💡", "🧩", "❓", "🔤", "🗣️", "💬", "🧠",
];

/** Sorteringarna, med värdena som filterSortAreas (grades.js) tar. */
const SORTERING = [
  ["order-asc", "Ämnets ordning"], ["name-asc", "Namn, A–Ö"], ["name-desc", "Namn, Ö–A"],
  ["grade-asc", "Årskurs, lägst först"], ["grade-desc", "Årskurs, högst först"],
];

/** Svarar { el, las() → { arskurs, mina, sort, dir } }. onAndrat körs vid varje val. */
export function urval(onAndrat) {
  const val = (rader) => h("select", { on: { change: onAndrat } }, rader.map(([value, text]) => h("option", { value }, text)));
  const arskurs = val([["", "Alla"], ["ospecificerad", "Ospecificerad"], ...GRADES.map((g) => [g.id, g.label])]);
  const agare = val([["", "Allt material"], ["mine", "Mitt material"]]);
  const ordning = val(SORTERING);
  const falt = (text, e) => h("label", {}, h("span", { class: "lu-svag" }, text), e);
  return {
    el: h("div", { class: "om-urval" }, falt("Årskurs", arskurs), falt("Visa", agare), falt("Sortera", ordning)),
    las() {
      const [sort, dir] = ordning.value.split("-");
      return { arskurs: arskurs.value, mina: agare.value === "mine", sort, dir };
    },
  };
}
