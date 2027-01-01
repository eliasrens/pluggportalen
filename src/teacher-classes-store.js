// ============================================================================
// Pluggporten – lärarsidan: klassvyns sid-store (teacher-classes-store.js)
// ----------------------------------------------------------------------------
// Issue #440 (epic #438): EN store per besök på #/larare/klasser. Master-listan
// och detaljytan läser härifrån och ritas om via subscribe/notify – att växla
// klass är därför en ren state-ändring (inga nya klass-/elevläsningar, ingen
// route-omritning).
//
// Klassobjekten är SAMMA instanser som sektionerna muterar in-place (namn,
// studentIds, assignedAreas, areaModes, hiddenVillages – även ANDRA klassers
// vid "dölj för alla" (#391), hiddenModules, lock). Gör aldrig kopior (X-06).
//
// Ren modul: ingen DOM, inga statiska data-importer (data-lagret injiceras) så
// logiken kan testas i node (test/teacher-classes-store.test.js). Laddas bara
// dynamiskt (via teacher-classes-page.js) – aldrig i den statiska bootgrafen.
// ============================================================================

/** Nyckeln för vald klass innan något konto är känt. Annars har kontot sin egen, se nyckel(). */
export const SELECTED_KEY = "pp:larare:klass";

// Den valda klassen gäller på hela lärarsidan (#994): menyn och sidorna läser och byter den här.
// Webbläsarfliken minns sitt eget val, så att två flikar kan ha var sin klass och valet fungerar
// även när lagringen är spärrad. localStorage är vad nästa besök börjar med.
// Varje lärarkonto har sitt eget val, så att nästa lärare vid samma dator inte börjar i den förras klass (#999).
let vald = null, konto = "";
const lyssnare = new Set();
const nyckel = () => (konto ? `pp:larare:${konto}:klass` : SELECTED_KEY);

/** Kontot som är inloggat ("" = inget). Byts det glöms valet och det som skulle lämnas till nästa sida. */
export function valjKonto(uid) {
  if (konto === (uid || "")) return;
  konto = uid || "";
  vald = null;
  OVERLAMNING.creds.clear();
  OVERLAMNING.flashes.clear();
}

/** Den valda klassens id: flikens val, annars det förra besökets. */
export function readSavedClass() {
  if (vald) return vald;
  try {
    return localStorage.getItem(nyckel());
  } catch {
    return null;
  }
}

/** Välj klass på hela lärarsidan (null = glöm, t.ex. en borttagen klass). Lyssnarna får veta det direkt. */
export function saveClass(id) {
  vald = id || null;
  try {
    if (id) localStorage.setItem(nyckel(), id);
    else localStorage.removeItem(nyckel());
  } catch {}
  for (const fn of [...lyssnare]) fn(vald);
}

/** fn(id) när klassen väljs, och fn(null) när klasslistan har ändrats. Svarar med en funktion som slutar lyssna. */
export function onKlass(fn) {
  lyssnare.add(fn);
  return () => lyssnare.delete(fn);
}

/** En klass har fått nytt namn eller tagits bort: menyn läser om listan. */
export function klasserAndrade() {
  for (const fn of [...lyssnare]) fn(null);
}

const norm = (s) => String(s ?? "").trim().toLocaleLowerCase("sv");

/** Klass ur ?klass= – id först, annars namnet utan skiftlägeskänslighet ("4B"). */
export function hittaKlass(classes, q) {
  q = String(q ?? "").trim(); // blankt ?klass=%20 matchar ingen klass utan namn (#804 F2)
  if (!q) return null;
  return classes.find((c) => c.id === q) || classes.find((c) => norm(c.name) === norm(q)) || null;
}

/** Klassen som gäller: adressens (?klass=), annars den valda, annars den första i listan. */
export function gallandeKlass(classes, klass = null) {
  return hittaKlass(classes, klass) || hittaKlass(classes, readSavedClass()) || sortClasses(classes)[0] || null;
}

/** Klasserna vars namn (eller id) innehåller söktexten. Tom text → alla. */
export function filtreraKlasser(classes, text) {
  const t = norm(text);
  return t ? classes.filter((c) => norm(c.name || c.id).includes(t) || norm(c.id).includes(t)) : classes;
}

/** Klasser i visningsordning: `order`, sedan namn (sv) – samma regel som förr (K-10). */
export function sortClasses(classes) {
  return classes
    .slice()
    .sort(
      (a, b) =>
        (Number(a.order) || 0) - (Number(b.order) || 0) ||
        String(a.name || "").localeCompare(String(b.name || ""), "sv")
    );
}

/** "N elev/elever" för en klass (K-11). */
export function countLabel(n) {
  return `${n} elev${n === 1 ? "" : "er"}`;
}

/** Antal elever i en klass. */
export function studentCount(cls) {
  return Array.isArray(cls?.studentIds) ? cls.studentIds.length : 0;
}

