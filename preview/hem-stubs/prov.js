// ============================================================================
// Sådd för preview/preview-hem.html (#996): proven, så att alla delar under Prov
// har något att visa: ett prov med alla frågetyper, elevernas svar i två provtillfällen
// (ett öppet med en pausad elev, ett avslutat) och ett förberett tillfälle.
// Hem läser inget av det här, så läsningarna på Hem är de samma (15 och 9).
// ============================================================================

const ts = (msSedan) => {
  const ms = Date.now() - msSedan;
  return { seconds: Math.floor(ms / 1000), nanoseconds: 0, toMillis: () => ms, toDate: () => new Date(ms) };
};
const FRAGOR = [
  { id: "a1", typ: "avsnitt", titel: "Del 1 – Begrepp", instruktion: "Svara kort." },
  { id: "q1", typ: "flerval", fraga: "Var låg Birka?", alternativ: ["Björkö", "Gotland", "Öland"], ratt: 0, poang: 1 },
  { id: "q2", typ: "flerval-flera", fraga: "Vilka är vikingastäder?", alternativ: ["Birka", "Hedeby", "Paris", "Rom"], ratt: [0, 1], poang: 2 },
  { id: "q3", typ: "santfalskt", fraga: "Vikingar hade horn på hjälmarna.", ratt: false, poang: 1 },
  { id: "q4", typ: "kortsvar", fraga: "Vad hette handelsstaden?", godkanda: ["Birka", "Björkö"], poang: 1 },
  { id: "q5", typ: "lucktext", fraga: "Fyll i.", lucktext: "Vikingarna seglade till [[Miklagård|Konstantinopel]] och [[Bagdad]].", poang: 2 },
  { id: "a2", typ: "avsnitt", titel: "Del 2 – Resonera", instruktion: "Skriv med egna ord." },
  { id: "t1", typ: "text", titel: "Birka", brodtext: "Birka var en handelsstad på Björkö." },
  { id: "q6", typ: "para", fraga: "Para ihop.", poang: 3, par: [{ vanster: "Tor", hoger: "Åska" }, { vanster: "Oden", hoger: "Visdom" }, { vanster: "Freja", hoger: "Kärlek" }] },
  { id: "q7", typ: "ordna", fraga: "Sätt i tidsordning.", saker: ["Stenåldern", "Bronsåldern", "Järnåldern", "Vikingatiden"], poang: 4 },
  { id: "q8", typ: "fritext", fraga: "Beskriv livet på en vikingagård.", poang: 4, bedomningsstod: "Nämner djur, hus och arbete.", kriterier: ["1 p: nämner djuren", "+1 p: förklarar arbetet"] },
];
const ENKLA = [
  { id: "q1", typ: "flerval", fraga: "Vad är hälften av 1/2?", alternativ: ["1/4", "1/3", "1"], poang: 1 },
  { id: "q2", typ: "kortsvar", fraga: "Hur mycket är 1/2 + 1/4?", poang: 1 },
  { id: "q3", typ: "fritext", fraga: "Förklara varför 2/4 är lika mycket som 1/2.", poang: 4 },
];
const FACIT = { q1: { ratt: 0 }, q2: { godkanda: ["3/4", "tre fjärdedelar"] } };

/** @param {(path:string, data:object) => void} satt */
export function seed(satt) {
  const eget = (id, namn, agare, o = {}) => satt(`prov/${id}`, {
    namn, amne: "SO", arskurs: "ak4", createdBy: agare, createdByName: agare === "stub-admin" ? "Elias" : "Årskurs 4",
    installningar: { poang: true, visaPoang: true, tidsgransMin: 40 }, fragor: FRAGOR, skapad: ts(20 * 864e5), uppdaterad: ts(2 * 864e5), ...o,
  });
  eget("p-stor", "Vikingatiden – slutprov", "stub-arskurs");
  eget("p-lasforstaelse", "Läsförståelse: Bröderna Lejonhjärta", "stub-arskurs", { amne: "Svenska", fragor: FRAGOR.slice(1, 5), uppdaterad: ts(5 * 864e5) });
  eget("p-stor-admin", "Kroppen", "stub-admin", { amne: "NO", uppdaterad: ts(4 * 864e5) });

  const svara = (t, classId, namn, o) => namn.forEach((n, i) => satt(`provTillfallen/${t}/svar/stub-${n}`, {
    elevId: `stub-${n}`, classId, inlamnad: true, inlamnadNar: "elev", startad: ts(15 * 6e4), senastSparad: ts(2 * 6e4),
    svar: { q1: i % 3 === 2 ? 1 : 0, q2: ["3/4", "tre fjärdedelar", "2/6"][i % 3], q3: i % 2 ? "För att två fjärdedelar är hälften av fyra." : "Det är samma bit av tårtan." }, ...o(i),
  }));
  // 4A skriver Bråk just nu: två har lämnat in, två skriver och en är pausad.
  svara("t-brak-4a", "4a", ["alva", "bilal", "cleo", "dante", "ebba"], (i) => (i < 2 ? {}
    : { inlamnad: false, inlamnadNar: null, svar: { q1: 0 }, ...(i === 4 ? { pausad: true, pausadAt: ts(3 * 6e4), pausOrsak: "helskarm" } : {}) }));
  satt("provTillfallen/t-brak-4a/privat/facit", { facit: FACIT });
  // 4A:s gamla prov är avslutat och rättat.
  svara("t-vik-4a", "4a", ["alva", "bilal", "cleo", "dante", "ebba", "fadi", "gry"], () => ({}));
  satt("provTillfallen/t-vik-4a/privat/facit", { facit: FACIT });

  const tf = (id, classId, status, namn, o) => satt(`provTillfallen/${id}`, {
    provId: "p-stor", provNamn: namn, classId, createdBy: "stub-arskurs", createdByName: "Årskurs 4", status, fragor: ENKLA,
    installningar: { poang: true }, tidsgransMin: 40, helskarm: true, fokus: { pa: true, doljOvrigt: true }, skapad: ts(864e5), ...o,
  });
  tf("t-forberett-4a", "4a", "forberett", "Vikingatiden – slutprov", {});
  tf("t-gammalt-4b", "4b", "stangt", "Läsförståelse: Bröderna Lejonhjärta", {
    skapad: ts(30 * 864e5), oppnad: ts(30 * 864e5), stangd: ts(30 * 864e5), rattStatus: { antal: 6, rattade: 6, tillbaka: 6 }, attRatta: false });
}
export { ENKLA, FACIT };
