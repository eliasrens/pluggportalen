// ============================================================================
// Egen klass i firestore.rules: vad en elev läser om klasser och klasskamrater.
// ----------------------------------------------------------------------------
// Varje samling läses av samma konton (helpers/konton-env.js): konto utan
// elevdokument, elev i samma klass, elev i annan klass, elev i två klasser, elev
// utan klass, årskurslärare med och utan klassen, admin.
//
// Körs via:  npm run test:rules
// ============================================================================

import { test, before, beforeEach, after } from "node:test";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  Timestamp, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from "firebase/firestore";
import { createKontonEnv, provaKonton, seedKonton } from "./helpers/konton-env.js";

let env;
before(async () => { env = await createKontonEnv("pluggportalen-rules-egen-klass"); });
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedKonton(env);
});
after(async () => { await env.testEnv.cleanup(); });

const LARARE = ["ak4", "ak5", "admin"];
const prova = (namn, las, far) => provaKonton(env, namn, las, far);
const nu = Date.now();
const kopia = (classId, falt = {}) => ({
  tavlingId: "t1", classId, name: "Mattematchen", startAt: Timestamp.fromMillis(nu - 1000),
  endAt: Timestamp.fromMillis(nu + 3_600_000), status: "active", counterShards: 5, ...falt,
});

test("hittaRattPokaler: egna, klasskamraters och lärarens läsning – bara servern skriver", async () => {
  await env.seed((db) => setDoc(doc(db, "hittaRattPokaler/kompis"), { packs: {} }));
  await prova("kompis", (db) => getDoc(doc(db, "hittaRattPokaler/kompis")), ["elev", "bada", ...LARARE]);
  await prova("eget", (db, konto) => getDoc(doc(db, "hittaRattPokaler", konto)),
    ["utan", "elev", "annan", "bada", "klasslos", "gammal", ...LARARE]);
  await prova("lista", (db) => getDocs(collection(db, "hittaRattPokaler")), LARARE);
  await prova("skriva", (db, konto) => setDoc(doc(db, "hittaRattPokaler", konto), { packs: {} }), []);
});

test("mattematchKlass: eleven läser sina klassers kopior", async () => {
  await env.seed(async (db) => {
    for (const id of ["4a", "5a"]) await setDoc(doc(db, "mattematchKlass", `t1_${id}`), kopia(id));
  });
  await prova("4a", (db) => getDoc(doc(db, "mattematchKlass/t1_4a")), ["elev", "bada", ...LARARE]);
  await prova("5a", (db) => getDoc(doc(db, "mattematchKlass/t1_5a")), ["annan", "bada", ...LARARE]);
  const fraga = (db, ids) => getDocs(query(collection(db, "mattematchKlass"),
    where("classId", "in", ids), where("status", "in", ["active", "stopped"])));
  await prova("lista 4a", (db) => fraga(db, ["4a"]), ["elev", "bada", ...LARARE]);
  await prova("lista 4a och 5a", (db) => fraga(db, ["4a", "5a"]), ["bada", ...LARARE]);
  await prova("lista utan klass", (db) => getDocs(collection(db, "mattematchKlass")), LARARE);
});

test("mattematchKlass: bara admin skriver, alltid de sju fälten och rätt id", async () => {
  await prova("skapa", (db) => setDoc(doc(db, "mattematchKlass/t1_4a"), kopia("4a")), ["admin"]);
  const db = env.som("admin");
  await assertSucceeds(updateDoc(doc(db, "mattematchKlass/t1_4a"), { status: "stopped" }));
  await assertFails(updateDoc(doc(db, "mattematchKlass/t1_4a"), { status: "okand" }));
  await assertFails(updateDoc(doc(db, "mattematchKlass/t1_4a"), { result: { top: [] } }));
  await assertFails(updateDoc(doc(db, "mattematchKlass/t1_4a"), { participatingClassIds: ["4a", "5a"] }));
  await assertFails(setDoc(doc(db, "mattematchKlass/t1_5a"), kopia("4a")));
  for (const falt of Object.keys(kopia("5a"))) {
    const utan = kopia("5a");
    delete utan[falt];
    await assertFails(setDoc(doc(db, "mattematchKlass/t1_5a"), utan));
  }
  await prova("radera", (d) => deleteDoc(doc(d, "mattematchKlass/t1_4a")), ["admin"]);
});

