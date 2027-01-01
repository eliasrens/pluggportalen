// ============================================================================
// Lärarsidan, förslag (#986): sorteringen ur uppdragets §2. Samma i alla tre
// förslagen. `ritad` = sidan finns i skissen. De andra visar vad som hamnar där
// (§3), så att Elias kan svara på "ligger något på fel plats i menyn?".
// ============================================================================

export const GRUPPER = [
  { id: "start", namn: "", sidor: [{ id: "hem", namn: "Hem", ikon: "home", ritad: true }] },
  { id: "klassen", namn: "Klassen", ikon: "users", sidor: [
    { id: "hur", namn: "Hur går det?", ikon: "chart", har: ["Det som sticker ut: vem har inte övat, vem har fastnat", "Ämnen och Per område, med elevens bästa i Havshoppet i varje område", "Prov", "Ett spel i taget, valt i en rullgardin i stället för tio flikar"] },
    { id: "elever", namn: "Elever", ikon: "users", ritad: true },
    { id: "ser", namn: "Vad eleverna ser", ikon: "eye", ritad: true },
    { id: "schema", namn: "Schema och fokus", ikon: "calendar", har: ["Fokusläget överst, med vad som är låst just nu", "Veckoschemat, måndag till fredag"] },
    { id: "klasscentret", namn: "Klasscentret", ikon: "school", har: ["Insamling och kassa", "Pokaler", "Rummet: vem som får inreda"] },
  ] },
  { id: "undervisning", namn: "Undervisning", ikon: "clipboard", sidor: [
    { id: "laxor", namn: "Läxor", ikon: "bag", ritad: true },
    { id: "prov", namn: "Prov", ikon: "clipboard", marke: 6, har: ["Att rätta, överst", "Mina prov", "Provtillfällen"] },
    { id: "live", namn: "Live", ikon: "bolt", har: ["Starta en match: Klassmatchen, Snilleblixten, Guldrushen, Datakuppen, Meteorstormen och Kurragömma", "Matcher som pågår", "Tidigare matcher"] },
    { id: "fraga", namn: "Fråga klassen", ikon: "chat", har: ["Ny fråga: rösta, önska eller tyck till", "Klassens frågor"] },
    { id: "matte", namn: "Mattematchen", ikon: "trophy", har: ["Skapa, pausa och avsluta en tävlingsperiod", "Resultat"] },
  ] },
  { id: "material", namn: "Material", ikon: "book", sidor: [
    { id: "plugga", namn: "Plugga-områden", ikon: "book", har: ["Allt material och ditt eget, per ämne", "Nytt område", "Ämnestexter och fler frågor"] },
    { id: "spel", namn: "Spel och resor", ikon: "sparkle", har: ["Prova själv: Läsresan, Ekvationsresan, Bråkresan, Schack och Hitta rätt!"] },
  ] },
  { id: "admin", namn: "Admin", ikon: "key", sidor: [
    { id: "klasser", namn: "Klasser", ikon: "school", har: ["Skapa, döp om och ta bort klass i en lista"] },
    { id: "konton", namn: "Lärarkonton", ikon: "key", har: ["Nytt konto", "Byt lösenord, byt roll, stäng av"] },
    { id: "sasong", namn: "Säsong", ikon: "sparkle", har: ["Sommar, höst, jul och Halloween", "Slutdatum"] },
  ] },
];
export const SIDOR = GRUPPER.flatMap((g) => g.sidor.map((s) => ({ ...s, grupp: g.id })));
export const sida = (id) => SIDOR.find((s) => s.id === id) || SIDOR[0];
export const grupp = (id) => GRUPPER.find((g) => g.id === id);
/** De fyra sidorna som går att jämföra. */
export const RITADE = SIDOR.filter((s) => s.ritad);
