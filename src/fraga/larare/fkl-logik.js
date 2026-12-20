// ============================================================================
// Fråga klassen (#931, spec §5.2–§5.3): lärarsidans logik utan DOM och utan
// Firestore – formulärets tillstånd (nya frågor, mallar, formulär → det
// validateFragestund vill ha), listans gruppering, statustexter och vilka
// knappar en frågestund har, och resultatvyns räknare (#933). Testat i
// test/fraga-larare.test.js.
// ============================================================================

import { GRANS, klipp } from "../delat.js";
import { STATUS, VISNING, harSvarat } from "../fraga-modell.js";

export const HASH = "#/larare/fraga";
export const NY_HASH = `${HASH}?vy=ny`;
export const redigeraHash = (id) => `${HASH}?vy=ny&id=${encodeURIComponent(id)}`;
export const resultatHash = (id) => `${HASH}/resultat?id=${encodeURIComponent(id)}`;
export const projektorHash = (id) => `${HASH}/projektor?id=${encodeURIComponent(id)}`;

/** Spec §3 – ordagrant. */
export const ANONYM_TEXT = "Anonymt för klassen och på projektorn. Du som lärare kan inte se vem som svarat vad.";

/** localStorage: senast använda klass i formuläret (per lärarkonto). */
export const senastKlassNyckel = (uid) => `pp:larare:${uid}:fragaKlass`;

/** Röstningen börjar med så här många tomma alternativrader. */
export const START_ALTERNATIV = 2;

/** En ny, tom fråga av typen (formulärets form – fler fält än typen sparar). */
export function nyFraga(typ = "rosta", text = "") {
  return {
    typ, text,
    alternativ: Array.from({ length: START_ALTERNATIV }, () => ({ text: "", emoji: "" })),
    flera: false,
    exempel: "",
    minEtikett: "", maxEtikett: "", stil: "stjarnor",
  };
}

/** Formulärets starttillstånd. */
export function nyttFormular(classId = "") {
  return { classId, titel: "", fragor: [nyFraga()], visning: VISNING.LIVE, anonym: true, visaForElever: false };
}

/** Byt typ på en fråga: texten och de andra typernas fält ligger kvar (man kan byta tillbaka). */
export const bytTyp = (f, typ) => ({ ...f, typ });

/** Ett alternativ till (högst 8). */
export function laggTillAlternativ(f) {
  if (f.alternativ.length >= GRANS.maxAlternativ) return f;
  return { ...f, alternativ: [...f.alternativ, { text: "", emoji: "" }] };
}

/** Ta bort alternativ i (minst två rader blir kvar). */
export function taBortAlternativ(f, i) {
  if (f.alternativ.length <= GRANS.minAlternativ) return f;
  return { ...f, alternativ: f.alternativ.filter((_, j) => j !== i) };
}

/** Mallar som snabbstart (§5.3) – fyller formuläret, klass och visning ligger kvar. */
export const MALLAR = Object.freeze([
  {
    key: "fredag", namn: "Vad ska vi göra på fredag?", typ: "rosta",
    form: {
      titel: "Fredagsaktivitet",
      fragor: [{
        ...nyFraga("rosta", "Vad ska vi göra på fredag?"),
        alternativ: [
          { text: "Titta på film", emoji: "🎬" },
          { text: "Spela spel", emoji: "🎲" },
          { text: "Leka ute", emoji: "⚽" },
          { text: "Pyssla", emoji: "🎨" },
        ],
      }],
    },
  },
  {
    key: "lara", namn: "Vad vill du lära dig mer om?", typ: "onska",
    form: { titel: "", fragor: [{ ...nyFraga("onska", "Vad vill du lära dig mer om?"), exempel: "T.ex. rymden, vikingarna eller djur i havet" }] },
  },
  {
    key: "lektionen", namn: "Hur kändes lektionen?", typ: "skala",
    form: { titel: "", fragor: [{ ...nyFraga("skala", "Hur kändes lektionen?"), minEtikett: "Inte bra", maxEtikett: "Jättebra", stil: "smileys" }] },
  },
]);

/** Formuläret med mallen ifylld (nya kopior – mallen ändras aldrig). */
export function medMall(form, key) {
  const m = MALLAR.find((x) => x.key === key);
  if (!m) return form;
  return { ...form, titel: m.form.titel, fragor: structuredClone(m.form.fragor) };
}

/** En sparad fråga → formulärets form (Redigera en förberedd frågestund). */
function fragaTillForm(f) {
  const tom = nyFraga(f.typ, f.text || "");
  if (f.typ === "rosta") {
    const alt = (f.alternativ || []).map((a) => ({ text: a.text || "", emoji: a.emoji || "" }));
    while (alt.length < START_ALTERNATIV) alt.push({ text: "", emoji: "" });
    return { ...tom, alternativ: alt, flera: f.flera === true };
  }
  if (f.typ === "onska") return { ...tom, exempel: f.exempel || "" };
  if (f.typ === "skala") return { ...tom, minEtikett: f.minEtikett || "", maxEtikett: f.maxEtikett || "", stil: f.stil || "stjarnor" };
  return tom;
}

/**
 * En sparad frågestund → formulärets tillstånd. En titel som bara är första
 * frågans text (auto-fylld vid sparning) blir tom igen, så att den följer med
 * när frågan redigeras (#935).
 */
