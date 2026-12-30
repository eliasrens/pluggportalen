// ============================================================================
// Lärarsidan, förslag (#986): påhittad data. Inga riktiga elever, klasser eller
// konton. Alla tre förslagen ritar samma data, så att bara upplägget skiljer.
// Idag är alltid onsdag 20 januari, vecka 3, så att skärmdumparna blir lika.
// ============================================================================

export const LARARE = { namn: "Kim Berg", initialer: "KB", roll: "Admin" };
export const IDAG = "Onsdag 20 januari, vecka 3";

const NAMN = {
  "4A": "Agnes D,Albin K,Alma R,Axel T,Bianca M,Charlie O,Daniela P,Edvin S,Elina V,Folke A,Greta H,Hampus J,Ida N,Jonna E,Kasper B,Lea F,Malte G,Nadja I,Oskar L,Petra U,Rasmus Y,Signe C,Tindra Ö,Viggo Å",
  "4B": "Alva B,Anton E,Aya H,Benjamin F,Cornelia S,Dante L,Ebba N,Elis T,Filippa G,Gustav R,Hedda A,Hugo M,Isak P,Jasmin K,Klara J,Leo V,Lova D,Milo C,Nour I,Olle Ö,Saga W,Theo Å,Vera U,Yusuf O",
  "5A": "Adam F,Amira L,Astrid P,Casper N,Clara E,Elton G,Emil H,Ester K,Fatima R,Frank S,Hanna B,Idris M,Iris T,Julian A,Kajsa V,Liam D,Lykke J,Max O,Moa C,Nils I,Ronja U,Samir W,Tilde Y,Wilmer Ö",
  "5B": "Alfred G,Amanda S,Arvid M,Celine B,Colin H,Disa K,Elvira L,Erik N,Freja P,Gabriel T,Hilda F,Ivar R,Joline V,Kian A,Linn O,Lukas E,Maja D,Noel J,Otto C,Rut I,Selma Y,Tage U,Uma W,Vincent Å",
};

/** Klassens områden i Plugga. `har` = innehåll som tänder särskilda spel. */
export const OMRADEN = [
  { id: "vikingatiden", namn: "Vikingatiden", amne: "SO", har: ["tidslinje", "texter"] },
  { id: "medeltiden", namn: "Medeltiden", amne: "SO", har: ["tidslinje", "texter"] },
  { id: "norden", namn: "Nordens länder", amne: "SO", har: ["texter"] },
  { id: "multiplikation", namn: "Multiplikation 0–10", amne: "Matte", har: ["tal"] },
  { id: "brak", namn: "Bråkens grunder", amne: "Matte", har: ["tal"] },
  { id: "kroppen", namn: "Kroppen", amne: "NO", har: ["texter"] },
  { id: "family", namn: "Family and friends", amne: "Engelska", har: [] },
  { id: "sjljudet", namn: "Stavning: sj-ljudet", amne: "Svenska", har: [] },
];

export const KLASSER = [
  { id: "4A", ovat: 19, fokus: { mal: "Vikingatiden", till: "10.40" }, schema: true, omraden: ["vikingatiden", "multiplikation"] },
  { id: "4B", ovat: 15, fokus: null, schema: true, omraden: ["vikingatiden", "multiplikation", "kroppen"] },
  { id: "5A", ovat: 21, fokus: null, schema: false, omraden: ["medeltiden", "brak"] },
  { id: "5B", ovat: 12, fokus: null, schema: false, omraden: ["medeltiden", "brak", "family"] },
];
export const klass = (id) => KLASSER.find((k) => k.id === id) || KLASSER[1];
export const omrade = (id) => OMRADEN.find((o) => o.id === id);
export const klassOmraden = (id) => klass(id).omraden.map(omrade);

const enkel = (s) => s.toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o");
const DJUR = ["räv", "uggla", "björn", "igelkott", "lodjur", "säl", "tupp", "älg"];
const SAK = ["moln", "sten", "vinter", "skog", "sjö", "stjärna"];

/** 24 elever per klass. Nivåer, mynt och lösenord räknas fram ur platsen i listan. */
export const ELEVER = Object.fromEntries(Object.entries(NAMN).map(([k, rad]) => [k, rad.split(",").map((namn, i) => ({
  id: enkel(namn.replace(" ", ".")), namn, anv: enkel(namn.replace(" ", ".")),
  losen: `${SAK[(i * 5) % 6]}-${DJUR[(i * 3) % 8]}-${20 + ((i * 7) % 70)}`,
  mynt: 40 + ((i * 137) % 460), las: 1 + ((i * 3 + 2) % 8), ekv: 1 + ((i * 5 + 1) % 6),
  matchdagen: i % 9 === 4,
}))]));
export const elev = (k, id) => ELEVER[k].find((e) => e.id === id) || null;

