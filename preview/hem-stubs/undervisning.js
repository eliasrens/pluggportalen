// ============================================================================
// Sådd för preview/preview-hem.html (#996): Läxor, Fråga klassen och avslutade
// Live-matcher, så att alla sidor under Undervisning har något att visa.
//   * läxor i 4A och 4B: den här veckan, nästa vecka, dold, äldre och arkiverad,
//     med elevernas bockar
//   * frågestunder: en öppen med svar, en förberedd och två stängda
//   * tre avslutade Live-matcher (Guldrushen, Snilleblixten och Klassmatchen)
// Hem läser inget av det här, så läsningarna på Hem är de samma (15 och 9).
// ============================================================================

const DAG = 864e5;
const ts = (ms) => ({ seconds: Math.floor(ms / 1000), nanoseconds: 0, toMillis: () => ms, toDate: () => new Date(ms) });
/** Kl. 08 på dagen `n` dagar från i dag. */
const dagen = (n) => ts(new Date(new Date().setHours(8, 0, 0, 0)).getTime() + n * DAG);
const ELEVER = {
  "4a": ["alva", "bilal", "cleo", "dante", "ebba", "fadi", "gry"],
  "4b": ["hugo", "ines", "jonas", "klara", "liam", "maja"],
};

/** @param {(path:string, data:object) => void} satt */
export function seed(satt) {
  const laxa = (id, classId, o, klara = 0) => {
    satt(`laxor/${id}`, {
      classId, createdBy: "stub-admin", titel: "", amne: null, beskrivning: "", bilagor: [], arkiverad: false, myntPa: true,
      synligFran: dagen(-7), klarTill: dagen(1), skapad: dagen(-7), andrad: dagen(-7), ...o,
    });
    ELEVER[classId].slice(0, klara).forEach((n) => satt(`laxor/${id}/elev/stub-${n}`, { klar: true, klarAt: dagen(0), classId }));
  };
  const fil = (filnamn, mime) => ({ id: "b1", typ: "pdf", filnamn, mime, sokvag: `laxor/4a/stub/${filnamn}`, storlek: 48000 });
  const GLOSOR = { id: "b1", typ: "glosor", fran: "Svenska", till: "Engelska", par: [["häst", "horse"], ["ko", "cow"], ["får", "sheep"], ["en lång väg hem", "a long way home"]].map(([a, b]) => ({ a, b })) };
  const lank = (url, rubrik) => ({ typ: "lank", url, rubrik });
  laxa("lx-vik", "4a", { titel: "Läs om vikingarnas gudar", amne: "SO", beskrivning: "Läs sidorna 24–27 och svara på frågorna.\n\nSkriv svaren i din skrivbok.", klarTill: dagen(1), bilagor: [lank("https://www.example.com/vikingar", "Vikingarnas gudar")] }, 4);
  laxa("lx-brak", "4a", { titel: "Öva på bråk", amne: "Matte", beskrivning: "Räkna uppgift 1–12.", klarTill: dagen(3), bilagor: [fil("brak.pdf", "application/pdf")] }, 1);
  laxa("lx-bok", "4a", { titel: "Läs 20 minuter i din bänkbok", amne: "Svenska", klarTill: dagen(8), bilagor: [fil("bokhylla.png", "image/png")] });
  laxa("lx-glosor", "4a", { titel: "Glosor vecka 2", amne: "Engelska", synligFran: dagen(4), klarTill: dagen(11), bilagor: [GLOSOR, { id: "b2", typ: "tabell", tabeller: [6, 7], division: true, mal: 20 }, { id: "b3", typ: "text", text: "Öva högt med en kompis.\n\n- fem ord om dagen\n- **förhör** varandra" }] });
  laxa("lx-gammal", "4a", { titel: "Skriv en berättelse om höstlovet", amne: "Svenska", klarTill: dagen(-15) }, 7);
  laxa("lx-gammal2", "4a", { titel: "Multiplikation: tabell 6 och 7", amne: "Matte", klarTill: dagen(-22) }, 5);
  laxa("lx-arkiv", "4a", { titel: "Ta med ett foto", amne: null, klarTill: dagen(-40), arkiverad: true }, 6);
  laxa("lx-4b", "4b", { titel: "Läs kapitel 3", amne: "Svenska", klarTill: dagen(2) }, 3);

  const stund = (id, classId, status, o) => satt(`fragestunder/${id}`, {
    classId, status, createdBy: "stub-admin", visning: "live", anonym: true, visaForElever: false, karnaVersion: 1,
    skapad: dagen(-1), ...(status === "forberedd" ? {} : { oppnad: dagen(0) }), ...(status === "stangd" ? { stangd: dagen(0) } : {}), ...o,
  });
  const FREDAG = { id: "f1", typ: "rosta", text: "Vad ska vi göra på fredag?", alternativ: [
    { text: "Titta på film", emoji: "🎬" }, { text: "Spela spel", emoji: "🎲" }, { text: "Leka ute", emoji: "⚽" }, { text: "Pyssla", emoji: "🎨" }] };
  const VECKAN = { id: "f2", typ: "skala", text: "Hur kändes veckan?", minEtikett: "Inte bra", maxEtikett: "Jättebra", stil: "smileys" };
  const svara = (id, classId, n, svar) => ELEVER[classId].slice(0, n).forEach((e, i) =>
    satt(`fragestunder/${id}/svar/stub-${e}`, { elevId: `stub-${e}`, classId, svar: svar(i), uppdaterad: dagen(0) }));
  stund("fs-fredag", "4a", "oppen", { titel: "Fredag och veckan", fragor: [FREDAG, VECKAN] });
  svara("fs-fredag", "4a", 5, (i) => ({ f1: [i % 3], f2: 3 + (i % 3) }));
  stund("fs-lara", "4a", "forberedd", { titel: "Vad vill du lära dig mer om?", fragor: [{ id: "f1", typ: "onska", text: "Vad vill du lära dig mer om?", exempel: "rymden" }] });
  stund("fs-bok", "4a", "stangd", { titel: "Vilken bok ska vi läsa högt?", visning: "tyst", skapad: dagen(-9), oppnad: dagen(-9), stangd: dagen(-9),
    fragor: [{ ...FREDAG, text: "Vilken bok ska vi läsa högt?", alternativ: [{ text: "Bröderna Lejonhjärta", emoji: "🦁" }, { text: "Pippi", emoji: "🐴" }] }] });
  svara("fs-bok", "4a", 7, (i) => ({ f1: [i % 2] }));
  stund("fs-4b", "4b", "stangd", { titel: "Klassens lag", skapad: dagen(-12), oppnad: dagen(-12), stangd: dagen(-12), fragor: [FREDAG] });
  svara("fs-4b", "4b", 6, (i) => ({ f1: [i % 4] }));

  [["Tiokampen", "4a", 6], ["Fredagsmatch", "4b", 13], ["Första matchen", "4a", 27]].forEach(([name, cid, dagar], i) => satt(`liveSessions/l-klar${i}`, {
    name, status: "finished", gameMode: "quiz", participatingClassIds: [cid], classNames: { [cid]: cid.toUpperCase() }, durationSeconds: 600,
    createdBy: "stub-admin", createdByName: "Elias", createdAt: dagen(-dagar), startedAt: dagen(-dagar), finishedAt: dagen(-dagar),
    result: { winner: cid, winnerClasses: [cid], totalCorrect: 84 - i * 9, perClass: { [cid]: { correct: 84 - i * 9, incorrect: 12, players: 6, divisor: 6, score: 14 } } },
  }));
  // De två senaste matcherna: resultat per elev och uppgift i Guldrushen och Snilleblixten.
  const uppgifter = (cid) => ["6 × 7", "7 × 8", "3 × 4", "8 × 9"].map((text, i) => {
    const [x, y] = text.split(" × ").map(Number), r = { answered: 6, correct: [4, 2, 6, 3][i] };
    return { index: i, nr: i + 1, key: `m:${x}x${y}`, text, statKeys: [`t${x}`, `t${y}`], ...r, byClass: { [cid]: r } };
  });
  const resultat = (cid, saldo) => {
    const ranking = ELEVER[cid].slice(0, 6).map((e, i) => ({
      uid: `stub-${e}`, name: e[0].toUpperCase() + e.slice(1), classId: cid, rank: i + 1, correct: 12 - i, incorrect: i, answered: 12, chests: 9 - i, [saldo]: 940 - i * 130,
    }));
    return {
      ranking, totalCorrect: 57, totalGold: 3690, classGold: { [cid]: 3690 }, questionsPlayed: 4, perQuestion: uppgifter(cid),
      rewards: Object.fromEntries(ranking.map((p) => [p.uid, { total: 60 - p.rank * 5 }])),
    };
  };
  [["l-klar0", "guldrush", "4a", "gold", 6], ["l-klar1", "snilleblixt", "4b", "points", 13]].forEach(([id, format, cid, saldo, dagar], i) => satt(`liveSessions/${id}`, {
    name: ["Tiokampen", "Fredagsmatch"][i], status: "finished", format, gameMode: "multiplication_0_10", answerKind: "free",
    participatingClassIds: [cid], classNames: { [cid]: cid.toUpperCase() }, ...(i ? { questionCount: 4 } : { durationSeconds: 600 }),
    createdBy: "stub-admin", createdByName: "Elias", createdAt: dagen(-dagar), startedAt: dagen(-dagar), finishedAt: dagen(-dagar), rewardsPaidAt: dagen(-dagar),
    result: resultat(cid, saldo),
  }));
}
