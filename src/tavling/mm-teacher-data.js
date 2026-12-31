// ============================================================================
// Mattematchen – lärarens Firestore-lager (#459)
// ----------------------------------------------------------------------------
// Skrivningar (bara lärare, validCompetition i firestore.rules):
//   createCompetition / updateCompetition / startNow / stop / resume
//   finishCompetition  → status "finished" + result (historik-ögonblicksbild)
//   archiveIfEnded     → tävling vars tid tog slut utan "Avsluta": spara result
//                        (båda delar sedan ut Klasscentrets pokal, #495)
//   Varje ändring av tävlingen skriver klassernas kopior i SAMMA skrivning
//   (mattematchKlass, mm-klasskopia.js) – det är dem eleverna läser.
//   resetCompetition   → radera answers, liveAnswers (#847), studentStats, scores, classCounters
//                        (i omgångar om ≤ 400) + ta bort result
// Läsningar (KVOT, incident #114 – aldrig svar per elev i tabeller):
//   listCompetitions        → alla tävlingar (få dokument)
//   competitionsForClass    → where participatingClassIds array-contains klass
//   loadStatsFor(cid, ids, classId) → studentStats för EN klass (admin: documentId
//                             in, 30 åt gången; årskurskonto: where classId ==)
//   loadStatsForClasses(cid, classIds) → studentStats för klasserna (#863):
//                             admin (null) = hela samlingen i EN fråga; års-
//                             kurskonto = where classId in [...], 30 åt gången
//   loadTrainingTotals(uid) → MM + Live tillsammans via count()-aggregat på
//                             collectionGroup("answers") (inga dokument läses)
// Topp 25 + Klasskamp återanvänder elevsidans mm-data.js.
//
// Laddas DYNAMISKT (teacher-mattematchen.js / teacher-mm-stats.js, #271).
// ============================================================================

import { db, auth } from "../firebase-config.js";
import {
  collection, collectionGroup, doc, getDoc, getDocs, updateDoc, query, where, limit,
  documentId, writeBatch, runTransaction, deleteField, serverTimestamp, Timestamp, getCountFromServer,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getClasses } from "../data-classes.js";
import { getStudentsByIds } from "../data.js";
import { isAdmin } from "../auth.js";
import { buildResult, COUNTER_SHARDS } from "./mm-teacher-core.js";
import { competitionPhase } from "./mm-core.js";
import { KOPIOR, kopiaId, klasskopia } from "./mm-klasskopia.js";

const COL = "mathCompetitions";
const SUBS = ["answers", "liveAnswers", "studentStats", "scores", "classCounters"]; // liveAnswers: Live-svar som räknats in (#847)
const PAGE = 400;

const withId = (d) => ({ id: d.id, ...d.data() });

/** Alla tävlingar (lärare får lista allt). */
export async function listCompetitions() {
  const snap = await getDocs(collection(db, COL));
  return snap.docs.map(withId);
}

/** En tävling (eller null). */
export async function getCompetition(cid) {
  const snap = await getDoc(doc(db, COL, cid));
  return snap.exists() ? withId(snap) : null;
}

/** Klassens tävlingar (Statistik → Mattematchen). */
export async function competitionsForClass(classId) {
  const q = query(collection(db, COL), where("participatingClassIds", "array-contains", classId));
  return (await getDocs(q)).docs.map(withId);
}

const kopiaRef = (cid, classId) => doc(db, KOPIOR, kopiaId(cid, classId));

/**
 * Ändra tävlingen och skriv klassernas kopior i samma transaktion: hela kopian
 * för varje klass som är med, och kopian tas bort för en klass som inte är det längre.
 */
function andraTavling(cid, falt) {
  const ref = doc(db, COL, cid);
  return runTransaction(db, async (t) => {
    const snap = await t.get(ref);
    if (!snap.exists()) throw new Error("Tävlingen finns inte längre.");
    const fore = snap.data();
    const efter = { ...fore, ...falt };
    t.update(ref, falt);
    for (const id of efter.participatingClassIds) t.set(kopiaRef(cid, id), klasskopia(cid, efter, id));
    for (const id of fore.participatingClassIds) {
      if (!efter.participatingClassIds.includes(id)) t.delete(kopiaRef(cid, id));
    }
  });
}

