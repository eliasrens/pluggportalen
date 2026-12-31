// ============================================================================
// Kontokravet i firestore.rules: riktigElev, larare, riktigtKonto, egenKlass.
// ----------------------------------------------------------------------------
// Varje berörd samling läses av samma konton (helpers/konton-env.js). Att vara
// inloggad räcker inte: ett konto utan elevdokument läser bara sitt eget, även
// om uid:t står i klassens studentIds.
//
// Körs via:  npm run test:rules
// ============================================================================

import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  Timestamp, collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import { KONTON, createKontonEnv, provaKonton, seedKonton } from "./helpers/konton-env.js";

let env;
before(async () => { env = await createKontonEnv("pluggportalen-rules-konton"); });
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedKonton(env, { enabledModules: ["matchdagen"] });
});
after(async () => { await env.testEnv.cleanup(); });

const ELEVER = ["elev", "annan", "bada", "klasslos", "gammal"];
const ALLA = [...ELEVER, "ak4", "ak5", "admin"];
const KLASSEN = ["elev", "bada", "ak4", "admin"];
const LARARE = ["ak4", "ak5", "admin"];

const prova = (namn, las, far) => provaKonton(env, namn, las, far);

const FORR = Timestamp.fromMillis(Date.now() - 3_600_000);
const DOK = {
  "subjects/so": { name: "SO" },
  "subjects/so/areas/o1": { title: "Område" },
  "classProjections/4a": { members: {} },
  "classProjects/4a": { projects: {} },
  "mathCompetitions/c1": { name: "Tävling", participatingClassIds: ["4a"] },
  "mathCompetitions/c1/scores/kompis": { uid: "kompis", classId: "4a", name: "kompis", correct: 3 },
  "mathCompetitions/c1/classCounters/4a_0": { classId: "4a", correct: 3 },
  "liveSessions/s1": { format: "klassmatchen", status: "live", participatingClassIds: ["4a"] },
  "liveSessions/s1/grPublic/questions": { questions: [] },
  "liveSessions/s1/dkPublic/questions": { questions: [] },
  "classCenters/4a": { kassorer: [] },
  "classCenters/4a/expShards/0": { total: 1 },
  "classCenters/4a/fund/soffa": { collected: 1 },
  "classCenters/4a/trophies/larare-1": { typ: "larare" },
  "classCenters/4a/layout/current": { items: [] },
  "classCenters/4a/layoutHistory/0": { items: [] },
  "classCenters/4a/kassa/saldo": { saldo: 5 },
  "classCenters/4a/kassaHistorik/t1": { typ: "in", belopp: 5 },
  "hittaRattBoards/p1": { rows: [] },
  "hittaRattMeta/egnaPack": { packs: [] },
  "hittaRattMeta/ledare": { packs: {} },
  "hittaRattPacks/e-1": { items: [] },
  "hittaRattBilder/e-1--a": { packId: "e-1" },
  "mdTopplista/skolan": { arskurser: {} },
  "provTillfallen/p1": { classId: "4a", status: "oppet" },
  "brakresaRecommendations/r1": { classId: "4a", active: true },
  "schackKlass/4a": { vantar: {} },
  "mdLobby/4a": { vantar: {} },
  "laxor/l1": { classId: "4a", synligFran: FORR, arkiverad: false },
  "fragestunder/f1": { classId: "4a", status: "oppen" },
};
const seedDok = () => env.seed(async (db) => {
  for (const [stig, data] of Object.entries(DOK)) await setDoc(doc(db, stig), data);
});

test("gemensamma läsningar: varje elev och lärare, aldrig ett konto utan elevdokument", async () => {
  await seedDok();
  for (const stig of ["subjects/so", "subjects/so/areas/o1", "hittaRattMeta/egnaPack", "hittaRattPacks/e-1", "hittaRattBilder/e-1--a"]) {
    await prova(stig, (db) => getDoc(doc(db, stig)), ALLA);
  }
});

test("klassens uppgifter: elever i klassen och alla lärare", async () => {
  await seedDok();
  for (const stig of ["classes/4a", "students/kompis", "classProjections/4a", "classProjects/4a",
    "mathCompetitions/c1/scores/kompis", "mathCompetitions/c1/classCounters/4a_0", "liveSessions/s1",
    "liveSessions/s1/grPublic/questions", "liveSessions/s1/dkPublic/questions", "classCenters/4a/expShards/0",
    "classCenters/4a/fund/soffa", "classCenters/4a/trophies/larare-1", "classCenters/4a/layout/current",
    "classCenters/4a/layoutHistory/0"]) {
    await prova(stig, (db) => getDoc(doc(db, stig)), ["elev", "bada", ...LARARE]);
  }
});