test("mattematchKlass: en tävling med 50 klasser sparas i en batch", async () => {
  const db = env.som("admin");
  const ids = Array.from({ length: 50 }, (_, i) => `k${i}`);
  const { tavlingId, classId, ...falt } = kopia("x");
  const batch = writeBatch(db);
  batch.set(doc(db, "mathCompetitions/t1"), { ...falt, participatingClassIds: ids });
  for (const id of ids) batch.set(doc(db, "mattematchKlass", `t1_${id}`), kopia(id));
  await assertSucceeds(batch.commit());
});

// --- Klasser och klasskamrater ---

test("classes: eleven listar klasserna där hen står i studentIds", async () => {
  await prova("egna", (db, konto) => getDocs(query(collection(db, "classes"), where("studentIds", "array-contains", konto))),
    ["elev", "annan", "bada", "klasslos", "gammal", ...LARARE]);
  await prova("någon annans", (db) => getDocs(query(collection(db, "classes"), where("studentIds", "array-contains", "kompis"))), LARARE);
  await prova("5a", (db) => getDoc(doc(db, "classes/5a")), ["annan", "bada", ...LARARE]);
});

test("en raderad klass: elever och lärare får ett tomt svar", async () => {
  await prova("classes", (db) => getDoc(doc(db, "classes/borta")), ["elev", "annan", "bada", "klasslos", "gammal", ...LARARE]);
  for (const stig of ["classProjections/borta", "classProjects/borta", "classCenters/borta/layout/current"]) {
    await prova(stig, (db) => getDoc(doc(db, stig)), LARARE);
  }
});

test("students: eleven själv och klasskamrater; ett uid som inte finns nekas en elev", async () => {
  await env.seed((db) => setDoc(doc(db, "students/utan-klass"), { namn: "utan klass" }));
  await prova("kompis", (db) => getDoc(doc(db, "students/kompis")), ["elev", "bada", ...LARARE]);
  await prova("en elev utan klass", (db) => getDoc(doc(db, "students/utan-klass")), LARARE);
  await prova("finns inte", (db) => getDoc(doc(db, "students/finns-inte")), LARARE);
  await prova("eget", (db, konto) => getDoc(doc(db, "students", konto)),
    ["utan", "elev", "annan", "bada", "klasslos", "gammal", ...LARARE]);
  await prova("klassens elever", (db) => getDocs(query(collection(db, "students"), where("classIds", "array-contains", "4a"))),
    ["elev", "bada", ...LARARE]);
});

test("studentData: eget alltid, klasskamratens när huset är olåst, aldrig som lista", async () => {
  await env.seed((db) => setDoc(doc(db, "studentData/kompis"), { coins: 1 }));
  await prova("eget", (db, konto) => getDoc(doc(db, "studentData", konto)),
    ["utan", "elev", "annan", "bada", "klasslos", "gammal", ...LARARE]);
  await prova("lista", (db) => getDocs(collection(db, "studentData")), ["admin"]);
});

// --- Mattematchen ---

test("scores och classCounters: klassens rader med classId i frågan, högst 25", async () => {
  await env.seed(async (db) => {
    await setDoc(doc(db, "mathCompetitions/c1"), { name: "T", participatingClassIds: ["4a", "5a"] });
    for (const [uid, classId] of [["kompis", "4a"], ["annan", "5a"]]) {
      await setDoc(doc(db, "mathCompetitions/c1/scores", uid), { uid, classId, name: uid, correct: 3 });
      await setDoc(doc(db, "mathCompetitions/c1/classCounters", `${classId}_0`), { classId, correct: 3 });
    }
  });
  const topp = (db, classId, n) => getDocs(query(collection(db, "mathCompetitions/c1/scores"),
    where("classId", "==", classId), orderBy("correct", "desc"), limit(n)));
  await prova("4a, 25", (db) => topp(db, "4a", 25), ["elev", "bada", ...LARARE]);
  await prova("4a, 26", (db) => topp(db, "4a", 26), ["ak4", "admin"]);
  await prova("5a, 25", (db) => topp(db, "5a", 25), ["annan", "bada", ...LARARE]);
  await prova("raden i 5a", (db) => getDoc(doc(db, "mathCompetitions/c1/scores/annan")), ["annan", "bada", ...LARARE]);
  await prova("räknarna i 4a", (db) => getDocs(query(collection(db, "mathCompetitions/c1/classCounters"), where("classId", "==", "4a"))),
    ["elev", "bada", ...LARARE]);
  await prova("alla räknare", (db) => getDocs(collection(db, "mathCompetitions/c1/classCounters")), LARARE);
});

