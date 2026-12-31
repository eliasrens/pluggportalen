// ============================================================================
// Live: Firestore-lagret (#460). ALLA Live-läsningar/skrivningar går härifrån.
// Sessionen lever centralt i liveSessions/{sid} – ingen state i en viss flik,
// dator eller hos skaparen. Schemat: docs/DATAMODELL.md "Mattematchen & Live".
// Svarsbatchen planeras av src/tavling/answer-writes.js (samma plan som
// regeltesterna kör). Laddas bara DYNAMISKT (Live-sidorna), aldrig i bootgrafen.
//
// API (lärare)
//   createLiveSession(input)            → sid       (status "lobby"; formatets
//                                         prepareCreate-underdokument i samma batch)
//   startLiveSession(sid)               → STARTA: startedAt = serverTimestamp,
//                                         sedan endsAt = startedAt + nedräkning + längd
//   fillEndsAt(sid)                     → skriv endsAt om den saknas (idempotent)
//   (Klassmatchen, #547: setClassDivisor, setLiveWizards, getCounters/
//    watchCounters och svarets shardade klassräknare hör till formatet.)
//   setClassDivisor(sid, classId, n)    → justera nämnaren (lobby + under match;
//                                         låst efter slut → DIVISOR_LOCKED_MSG)
//   deleteLiveSession(sid)              → radera en session som inte startat
//                                         (+ lobbyns spelardokument (#543) och
//                                         formatets privateDocs)
//   setLiveWizards(sid, wizards)        → Trollkarlsduellen: { classId: trollkarls-id } (TROLLKARLAR)
//                                         (bara i lobbyn – reglerna, #536)
//   finishLiveSession(sid)              → avsluta nu (lärarens knapp) / avbryt lobby
//   writeResultIfMissing(sid, result)   → historikens ögonblicksbild (en gång)
//   listFinishedSessions()              → avslutade sessioner (historik), nyast först
//   listClassSessions(classId)          → avslutade sessioner där klassen deltog
//   getPlayers(sid) / getCounters(sid)  → spelar-/räknardokument en gång (lärare)
//   getSession(sid)                     → sessionen en gång
//   watchActiveSessions(cb, onErr)      → unsub; cb(sessions[]) status lobby|live
// API (elev och lärare)
//   watchMyActiveSessions(classIds, cb, onErr) → unsub; som watchActiveSessions för
//                                         elevens egna klasser (tom lista utan klass)
//   watchSession(sid, cb, onErr)        → unsub; cb(session|null)
//   watchCounters(sid, cb, onErr)       → unsub; cb(counterDocs[])   (lärare)
//   watchPlayers(sid, cb, onErr)        → unsub; cb(playerDocs[])    (lärare)
//   autoFinish(sid)                     → markera "finished" efter sluttid
//                                         (reglerna kontrollerar request.time)
// API (elev)
//   watchMyPlayer(sid, uid, cb)         → unsub; cb(player|null)
//   joinLiveSession(sid, { uid, classId }) → skapar spelardokumentet om det saknas
//   heartbeat(sid, uid)                 → närvaro-puls (lastSeenAt)
//   submitLiveAnswer({ session, uid, classId, mode, attempt }) → Promise
//                                         (multiplikation: + elevens aktiva
//                                         Mattematch i samma batch, #847)
// ============================================================================

