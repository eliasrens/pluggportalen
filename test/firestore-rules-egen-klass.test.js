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
  Timestamp, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where, writeBatch,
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
