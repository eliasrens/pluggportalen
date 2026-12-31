// ============================================================================
// Pluggporten – lärarsidan: placeringskartan (teacher-struktur.js, #803)
// ----------------------------------------------------------------------------
// Epic #802, spec §0.1 "Ingen funktion får försvinna", och epic #985 (vänster-
// menyn). EN rad per flik i TEACHER_TABS, sektion i CLASS_SECTIONS och
// statistikflik i STATS_TABS:
//   roll  – vem som når den i dag ("alla" = årskurslärare + admin, "admin")
//   efter – var den ligger
//   del   – sub-issuen i epic #985 som flyttar den vidare (D–F); "–" = ligger rätt
// test/lararsida-inventering.test.js kontrollerar att varje rad finns, att
// rollen stämmer med registryn och att allt går att nå i menyn. En ny flik
// eller sektion utan rad här gör testet rött. D–F uppdaterar `efter`/`del` när
// de flyttar något. Den läsbara tabellen: docs/LARARSIDAN_INVENTERING.md. Gamla
// adresser: TEACHER_REDIRECTS i teacher-shared.js (test/larare-adresser.test.js).
// Ren data utan importer; laddas aldrig i bootgrafen (#271).
// ============================================================================

/** Vänstermenyns grupper (#994) + profilmenyn. */
export const NYA_PLATSER = ["Hem", "Klassen", "Undervisning", "Material", "Admin", "Profilmenyn"];

export const PLACERING = {
  flikar: {
    hem: { roll: "alla", efter: "Hem (fem snabbval, Att göra och Klasserna)", del: "–" },
    // #994: Mina klasser (#/larare/mina-klasser) blev fem sidor. Klassen väljs i menyn.
    hur: { roll: "alla", efter: "Klassen → Hur går det?", del: "–" },
    elever: { roll: "alla", efter: "Klassen → Elever", del: "–" },
    ser: { roll: "alla", efter: "Klassen → Vad eleverna ser", del: "–" },
    schema: { roll: "alla", efter: "Klassen → Schema och fokus", del: "–" },
    klasscentret: { roll: "admin", efter: "Klassen → Klasscentret", del: "–" },
    // #996: sidorna under Undervisning har samma ordning: huvudknappen, det som pågår, och det gamla hopfällt.
    // #938 (epic #936 Läxor): listan per klass och vecka, Ny läxa, Läsläxa.
    laxor: { roll: "alla", efter: "Undervisning → Läxor (och Ny läxa på Hem)", del: "–" },
    prov: { roll: "alla", efter: "Undervisning → Prov → Mina prov (med Att rätta överst, och Nytt prov på Hem)", del: "–" },
    provtillfallen: { roll: "alla", efter: "Undervisning → Prov → Provtillfällen", del: "–" },
    live: { roll: "alla", efter: "Undervisning → Live (Ny match, Pågår, Historik; och Starta Live på Hem)", del: "–" },
    // #931 (epic #929 Fråga klassen).
    fraga: { roll: "alla", efter: "Undervisning → Fråga klassen (och Ny fråga på Hem)", del: "–" },
    mattematchen: { roll: "admin", efter: "Undervisning → Mattematchen (och kort på Admin → Klasser)", del: "–" },
    // #994: Material (#/larare/material) blev två sidor.
    plugga: { roll: "alla", efter: "Material → Plugga-områden", del: "–" },
    spel: { roll: "alla", efter: "Material → Spel och resor (flikarna nedan)", del: "–" },
    // #994: förr Admin → Översikt (#/larare/admin).
    klasser: { roll: "admin", efter: "Admin → Klasser → kort: Skapa klass · Döp om klass · Ta bort klass · Lärarkonton · Säsong · Hitta rätt! · Mattematchen", del: "F" },
    konton: { roll: "admin", efter: "Admin → Lärarkonton", del: "–" },
    sasong: { roll: "admin", efter: "Admin → Säsong", del: "–" },
    hjalp: { roll: "alla", efter: "Profilmenyn → Hjälp och guide (guider med direktlänkar; hjälptexter överst på sidorna under Klassen och Material)", del: "–" },
  },
  // Materialets delar (#806, teacher-material-flikar.js).
  material: {
    plugga: { roll: "alla", efter: "Material → Plugga-områden", del: "–" },
    lasresan: { roll: "alla", efter: "Material → Spel och resor → Läsresan (förklaring + länk till nivåerna)", del: "–" },
    ekvationsresan: { roll: "alla", efter: "Material → Spel och resor → Ekvationsresan (prova som lärare)", del: "–" },
    brakresan: { roll: "alla", efter: "Material → Spel och resor → Bråkresan (testläge)", del: "–" },
    "hitta-ratt": { roll: "admin", efter: "Material → Spel och resor → Hitta rätt! (och kort på Admin → Klasser)", del: "–" },
    schack: { roll: "alla", efter: "Material → Spel och resor → Schack (prova mot datorn)", del: "–" },
  },
  sektioner: {
    inloggning: { roll: "alla", efter: "Klassen → Elever (kompakt tabell, ⋯ Byt lösenord)", del: "–" },
    elever: { roll: "admin", efter: "Klassen → Elever (admin: samma tabell + Ge mynt, Ta ur klassen, Ta bort konto, Lägg till elev)", del: "–" },
    omraden: { roll: "alla", efter: "Klassen → Vad eleverna ser → 1. Områden", del: "D" },
    lagen: { roll: "alla", efter: "Klassen → Vad eleverna ser → 3. Avancerat (ihopfällt)", del: "D" },
    synlighet: { roll: "alla", efter: "Klassen → Vad eleverna ser → 2. Delar i elevernas meny", del: "D" },
    fokus: { roll: "alla", efter: "Klassen → Schema och fokus", del: "–" },
    klasscenter: { roll: "admin", efter: "Klassen → Klasscentret", del: "–" },
    // #867 (Matchdagen 1a): Matchdagen per elev.
    anpassningar: { roll: "alla", efter: "Klassen → Elever → Anpassningar per elev", del: "D" },
    statistik: { roll: "alla", efter: "Klassen → Hur går det?", del: "–" },
  },
  statistik: {
    amnen: { roll: "alla", efter: "Klassen → Hur går det? → Ämnen", del: "–" },
    omraden: { roll: "alla", efter: "Klassen → Hur går det? → Per område", del: "–" },
    lasresan: { roll: "alla", efter: "Klassen → Hur går det? → Läsresan (med nivåerna)", del: "D" },
    ekvationsresan: { roll: "alla", efter: "Klassen → Hur går det? → Ekvationsresan (med nivåerna)", del: "D" },
    prov: { roll: "alla", efter: "Klassen → Hur går det? → Prov", del: "–" },
    brakresan: { roll: "alla", efter: "Klassen → Hur går det? → Bråkresan", del: "D" },
    mattematchen: { roll: "alla", efter: "Klassen → Hur går det? → Mattematchen", del: "D" },
    live: { roll: "alla", efter: "Klassen → Hur går det? → Live", del: "D" },
    // #804: förr klassens sektion "Schack" (på/av även under Vad eleverna ser).
    schack: { roll: "alla", efter: "Klassen → Hur går det? → Schack (på/av även under Vad eleverna ser)", del: "D" },
    // #869: bara när någon elev i klassen har Matchdagen (elevModuler eller hela klassen, #876).
    matchdagen: { roll: "alla", efter: "Klassen → Hur går det? → Matchdagen (bara elever med Matchdagen)", del: "D" },
  },
};