import { db } from "../firebase-config.js";
import { isAdmin } from "../auth.js";
import {
  doc, getDoc, getDocs, getDocFromServer, collection, query, where, onSnapshot,
  addDoc, updateDoc, setDoc, writeBatch, runTransaction, increment, serverTimestamp, Timestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { planLiveAnswerWrites, planLiveJoin, planLiveHeartbeat, pickShard, MULT_MODE } from "../tavling/answer-writes.js";
import { mmLiveWrites, commitMedMm } from "../tavling/mm-live.js";
import { buildSessionDoc, toMs } from "./live-core.js";
import { answerKindOf, formatOf } from "./formats/index.js";
import { DIVISOR_LOCKED_MSG } from "./formats/klassmatch/klassmatch-core.js";
import { noteServerStamp } from "./live-clock.js";

const fv = { increment, serverTimestamp };
const sessRef = (sid) => doc(db, "liveSessions", sid);

function withId(d) {
  return { id: d.id, ...d.data() };
}

// Färska serverstämplar (ej lokala väntande skrivningar) → klockans undre gräns.
function noteStamps(snap, data, keys) {
  if (!data || snap.metadata.hasPendingWrites || snap.metadata.fromCache) return;
  for (const k of keys) if (data[k]) noteServerStamp(data[k]);
}

// --- Lärare -------------------------------------------------------------------

/** Skapa en session (lobby). input: se live-core validateSessionInput. */
export async function createLiveSession(input, uid) {
  const data = { ...buildSessionDoc(input, { uid }), createdAt: serverTimestamp() };
  if (input.createdByName) data.createdByName = String(input.createdByName).slice(0, 60);
  const fmt = formatOf(data);
  if (!fmt?.prepareCreate) {
    const ref = await addDoc(collection(db, "liveSessions"), data);
    return ref.id;
  }
  // Formatets underdokument (Snilleblixten: frågornas ögonblicksbild +
  // lärarskyddat facit, #556) skapas i SAMMA batch som sessionen.
  const extra = await fmt.prepareCreate(input, data);
  Object.assign(data, extra.data || {});
  const ref = doc(collection(db, "liveSessions"));
  const b = writeBatch(db);
  b.set(ref, data);
  for (const sd of extra.subdocs || []) b.set(doc(db, "liveSessions", ref.id, ...sd.path), sd.data);
  await b.commit();
  return ref.id;
}

/**
 * STARTA (vilken lärare som helst). Transaktion: bara lobby → live, så två
 * lärare som trycker samtidigt inte startar om klockan (reglerna nekar också).
 * @returns {Promise<boolean>} true om just DEN HÄR klienten startade
 */
export async function startLiveSession(sid) {
  const started = await runTransaction(db, async (tx) => {
    const snap = await tx.get(sessRef(sid));
    if (!snap.exists() || snap.data().status !== "lobby") return false;
    tx.update(sessRef(sid), { status: "live", startedAt: serverTimestamp() });
    return true;
  });
  if (started) await fillEndsAt(sid).catch((e) => console.warn("Live: endsAt kunde inte skrivas", e));
  return started;
}

/** endsAt = startedAt + nedräkning + matchlängd (exakt, inkl. nanosekunder). */
export async function fillEndsAt(sid) {
  const snap = await getDocFromServer(sessRef(sid));
  const s = snap.data();
  // Ingen matchklocka (lärarstyrd takt, Snilleblixten) → inget slut att skriva.
  if (!s || !s.startedAt || s.endsAt || s.durationSeconds == null) return;
  const extra = (Number(s.countdownSeconds) || 0) + (Number(s.durationSeconds) || 0);
  const endsAt = new Timestamp(s.startedAt.seconds + extra, s.startedAt.nanoseconds);
  await updateDoc(sessRef(sid), { endsAt });
}

/**
 * Lärarens nämnare (förifylld med klassens elevantal). Går i lobbyn och under
 * pågående match (#543) – poängen räknas om direkt i alla vyer via
 * realtidslagret. Efter slut nekar reglerna; här blir det ett begripligt fel.
 */
export async function setClassDivisor(sid, classId, n) {
  const v = Number(n);
  if (!Number.isInteger(v) || v < 1 || v > 999) throw new Error("Nämnaren måste vara ett heltal 1–999.");
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(sessRef(sid));
    if (!snap.exists()) throw new Error("Matchen finns inte längre.");
    if (snap.data().status === "finished") throw new Error(DIVISOR_LOCKED_MSG);
    tx.update(sessRef(sid), { [`classDivisors.${classId}`]: v });
  });
}

/**
 * Radera en session som INTE startat (#543). Lobbyns spelardokument
 * (närvaro/redo) tas bort i samma batch; svar/räknare finns inte före start.
 * Reglerna nekar om sessionen hunnit starta (status ≠ lobby).
 */
export async function deleteLiveSession(sid) {
  const s = await getDocFromServer(sessRef(sid));
  if (!s.exists()) return;
  if (s.data().status !== "lobby") throw new Error("Bara en match som inte startat kan raderas – startade matcher sparas i historiken.");
  const players = await getDocs(collection(db, "liveSessions", sid, "players"));
  const b = writeBatch(db);
  players.docs.forEach((d) => b.delete(d.ref));
  for (const path of formatOf(s.data())?.privateDocs || []) b.delete(doc(db, "liveSessions", sid, ...path));
  b.delete(sessRef(sid));
  try {
    await b.commit();
  } catch (err) {
    if (err?.code === "permission-denied") throw new Error("Matchen hann starta – den kan inte raderas längre.");
    throw err;
  }
}