/** Att göra, samma rader som Hem visar i dag. `pagar` = något som är igång just nu. */
export const ATT_GORA = [
  { id: "r1", typ: "ratta", klass: "4B", ikon: "pencil", titel: "4 prov att rätta", text: "Vikingatiden, avstämning", knapp: "Rätta" },
  { id: "r2", typ: "ratta", klass: "5A", ikon: "pencil", titel: "2 prov att rätta", text: "Medeltiden, omprov", knapp: "Rätta" },
  { id: "o1", typ: "oppet", klass: "5B", ikon: "clipboard", pagar: true, titel: "Provet är öppet", text: "Bråk, diagnos. 17 av 24 har lämnat in", knapp: "Öppna" },
  { id: "f1", typ: "fokus", klass: "4A", ikon: "lock", pagar: true, titel: "Fokusläget är på", text: "Låst till Vikingatiden till 10.40", knapp: "Stäng av" },
  { id: "l1", typ: "live", klass: "4B", ikon: "bolt", pagar: true, titel: "Live-match väntar i lobbyn", text: "Klassmatchen mot 4A", knapp: "Öppna" },
  { id: "i1", typ: "inaktiva", klass: "4B", ikon: "users", titel: "3 elever har inte övat på 2 veckor", text: "Dante, Klara och Milo", knapp: "Visa" },
  { id: "i2", typ: "inaktiva", klass: "5B", ikon: "users", titel: "2 elever har inte övat på 2 veckor", text: "Arvid och Rut", knapp: "Visa" },
];

export const SNABBVAL = [
  { namn: "Ny läxa", ikon: "bag" }, { namn: "Starta Live", ikon: "bolt" }, { namn: "Ny fråga", ikon: "chat" },
  { namn: "Nytt prov", ikon: "clipboard" }, { namn: "Fokusläge", ikon: "lock" },
];

// --- Läxor --------------------------------------------------------------------
const bas = (kap, tab, omr, sidor) => [
  { id: "x1", vecka: 3, dag: 3, datum: "21 jan", titel: `Läsläxa: kapitel ${kap}`, amne: "Svenska", bilagor: ["Text"], klara: 14 },
  { id: "x2", vecka: 3, dag: 4, datum: "22 jan", titel: `Gångertabellen ${tab}`, amne: "Matte", bilagor: ["Gångertabell"], klara: 9 },
  { id: "x3", vecka: 4, dag: 1, datum: "26 jan", titel: "Glosor: Family", amne: "Engelska", bilagor: ["Glosor"], klara: 2 },
  { id: "x4", vecka: 4, dag: 3, datum: "28 jan", titel: `${omr}: läs sidorna ${sidor}`, amne: "SO", bilagor: ["PDF", "Länk"], klara: 0, syns: "Syns från 22 jan" },
  { id: "x5", vecka: 2, dag: 3, datum: "14 jan", titel: `Läsläxa: kapitel ${kap - 1}`, amne: "Svenska", bilagor: ["Text"], klara: 22 },
  { id: "x6", vecka: 2, dag: 4, datum: "15 jan", titel: "Gångertabellen 6", amne: "Matte", bilagor: ["Gångertabell"], klara: 24 },
];
const LAXOR = {
  "4A": bas(5, "7", "Vikingatiden", "20–23"), "4B": bas(3, "7 och 8", "Vikingatiden", "24–27"),
  "5A": bas(8, "11", "Medeltiden", "40–44"), "5B": bas(7, "12", "Medeltiden", "36–39"),
};
export const laxor = (k) => LAXOR[k];
export const VECKOR = [
  { nr: 3, namn: "Den här veckan", spann: "18–22 januari", dagar: ["18", "19", "20", "21", "22"] },
  { nr: 4, namn: "Nästa vecka", spann: "25–29 januari", dagar: ["25", "26", "27", "28", "29"] },
];
export const FORRA = { nr: 2, namn: "Förra veckan", spann: "11–15 januari" };
export const DAGAR = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag"];
/** Eleverna som inte är klara med läxan (förnamn). */
export const inteKlara = (k, l) => ELEVER[k].map((e, i) => [(i * 11 + l.dag * 5) % 24, e.namn.split(" ")[0]])
  .sort((a, b) => a[0] - b[0]).slice(0, 24 - l.klara).map((x) => x[1]).sort((a, b) => a.localeCompare(b, "sv"));
