// ============================================================================
// Pluggporten – lärarsidan: Materialets underflikar (teacher-material-flikar.js, #806)
// ----------------------------------------------------------------------------
// Epic #802 DEL 4. EN rad per del av Material: plugga är sidan Plugga-områden, resten är
// raderna på Spel och resor (#/larare/material/spel?flik=…):
//   key    – ?flik=-värdet
//   label  – namnet, icon – linje-ikon ur teacher-shared.js
//   under  – den korta raden under namnet i listan på Spel och resor
//   admin  – bara admin (en flik utan innehåll för rollen visas inte)
//   hint   – raden överst (1–2 meningar, DEL 8): vad sidan är till och var klassinställningarna finns (markup med data-hash-länkar).
//            Plugga-områden har ingen (#814).
//   helsida(params) – true = vyn tar hela sidan (utan Materialets ram), t.ex. provspelet i Hitta rätt!
//   rita(sub, params) – laddar vyn med import() och ritar den i sub.app; får returnera { destroy }
// Ren data med lata importer – laddas av teacher-material.js, aldrig i bootgrafen (#271).
// test/lararsida-material.test.js kräver att varje rad finns i placeringskartan.
// ============================================================================

// Var klassinställningarna finns (sidorna under Klassen): del= = sidans val, oppen= = spelets rad. Byter adresserna ändras bara raderna här.
export const LANK = {
  elever: { hash: "#/larare/klassen/elever", text: "Klassen → Elever" },
  vadEleverna: { hash: "#/larare/klassen/ser?del=spel", text: "Klassen → Vad eleverna ser" },
  lasresan: { hash: "#/larare/klassen/ser?del=spel&oppen=lasresan", text: "Klassen → Vad eleverna ser → Läsresan" },
  ekvationsresan: { hash: "#/larare/klassen/ser?del=spel&oppen=ekvationsresan", text: "Klassen → Vad eleverna ser → Ekvationsresan" },
  brakresan: { hash: "#/larare/klassen/ser?del=spel&oppen=brakresan", text: "Klassen → Vad eleverna ser → Bråkresan" },
  schack: { hash: "#/larare/klassen/ser?del=spel&oppen=schack", text: "Klassen → Vad eleverna ser → Schack" },
};
const lank = (k) => `<a href="${LANK[k].hash}" data-hash="${LANK[k].hash}">${LANK[k].text}</a>`;

export const MATERIAL_FLIKAR = [
  {
    key: "plugga", label: "Plugga-områden", icon: "book", admin: false,
    rita: async (sub) => (await import("./teacher-content.js")).pageLarareInnehall(sub),
  },
  {
    key: "lasresan", label: "Läsresan", icon: "book", admin: false,
    under: "Så är nivåerna och världarna uppbyggda",
    hint: `Här ser du hur Läsresan är uppbyggd. Nivån ändrar du per elev under ${lank("elever")} och för hela klassen under ${lank("lasresan")}.`,
    rita: async (sub) => (await import("./teacher-material-lasresan.js")).renderLasresanInfo(sub),
  },
  {
    key: "ekvationsresan", label: "Ekvationsresan", icon: "sliders", admin: false,
    under: "Prova uppgifterna som en elev, på vilken nivå du vill",
    hint: `Här provar du uppgifterna som en elev; inget sparas. Nivån ändrar du per elev under ${lank("elever")} och för hela klassen under ${lank("ekvationsresan")}.`,
    rita: async (sub) => (await import("./ekvationsresan/larare-testlage.js")).renderEkvationsTestlage(sub),
  },
  {
    key: "brakresan", label: "Bråkresan", icon: "brak", admin: false,
    under: "Granska de 50 utmaningarna med facit, eller spela dem som en elev",
    hint: `Här testar du utmaningarna med facit; inget sparas. Rekommendationerna finns under ${lank("brakresan")}.`,
    rita: async (sub) => (await import("./brakresan/larare/testlage.js")).pageLarareBrakresan(sub),
  },
  {
    key: "hitta-ratt", label: "Hitta rätt!", icon: "pin", admin: true,
    under: "Kartområden och bilder: gör egna, redigera och provspela",
    hint: `Här hanterar du kartområden och bilder. Vilka klasser som har Hitta rätt! slår du på under ${lank("vadEleverna")}.`,
    // Provspelet (?prov=) är elevens helskärmsvy och styr hela sidan, som förut.
    helsida: (p) => Boolean(p.prov),
    rita: async (sub) => (await import("./hitta-ratt/larare/page-larare-hitta-ratt.js")).pageLarareHittaRatt(sub),
  },
  {
    key: "schack", label: "Schack", icon: "grad", admin: false,
    under: "Prova att spela mot datorn",
    hint: `Här provar du att spela mot datorn; inget sparas. Du slår på schack för en klass under ${lank("schack")}, där klassens partier och topplista också finns.`,
    rita: async (sub, params) => (await import("./schack/larare-prova.js")).renderSchackProva(sub, params),
  },
];

/** Flikarna rollen ser (admin = true/false). */
export const materialFlikar = (admin) => MATERIAL_FLIKAR.filter((f) => !f.admin || admin);

/** ?flik=-värdet → flikens rad, annars null. */
export const materialFlik = (key) => MATERIAL_FLIKAR.find((f) => f.key === key) || null;