/** Trollkarlsduellen (#536): klassernas trollkarlar. Reglerna: bara i lobbyn, aldrig samma på båda. */
export async function setLiveWizards(sid, wizards) {
  await updateDoc(sessRef(sid), { wizards: { ...wizards } });
}

/** Lärarens "Avsluta" (live) eller "Avbryt" (lobby). */
export async function finishLiveSession(sid) {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(sessRef(sid));
    if (!snap.exists() || snap.data().status === "finished") return;
    tx.update(sessRef(sid), { status: "finished", finishedAt: serverTimestamp() });
  });
}

/**
 * Matchslut när klockan gått ut: vilken klient som helst (elev eller lärare)
 * får markera "finished" – reglerna kräver request.time ≥ officiellt slut.
 * Ett avslag (någon hann före / för tidigt) är ofarligt.
 */
export async function autoFinish(sid) {
  try {
    await updateDoc(sessRef(sid), { status: "finished", finishedAt: serverTimestamp() });
    return true;
  } catch {
    return false;
  }
}

/**
 * Historikens ögonblicksbild – skrivs en gång (av en lärarklient). Den klient
 * vars transaktion skrev result delar också ut Klasscentrets Live-bonusar
 * (#479), pokaler (#495), mynt-priset till klasskassan (#526) och elevernas
 * Pluggmynt (#557, nya format) –
 * dynamiskt, aldrig kastande → en gång per session.
 */
export async function writeResultIfMissing(sid, result) {
  let skrev = null;
  await runTransaction(db, async (tx) => {
    skrev = null;
    const snap = await tx.get(sessRef(sid));
    if (!snap.exists() || snap.data().result || snap.data().status !== "finished") return;
    tx.update(sessRef(sid), { result: { ...result, computedAt: serverTimestamp() } });
    skrev = { ...snap.data(), result };
  });
  // Först NÄR result är committat: bonus + pokaler (#495, idempotenta id:n).
  // Klasscentrets kassa, pokaler och klassbonus skriver bara admin (#678) –
  // ett årskurskonto hoppar över dem i stället för att nekas.
  if (skrev && isAdmin()) {
    import("../klasscenter/kc-koppling.js").then((m) => {
      m.liveKlassBonus(result);
      m.pokalerEfterAvslut("live", sid, skrev);
      m.livePrisEfterAvslut(sid, skrev);
    }).catch(() => {});
  }
  // Pluggmynt efter matchen (#557) – idempotent (kvitto per elev).
  if (skrev && result?.rewards) import("./live-rewards-data.js").then((m) => m.settleLiveRewards(sid, skrev)).catch(() => {});
}

function newestFirst(list) {
  return list.sort((a, b) => (toMs(b.startedAt) || toMs(b.createdAt) || 0) - (toMs(a.startedAt) || toMs(a.createdAt) || 0));
}

/** Avslutade sessioner (historik). Bara enkelfälts-index → sorteras i klienten. */
export async function listFinishedSessions() {
  const snap = await getDocs(query(collection(db, "liveSessions"), where("status", "==", "finished")));
  return newestFirst(snap.docs.map(withId));
}

/** Avslutade, spelade sessioner där klassen deltog (Statistik → Live). */
export async function listClassSessions(classId) {
  const snap = await getDocs(query(collection(db, "liveSessions"), where("participatingClassIds", "array-contains", classId)));
  return newestFirst(snap.docs.map(withId).filter((s) => s.status === "finished" && s.startedAt));
}