/** Ny tävling. fields = validateCompetition().fields; tider i ms. */
export async function createCompetition({ name, participatingClassIds, startMs, endMs }) {
  const ref = doc(collection(db, COL));
  const comp = {
    name,
    participatingClassIds,
    startAt: Timestamp.fromMillis(startMs),
    endAt: Timestamp.fromMillis(endMs),
    status: "active",
    counterShards: COUNTER_SHARDS,
    createdBy: auth.currentUser?.uid || "larare",
    createdAt: serverTimestamp(),
  };
  const b = writeBatch(db);
  b.set(ref, comp);
  for (const id of participatingClassIds) b.set(kopiaRef(ref.id, id), klasskopia(ref.id, comp, id));
  await b.commit();
  return ref.id;
}

/** Ändra namn/klasser/tider (status rörs inte). */
export function updateCompetition(cid, { name, participatingClassIds, startMs, endMs }) {
  return andraTavling(cid, {
    name,
    participatingClassIds,
    startAt: Timestamp.fromMillis(startMs),
    endAt: Timestamp.fromMillis(endMs),
  });
}

/** "Starta nu": perioden börjar direkt (serverns tid) – bara för kommande. */
export function startNow(cid) {
  return andraTavling(cid, { status: "active", startAt: serverTimestamp() });
}

/** "Stoppa": svar nekas och eleverna ser inte tävlingen förrän den fortsätter. */
export function stopCompetition(cid) {
  return andraTavling(cid, { status: "stopped" });
}

/** "Fortsätt" efter stopp. */
export function resumeCompetition(cid) {
  return andraTavling(cid, { status: "active" });
}

/** Läs allt historiken behöver (en gång, vid avslut) och bygg ögonblicksbilden. */
async function snapshotResult(comp) {
  const base = [COL, comp.id];
  const [scores, stats, counters, classes] = await Promise.all([
    getDocs(collection(db, ...base, "scores")).then((s) => s.docs.map(withId)),
    getDocs(collection(db, ...base, "studentStats")).then((s) => s.docs.map(withId)),
    getDocs(collection(db, ...base, "classCounters")).then((s) => s.docs.map((d) => d.data())),
    getClasses().catch(() => []),
  ]);
  // Elever som bara svarat fel finns inte i scores → hämta deras namn.
  const named = new Set(scores.map((s) => s.uid || s.id));
  const missing = stats.map((s) => s.uid || s.id).filter((uid) => !named.has(uid));
  const extra = missing.length ? await getStudentsByIds(missing).catch(() => []) : [];
  const names = new Map(extra.map((s) => [s.id, s.namn || s.username || "Elev"]));
  return buildResult({
    scores, stats, counters, classes, participatingIds: comp.participatingClassIds, names, now: Date.now(),
  });
}

/**
 * Klasscentrets pokal till vinnarklass(erna) – EFTER att result skrivits
 * (reglerna verifierar mot det). Dynamiskt, fire-and-forget, aldrig kastande;
 * deterministiskt pokal-id → två avslut/flikar ger EN pokal (#495).
 */
function delaUtPokaler(comp, result) {
  const kalla = { ...comp, status: "finished", result };
  import("../klasscenter/kc-koppling.js")
    .then((m) => m.pokalerEfterAvslut("mattematchen", comp.id, kalla))
    .catch(() => {});
}

/** "Avsluta": tävlingen stängs och resultatet sparas i historiken. */
export async function finishCompetition(comp) {
  const result = await snapshotResult(comp);
  await andraTavling(comp.id, { status: "finished", finishedAt: serverTimestamp(), result });
  delaUtPokaler(comp, result);
  return result;
}

/**
 * En tävling vars sluttid passerade av sig själv saknar result – spara det
 * första gången läraren öppnar den (idempotent: gör inget om result finns).
 */
export async function archiveIfEnded(comp, now = Date.now()) {
  if (comp.result || competitionPhase(comp, now) !== "avslutad") return comp.result || null;
  // Bara admin arkiverar (#678) – ett årskurskonto ser tävlingen utan resultat.
  if (!isAdmin()) return null;
  const result = await snapshotResult(comp);
  await andraTavling(comp.id, { status: "finished", result });
  delaUtPokaler(comp, result);
  return result;
}

