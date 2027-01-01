// ============================================================================
// Pluggporten – lärarsidan: bryggan till Läsresans nivåer (teacher-lasresan-niva.js)
// ----------------------------------------------------------------------------
// #506 (epic #482, spec §2–4) och #995. Nivåerna ändras på två ställen:
//   * en elevs nivå under Klassen → Elever (larare-klassen/nivaer.js)
//   * klassens startnivå och hela klassens nivå under Vad eleverna ser → Läsresan
//     (larare-klassen/klass-niva.js)
// Texterna kommer ur lasresan/teacher-niva.js. Firestore-bryggan laddas först vid en
// sparning, aldrig i bootgrafen (#271).
// ============================================================================

const lazy = (name) => async (...args) => (await import("./data-lasresan-niva.js"))[name](...args);
export const DEFAULT_LEVEL_API = {
  setStudentLevel: lazy("setStudentLevel"),
  setClassLevel: lazy("setClassLevel"),
  setClassStartLevel: lazy("setClassStartLevel"),
};