/** Alla spelare i en session (lärare). */
export async function getPlayers(sid) {
  const snap = await getDocs(collection(db, "liveSessions", sid, "players"));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

/** Klassräknarna en gång (historik utan sparat result). */
export async function getCounters(sid) {
  const snap = await getDocs(collection(db, "liveSessions", sid, "counters"));
  return snap.docs.map((d) => d.data());
}

/** Läs en session en gång. */
export async function getSession(sid) {
  const snap = await getDoc(sessRef(sid));
  return snap.exists() ? withId(snap) : null;
}

// --- Prenumerationer (realtid) ------------------------------------------------

const PAGAR = where("status", "in", ["lobby", "live"]);
const bevaka = (q, cb, onErr) => onSnapshot(q, (snap) => cb(newestFirst(snap.docs.map(withId))), onErr);

/** Pågående sessioner (lobby + live) – lärarnas "Aktiva Live-sessioner". */
export function watchActiveSessions(cb, onErr) {
  return bevaka(query(collection(db, "liveSessions"), PAGAR), cb, onErr);
}

/**
 * Elevens meny och Live-sida: pågående sessioner i de egna klasserna. Reglerna
 * kräver villkoret på klasserna. Utan klass ställs ingen fråga. Firestore tar
 * högst 30 kombinationer (2 lägen × 15 klasser).
 */
export function watchMyActiveSessions(classIds, cb, onErr) {
  if (!classIds.length) {
    cb([]);
    return () => {};
  }
  return bevaka(query(collection(db, "liveSessions"), PAGAR,
    where("participatingClassIds", "array-contains-any", classIds.slice(0, 15))), cb, onErr);
}

export function watchSession(sid, cb, onErr) {
  return onSnapshot(sessRef(sid), (snap) => {
    const s = snap.exists() ? withId(snap) : null;
    noteStamps(snap, s, ["startedAt"]);
    cb(s);
  }, onErr);
}

export function watchCounters(sid, cb, onErr) {
  return onSnapshot(collection(db, "liveSessions", sid, "counters"), (snap) => {
    if (!snap.metadata.hasPendingWrites) snap.docChanges().forEach((c) => noteServerStamp(c.doc.get("lastAt")));
    cb(snap.docs.map((d) => d.data()));
  }, onErr);
}

export function watchPlayers(sid, cb, onErr) {
  return onSnapshot(collection(db, "liveSessions", sid, "players"), (snap) => {
    cb(snap.docs.map((d) => ({ uid: d.id, ...d.data() })));
  }, onErr);
}

// --- Elev ---------------------------------------------------------------------

export function watchMyPlayer(sid, uid, cb, onErr) {
  return onSnapshot(doc(db, "liveSessions", sid, "players", uid), (snap) => {
    const p = snap.exists() ? snap.data() : null;
    noteStamps(snap, p, ["lastSeenAt"]);
    cb(p);
  }, onErr);
}

/**
 * "Gå med" (lobby) eller sen anslutning (live). Finns spelardokumentet redan
 * (omladdning/återanslutning) skapas det INTE om – reglerna tillåter bara create.
 */
export async function joinLiveSession(sid, { uid, classId }) {
  const ref = doc(db, "liveSessions", sid, "players", uid);
  const have = await getDoc(ref);
  if (have.exists()) return { ...have.data(), resumed: true };
  const me = await getDoc(doc(db, "students", uid));
  const name = me.exists() ? me.data().namn || "" : "";
  const w = planLiveJoin({ sessionId: sid, uid, classId, name, fv });
  await setDoc(doc(db, ...w.path), w.data);
  return { ...w.data, resumed: false };
}

export async function heartbeat(sid, uid) {
  const w = planLiveHeartbeat({ sessionId: sid, uid, fv });
  await setDoc(doc(db, ...w.path), w.data, { merge: true });
}

/**
 * Ett svar → EN batch (svar + spelare + ev. klass-shard). Väntar inte in
 * något i UI:t – anroparen fångar fel. attempt = fast-answer-försöket.
 * Multiplikation räknas också i elevens aktiva Mattematch (#847) – MM-delen
 * i SAMMA batch (src/tavling/mm-live.js); nekas den skickas svaret utan.
 */
export async function submitLiveAnswer({ session, uid, classId, mode, attempt }) {
  const record = mode.answerRecord(attempt.question, attempt.result);
  const isCorrect = !!attempt.result.correct;
  const writes = planLiveAnswerWrites({
    sessionId: session.id,
    attemptId: attempt.attemptId,
    uid,
    classId,
    mode: mode.id,
    record,
    isCorrect,
    shard: pickShard(session.counterShards),
    fv,
    answerKind: answerKindOf(session),
    choiceIndex: attempt.choiceIndex,
  });
  const mm = mode.id === MULT_MODE ? await mmLiveWrites({ uid, classId, attemptId: attempt.attemptId, record, isCorrect }) : [];
  return commitMedMm(writes, mm);
}