// --- Klasscentret ---

test("classCenters: klassens samlingar som lista", async () => {
  for (const sub of ["expShards", "fund", "trophies", "layout", "layoutHistory"]) {
    await prova(sub, (db) => getDocs(collection(db, "classCenters/4a", sub)), ["elev", "bada", ...LARARE]);
  }
});

// --- Live ---

const match = (falt = {}) => ({
  name: "4A mot 5A", gameMode: "multiplication_0_10", participatingClassIds: ["4a", "5a"], classDivisors: { "4a": 2, "5a": 2 },
  durationSeconds: 300, countdownSeconds: 4, counterShards: 10, status: "live", createdBy: "admin",
  createdAt: Timestamp.fromMillis(nu - 7_200_000), startedAt: Timestamp.fromMillis(nu - 60_000), ...falt,
});
const minuter = (n) => Timestamp.fromMillis(nu - n * 60_000);

test("liveSessions: eleven hittar pågående matcher med sina klasser", async () => {
  await env.seed(async (db) => {
    await setDoc(doc(db, "liveSessions/ena"), match({ participatingClassIds: ["4a"] }));
    await setDoc(doc(db, "liveSessions/andra"), match({ participatingClassIds: ["5a"], status: "lobby" }));
  });
  const fraga = (db, ids, ...status) => getDocs(query(collection(db, "liveSessions"),
    where("status", "in", status), where("participatingClassIds", "array-contains-any", ids)));
  await prova("4a", (db) => fraga(db, ["4a"], "lobby", "live"), ["elev", "bada", ...LARARE]);
  await prova("4a och 5a", (db) => fraga(db, ["4a", "5a"], "lobby", "live"), ["bada", ...LARARE]);
  await prova("avslutade", (db) => fraga(db, ["4a"], "finished"), LARARE);
  await prova("match i 5a", (db) => getDoc(doc(db, "liveSessions/andra")), ["annan", "bada", ...LARARE]);
  await prova("raderad lobby", (db) => getDoc(doc(db, "liveSessions/borta")), ["elev", "annan", "bada", "klasslos", "gammal", ...LARARE]);
});

test("liveSessions: en avslutad match mellan klasser läses i en timme, en med en klass utan gräns", async () => {
  const slut = (finishedAt, falt = {}) => match({ status: "finished", finishedAt, result: { winner: "4a" }, ...falt });
  await env.seed(async (db) => {
    await setDoc(doc(db, "liveSessions/nyss"), slut(minuter(50)));
    await setDoc(doc(db, "liveSessions/forr"), slut(minuter(61)));
    await setDoc(doc(db, "liveSessions/egen"), slut(minuter(9000), { participatingClassIds: ["4a"] }));
    const { finishedAt, ...utanTid } = slut(minuter(1));
    await setDoc(doc(db, "liveSessions/utanTid"), utanTid);
  });
  const las = (sid) => (db) => getDoc(doc(db, "liveSessions", sid));
  await prova("50 minuter", las("nyss"), ["elev", "annan", "bada", ...LARARE]);
  await prova("61 minuter", las("forr"), LARARE);
  await prova("utan sluttid", las("utanTid"), LARARE);
  await prova("en klass", las("egen"), ["elev", "bada", ...LARARE]);
});