test("hela skolans uppgifter: bara lärare, även som lista", async () => {
  await seedDok();
  for (const stig of ["mathCompetitions/c1", "hittaRattBoards/p1", "hittaRattMeta/ledare", "mdTopplista/skolan"]) {
    await prova(stig, (db) => getDoc(doc(db, stig)), LARARE);
  }
  for (const samling of ["classes", "students", "mathCompetitions", "hittaRattBoards", "hittaRattMeta", "mdTopplista",
    "classProjections", "classProjects"]) {
    await prova(samling, (db) => getDocs(collection(db, samling)), LARARE);
  }
  await prova("liveSessions", (db) => getDocs(query(collection(db, "liveSessions"), where("status", "in", ["lobby", "live"]))), LARARE);
  await prova("scores", (db) => getDocs(query(collection(db, "mathCompetitions/c1/scores"), orderBy("correct", "desc"), limit(25))), LARARE);
});

test("klassens läsningar: elev i klassen med elevdokument, och lärare med klassen", async () => {
  await seedDok();
  for (const stig of ["classCenters/4a", "classCenters/4a/kassa/saldo", "classCenters/4a/kassaHistorik/t1", "provTillfallen/p1",
    "brakresaRecommendations/r1", "schackKlass/4a", "mdLobby/4a", "laxor/l1", "fragestunder/f1"]) {
    await prova(stig, (db) => getDoc(doc(db, stig)), KLASSEN);
  }
});

test("klassens listor: samma krav på frågan (classId == 4a)", async () => {
  await seedDok();
  const fraga = (db, samling, ...villkor) => getDocs(query(collection(db, samling), where("classId", "==", "4a"), ...villkor));
  await prova("provTillfallen", (db) => fraga(db, "provTillfallen", where("status", "==", "oppet")), KLASSEN);
  await prova("fragestunder", (db) => fraga(db, "fragestunder", where("status", "==", "oppen")), KLASSEN);
  await prova("brakresaRecommendations", (db) => fraga(db, "brakresaRecommendations"), KLASSEN);
});

test("studentData: klasskamrater läser när huset är olåst, årskursläraren bara sina elever", async () => {
  await env.seed((db) => setDoc(doc(db, "studentData/kompis"), { coins: 1 }));
  await prova("olåst", (db) => getDoc(doc(db, "studentData/kompis")), KLASSEN);
  await env.seed((db) => setDoc(doc(db, "studentData/kompis"), { coins: 1, husLast: true }));
  await prova("låst", (db) => getDoc(doc(db, "studentData/kompis")), ["ak4", "admin"]);
});

test("saknat parti eller vänskapsmatch: tomt svar för elever och lärare, annars nekas", async () => {
  await prova("schackPartier", (db) => getDoc(doc(db, "schackPartier/finns-inte")), ALLA);
  await prova("mdVanskap", (db) => getDoc(doc(db, "mdVanskap/finns-inte")), ALLA);
});

test("eget elevdokument: kontot utan dokument får svaret att det saknas", async () => {
  const snap = await assertSucceeds(getDoc(doc(env.som("utan"), "students/utan")));
  assert.equal(snap.exists(), false);
  assert.equal((await assertSucceeds(getDoc(doc(env.som("elev"), "students/elev")))).exists(), true);
});

test("skapa studentData och ett försök i Hitta rätt kräver ett elevdokument", async () => {
  for (const [konto, kontroll] of [["utan", assertFails], ["elev", assertSucceeds]]) {
    const db = env.som(konto);
    await kontroll(setDoc(doc(db, "studentData", konto), { coins: 0, xp: 0 }));
    await kontroll(setDoc(doc(db, "hittaRattAttempts", `forsok-${konto}-01`), {
      uid: konto, packId: "varlden", startedAt: serverTimestamp(), status: "open",
    }));
  }
});

test("Live: en match vars tid gått ut avslutas av ett riktigt konto", async () => {
  const seedMatch = () => env.seed((db) => setDoc(doc(db, "liveSessions/s2"), {
    format: "klassmatchen", status: "live", participatingClassIds: ["4a"], startedAt: FORR, countdownSeconds: 3, durationSeconds: 60,
  }));
  for (const konto of KONTON) {
    await seedMatch();
    await (ALLA.includes(konto) ? assertSucceeds : assertFails)(
      updateDoc(doc(env.som(konto), "liveSessions/s2"), { status: "finished", finishedAt: serverTimestamp() }));
  }
});

test("ett avstängt årskurskonto läser varken gemensamma eller klassens uppgifter", async () => {
  await seedDok();
  await env.seed((db) => updateDoc(doc(db, "teacherAccounts/ak4"), { active: false }));
  for (const stig of ["subjects/so", "classes/4a", "students/kompis", "liveSessions/s1", "schackKlass/4a", "mdTopplista/skolan"]) {
    await assertFails(getDoc(doc(env.som("ak4"), stig)));
  }
});