/**
 * Vilken klass/sektion ska visas när sidan öppnas? URL-query → sessionStorage →
 * första klassen. Okända id:n/sektioner faller tillbaka tyst.
 * @param {Array} classes
 * @param {{klass?:string|null, sektion?:string|null, saved?:string|null, sections:string[]}} o
 */
export function pickInitial(classes, { klass = null, sektion = null, saved = null, sections = [] } = {}) {
  const ids = new Set(classes.map((c) => c.id));
  const first = sortClasses(classes)[0];
  const id = ids.has(klass) ? klass : ids.has(saved) ? saved : first ? first.id : null;
  const section = sections.includes(sektion) ? sektion : sections[0] || null;
  return { id, section };
}

/** Hash som speglar valet (läses av pickInitial vid omladdning). base = sidlägets route (#679). */
export function classesHash(id, section, base = "#/larare/klasser") {
  if (!id) return base;
  const q = new URLSearchParams({ klass: id });
  if (section) q.set("sektion", section);
  return `${base}?${q}`;
}

/**
 * Hämtar ämnen + deras områden en gång (K-15, flyttad oförändrad ur
 * teacher-classes.js): ämnen utan områden filtreras bort.
 * @param {{getSubjects:Function, getAreas:Function}} data
 */
export async function loadLibraryFrom(data) {
  const subjects = await data.getSubjects();
  const withAreas = await Promise.all(
    subjects.map(async (subj) => ({ ...subj, areas: await data.getAreas(subj.id) }))
  );
  const lib = withAreas.filter((subj) => subj.areas.length > 0);
  // Hem (#807) visar klassernas områden med namn utan att läsa biblioteket:
  // namnen sparas i webbläsaren när biblioteket ändå laddas här.
  try {
    const namn = Object.fromEntries(lib.flatMap((s) => s.areas.map((a) => [`${s.id}/${a.id}`, a.name || a.id])));
    localStorage.setItem("pp:larare:omradesnamn", JSON.stringify(namn));
  } catch { /* ingen lagring – Hem visar id:t snyggat */ }
  return lib;
}

/**
 * Överlämning mellan sidor (#805): Admin → Skapa klass lämnar nyss skapade
 * lösenord (X-08) och "✓ Klassen skapades" till nästa sida under Klassen, som
 * tar dem EN gång när dess store skapas. classId → värde.
 */
export const OVERLAMNING = { creds: new Map(), flashes: new Map() };

/**
 * Skapa sid-storen.
 * @param {{classes:Array, students:Array, loadLibrary:Function}} o
 *   classes/students muteras in-place (delade referenser), loadLibrary → Promise.
 */
export function createClassStore({ classes, students, loadLibrary }) {
  const subs = new Set();
  let libraryPromise = null;
  const creds = new Map(OVERLAMNING.creds);
  const flashes = new Map(OVERLAMNING.flashes);
  OVERLAMNING.creds.clear();
  OVERLAMNING.flashes.clear();

  const store = {
    classes,
    // Delad, muterbar referens – medlemshanteraren pushar/plockar elever här.
    state: { students, classes },
    selectedId: null,
    section: null,
    // true = detaljytan visar "Skapa en ny klass" (lead-beslut D-4).
    creating: false,
    // classId → senast skapade konton med klartextlösen (X-08), tills läraren stänger.
    creds,
    // classId → engångsmeddelande (HTML) överst i detaljytan, t.ex. "✓ Klassen skapades".
    flashes,

    sorted: () => sortClasses(classes),
    get: (id) => classes.find((c) => c.id === id) || null,
    selected: () => (store.creating ? null : store.get(store.selectedId)),

    /** Välj klass (och ev. sektion). Lämnar skapa-läget. */
    select(id, section) {
      store.creating = false;
      store.selectedId = id;
      if (section) store.section = section;
      store.notify();
    },
    setSection(key) {
      store.section = key;
      store.notify();
    },
    showCreate() {
      store.creating = true;
      store.notify();
    },
    /** Ny klass läggs till i SAMMA array (sektioner håller referensen). */
    addClass(cls) {
      classes.push(cls);
      store.notify();
    },
    /** Ta bort klass; nästa (annars föregående) klass i listan väljs (K-13 🆕). */
    removeClass(id) {
      const order = sortClasses(classes);
      const pos = order.findIndex((c) => c.id === id);
      const next = order[pos + 1] || order[pos - 1] || null;
      const idx = classes.findIndex((c) => c.id === id);
      if (idx >= 0) classes.splice(idx, 1);
      store.creds.delete(id);
      store.flashes.delete(id);
      if (store.selectedId === id) store.selectedId = next ? next.id : null;
      if (!classes.length) store.creating = true;
      store.notify();
    },
    /** Biblioteket laddas EN gång per besök och delas av alla klasser (misslyckat försök cachas inte). */
    loadLibrary() {
      if (!libraryPromise) {
        libraryPromise = Promise.resolve()
          .then(loadLibrary)
          .catch((err) => {
            libraryPromise = null;
            throw err;
          });
      }
      return libraryPromise;
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    notify() {
      subs.forEach((fn) => fn(store));
    },
  };
  return store;
}