/** Radera en hel underkollektion i omgångar (läraren får radera, reglerna). */
async function deleteAll(cid, sub, onProgress) {
  let removed = 0;
  for (;;) {
    const snap = await getDocs(query(collection(db, COL, cid, sub), limit(PAGE)));
    if (snap.empty) return removed;
    const b = writeBatch(db);
    snap.docs.forEach((d) => b.delete(d.ref));
    await b.commit();
    removed += snap.size;
    onProgress?.(sub, removed);
  }
}

/**
 * Nollställ/teståterställ: ALLA svar, all statistik, topplistan och klass-
 * räknarna raderas och historik-resultatet tas bort. Kan inte ångras.
 */
export async function resetCompetition(cid, onProgress) {
  const counts = {};
  for (const sub of SUBS) counts[sub] = await deleteAll(cid, sub, onProgress);
  await updateDoc(doc(db, COL, cid), { result: deleteField() });
  return counts;
}

/**
 * studentStats för givna elever (en klass) → Map uid → dokument.
 * Årskurskonto (#863 F1): `documentId in [...]` nekas av reglerna så fort en
 * elev saknar dokument (resource.data.classId på ett dokument som inte finns)
 * – därför frågar kontot `where classId == classId` (bara befintliga dokument,
 * reglerna släpper klassen) och väljer eleverna i klienten. Admin behåller
 * documentId in (isAdmin() kortsluter regeln).
 */
export async function loadStatsFor(cid, ids, classId) {
  const uniq = [...new Set((ids || []).filter(Boolean))];
  const out = new Map();
  if (classId && !isAdmin()) {
    const vill = new Set(uniq);
    const snap = await getDocs(query(collection(db, COL, cid, "studentStats"), where("classId", "==", classId)));
    snap.docs.forEach((d) => vill.has(d.id) && out.set(d.id, withId(d)));
    return out;
  }
  const chunks = [];
  for (let i = 0; i < uniq.length; i += 30) chunks.push(uniq.slice(i, i + 30));
  await Promise.all(
    chunks.map(async (chunk) => {
      const q = query(collection(db, COL, cid, "studentStats"), where(documentId(), "in", chunk));
      (await getDocs(q)).docs.forEach((d) => out.set(d.id, withId(d)));
    })
  );
  return out;
}

/**
 * studentStats för en tävlings klasser (#863, totalt per klass/hela skolan).
 * Kostar en läsning per elev som svarat – bara i lärarvyn, aldrig på elevsidan.
 * @param {string} cid
 * @param {string[]|null} classIds  null = admin (alla klasser, en fråga);
 *   annars årskurskontots klasser (reglerna: hasClass(resource.data.classId))
 */
export async function loadStatsForClasses(cid, classIds) {
  const col = collection(db, COL, cid, "studentStats");
  if (classIds == null) return (await getDocs(col)).docs.map(withId);
  const uniq = [...new Set(classIds.filter(Boolean))];
  const chunks = [];
  for (let i = 0; i < uniq.length; i += 30) chunks.push(uniq.slice(i, i + 30));
  const delar = await Promise.all(
    chunks.map((chunk) => getDocs(query(col, where("classId", "in", chunk))).then((s) => s.docs.map(withId)))
  );
  return delar.flat();
}

/**
 * Gemensam träningsstatistik (MM + Live) för en elev: antal svar och antal
 * rätt via count()-aggregat – dokumenten läses inte. Kräver collection-group-
 * index på answers.uid (+ uid,isCorrect), se firestore.indexes.json.
 */
export async function loadTrainingTotals(uid) {
  const base = query(collectionGroup(db, "answers"), where("uid", "==", uid));
  const [all, right] = await Promise.all([
    getCountFromServer(base),
    getCountFromServer(query(base, where("isCorrect", "==", true))),
  ]);
  const total = all.data().count;
  const correct = right.data().count;
  return { total, correct, incorrect: Math.max(0, total - correct) };
}