test("Live: formatens gemensamma dokument läses av deltagare i matchens klasser, inom tidsgränsen", async () => {
  const samlingar = ["sbScores", "grPlayers", "grEvents", "grMeta", "dkPlayers", "dkEvents", "dkMeta", "msPublic", "kgPublic"];
  // Alla var med i matchen för 4a; "annan" går nu i 5a, och de tre sista saknar klass eller elevdokument.
  const deltagare = ["elev", "bada", "annan", "klasslos", "gammal", "utan"];
  const iBada = ["elev", "bada", "annan"];
  const matcher = {
    pagar: [match(), iBada],
    nyss: [match({ status: "finished", finishedAt: minuter(50) }), iBada],
    forr: [match({ status: "finished", finishedAt: minuter(61) }), []],
    utanTid: [match({ status: "finished" }), []],
    enKlass: [match({ status: "finished", finishedAt: minuter(9000), participatingClassIds: ["4a"] }), ["elev", "bada"]],
    enKlassPagar: [match({ participatingClassIds: ["4a"] }), ["elev", "bada"]],
  };
  await env.seed(async (db) => {
    for (const [sid, [data]] of Object.entries(matcher)) {
      await setDoc(doc(db, "liveSessions", sid), data);
      for (const uid of deltagare) await setDoc(doc(db, "liveSessions", sid, "players", uid), { uid, classId: "4a", name: uid });
      for (const sub of samlingar) await setDoc(doc(db, "liveSessions", sid, sub, "d1"), { uid: "annan", name: "annan" });
    }
  });
  for (const [sid, [data, elever]] of Object.entries(matcher)) {
    // Årskursläraren läser matcherna där en egen klass är med.
    const larare = data.participatingClassIds.includes("5a") ? LARARE : ["ak4", "admin"];
    for (const sub of samlingar) {
      await prova(`${sid} ${sub}`, (db) => getDoc(doc(db, "liveSessions", sid, sub, "d1")), [...elever, ...larare]);
      await prova(`${sid} ${sub} som lista`, (db) => getDocs(collection(db, "liveSessions", sid, sub)), [...elever, ...larare]);
    }
  }
});

test("Live: en ny match har exakt en klass; en match mellan klasser som finns startas, styrs och avslutas", async () => {
  const db = env.som("admin");
  const ny = (ids) => {
    const { startedAt, ...data } = match({
      participatingClassIds: ids, classDivisors: Object.fromEntries(ids.map((id) => [id, 2])), status: "lobby", createdAt: serverTimestamp(),
    });
    return setDoc(doc(db, "liveSessions", `ny-${ids.length}`), data);
  };
  await assertSucceeds(ny(["4a"]));
  await assertFails(ny(["4a", "5a"]));
  await assertFails(ny([]));
  const { startedAt, ...lobby } = match({ status: "lobby" });
  await env.seed((d) => setDoc(doc(d, "liveSessions/finns"), lobby));
  const ref = doc(db, "liveSessions/finns");
  await assertSucceeds(updateDoc(ref, { "classDivisors.4a": 3 }));
  await assertSucceeds(updateDoc(ref, { status: "live", startedAt: serverTimestamp() }));
  await prova("under matchen", (d) => getDoc(doc(d, "liveSessions/finns")), ["elev", "annan", "bada", ...LARARE]);
  await assertSucceeds(updateDoc(ref, { status: "finished", finishedAt: serverTimestamp() }));
  await prova("resultatet", (d) => getDoc(doc(d, "liveSessions/finns")), ["elev", "annan", "bada", ...LARARE]);
});

test("Live: frågorna (grPublic, dkPublic) läses av matchens klasser", async () => {
  await env.seed(async (db) => {
    await setDoc(doc(db, "liveSessions/m"), match({ participatingClassIds: ["5a"] }));
    for (const sub of ["grPublic", "dkPublic"]) await setDoc(doc(db, "liveSessions/m", sub, "questions"), { questions: [] });
  });
  for (const sub of ["grPublic", "dkPublic"]) {
    await prova(sub, (db) => getDoc(doc(db, "liveSessions/m", sub, "questions")), ["annan", "bada", ...LARARE]);
  }
});

test("en elev i 15 klasser (klientens tak) får sina listor", async () => {
  const ids = Array.from({ length: 15 }, (_, i) => `k${i}`);
  await env.seed(async (db) => {
    await setDoc(doc(db, "students/elev"), { namn: "elev", classIds: ids });
    for (const id of ids) await setDoc(doc(db, "classes", id), { name: id, studentIds: ["elev"] });
    await setDoc(doc(db, "mattematchKlass/t1_k14"), kopia("k14"));
    await setDoc(doc(db, "liveSessions/m14"), match({ participatingClassIds: ["k14"] }));
  });
  const db = env.som("elev");
  await assertSucceeds(getDocs(query(collection(db, "mattematchKlass"),
    where("classId", "in", ids), where("status", "in", ["active", "stopped"]))));
  await assertSucceeds(getDocs(query(collection(db, "liveSessions"),
    where("status", "in", ["lobby", "live"]), where("participatingClassIds", "array-contains-any", ids))));
});