export function fsTillFormular(fs) {
  const forsta = klipp(fs.fragor?.[0]?.text || "", GRANS.titel).trim();
  const titel = fs.titel && fs.titel !== forsta ? fs.titel : "";
  return {
    classId: fs.classId, titel, fragor: (fs.fragor || []).map(fragaTillForm),
    visning: fs.visning || VISNING.LIVE, anonym: fs.anonym !== false, visaForElever: fs.visaForElever === true,
  };
}

/**
 * Formuläret → det validateFragestund/skapaFragestund vill ha: bara typens
 * egna fält per fråga. En titel som bara är första frågans text sparas tom
 * (= första frågans text, spec §5.3).
 */
export function formularTillInput(form) {
  const fragor = form.fragor.map((f) => {
    if (f.typ === "rosta") return { typ: f.typ, text: f.text, alternativ: f.alternativ, flera: f.flera === true };
    if (f.typ === "onska") return { typ: f.typ, text: f.text, exempel: f.exempel };
    if (f.typ === "skala") return { typ: f.typ, text: f.text, minEtikett: f.minEtikett, maxEtikett: f.maxEtikett, stil: f.stil };
    return { typ: f.typ, text: f.text };
  });
  return {
    classId: form.classId, titel: form.titel, fragor, visning: form.visning,
    anonym: form.anonym !== false, visaForElever: form.visaForElever === true,
  };
}

/** Felen som inte har något eget fält i formuläret (visas överst, t.ex. "Högst 10 frågor."). */
export function felUtanFalt(fel, kandaFalt) {
  return Object.entries(fel || {}).filter(([k]) => !kandaFalt.has(k)).map(([, v]) => v);
}

// ---------------------------------------------------------------- listan

/** Firestore-tid (Timestamp, Date, ms) → ms, eller null. */
export function tillMs(t) {
  if (t == null) return null;
  if (typeof t === "number") return t;
  if (typeof t.toMillis === "function") return t.toMillis();
  if (t instanceof Date) return t.getTime();
  if (typeof t.seconds === "number") return t.seconds * 1000;
  return null;
}

/**
 * Listan (§5.2): per klass i klasslistans ordning, nyast först inom klassen.
 * Bara klasser som har frågestunder; frågestunder i okända klasser hoppas över.
 * @returns {{ klass: object, lista: object[] }[]}
 */
export function grupperaPerKlass(fragestunder, klasser) {
  const per = new Map((klasser || []).map((c) => [c.id, []]));
  for (const fs of fragestunder || []) per.get(fs.classId)?.push(fs);
  return (klasser || []).filter((c) => per.get(c.id).length).map((c) => ({
    klass: c,
    // Utan skapad (serverns tid inte satt än) = alldeles ny → överst.
    lista: per.get(c.id).sort((a, b) => (tillMs(b.skapad) ?? Number.MAX_SAFE_INTEGER) - (tillMs(a.skapad) ?? Number.MAX_SAFE_INTEGER)),
  }));
}

export const STATUS_NAMN = Object.freeze({
  [STATUS.FORBEREDD]: "Förberedd", [STATUS.OPPEN]: "Öppen", [STATUS.STANGD]: "Stängd",
});

/** "Förberedd" / "Öppen · 14 av 22 har svarat" / "Stängd". `svarat` saknas = bara "Öppen". */
export function statusText(fs, { svarat, elever } = {}) {
  const namn = STATUS_NAMN[fs.status] || fs.status;
  if (fs.status !== STATUS.OPPEN || svarat == null) return namn;
  return elever ? `${namn} · ${svarat} av ${elever} har svarat` : `${namn} · ${svarat} har svarat`;
}

/** "1 fråga" / "3 frågor". */
export const antalFragorText = (n) => (n === 1 ? "1 fråga" : `${n} frågor`);

/**
 * Knapparna för en frågestund i listan, i ordning. Resultat och projektor
 * först när den har öppnats; Redigera bara medan den är förberedd (frågorna
 * låses vid öppning, reglerna).
 */
export function knappar(fs) {
  const k = [];
  if (fs.status === STATUS.FORBEREDD) k.push("oppna", "redigera");
  if (fs.status === STATUS.OPPEN) k.push("stang");
  if (fs.status === STATUS.STANGD) k.push("oppnaIgen");
  if (fs.status !== STATUS.FORBEREDD) k.push("resultat", "projektor");
  k.push("kopiera", "radera");
  return k;
}

// ---------------------------------------------------------------- resultatvyn (#933, §5.4)

/** "14 av 22 har svarat" (utan elevantal: "14 har svarat"). */
export const svaratText = (svarat, elever) => (elever ? `${svarat} av ${elever} har svarat` : `${svarat} har svarat`);

/** Uid för eleverna som besvarat minst en fråga (svarsdokumentens id). */
export function svaradeUid(svarDocs, fragor) {
  return new Set((svarDocs || []).filter((d) => d && harSvarat(d.svar, fragor)).map((d) => d.id));
}

/**
 * Klassens elever som inte svarat än, A–Ö (bara när frågestunden inte är
 * anonym – vyn anropar den aldrig annars). Elever utan namn heter "Okänd elev".
 * @param {string[]} studentIds klassens elever
 * @param {Set<string>} svarade svaradeUid(...)
 * @param {Record<string, string>} namn uid → namn
 * @returns {{ id: string, namn: string }[]}
 */
export function harInteSvarat(studentIds, svarade, namn) {
  return [...new Set(studentIds || [])].filter((id) => !svarade.has(id))
    .map((id) => ({ id, namn: namn[id] || "Okänd elev" }))
    .sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
}
