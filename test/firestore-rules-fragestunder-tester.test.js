// ============================================================================
// Regel-tester (Tester #930, testnyckel FK): kantfall utöver
// test/firestore-rules-fragestunder.test.js – resultat för eleven, elevens
// skrivförsök på frågestunden, blandade svarsvärden, frågestund som saknas.
// Riggen: test/helpers/roller-env.js. Körs av `npm run test:rules`.
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { arrayRemove, deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc, Timestamp } from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
before(async () => { env = await createRollerEnv("pluggportalen-rules-test-fragestunder-tester"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

const FRAGOR = [
  { id: "f1", typ: "rosta", text: "Vad?", alternativ: [{ text: "Film" }, { text: "Rast" }], flera: true },
  { id: "f2", typ: "onska", text: "Önska" },
  { id: "f3", typ: "skala", text: "Hur?", stil: "stjarnor" },
];
const RESULTAT = { antalSvar: 1, fragor: { f3: { antal: 1, fordelning: [0, 0, 0, 1, 0], medel: 4 } } };
const fsDok = (over = {}) => ({
  classId: "4a", createdBy: "ak4", titel: "T", fragor: FRAGOR, visning: "live", anonym: true,
  visaForElever: false, status: "oppen", ...over,
});
const fsRef = (db, id) => doc(db, "fragestunder", id);
const svarRef = (db, fs, uid) => doc(db, "fragestunder", fs, "svar", uid);
const skriv = (fs, svar, uid = "e4a") => setDoc(svarRef(env.as(uid), fs, uid), { classId: "4a", svar, uppdaterad: serverTimestamp() });

beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(fsRef(db, "fs-oppen"), fsDok());
    await setDoc(fsRef(db, "fs-res"), fsDok({ status: "stangd", visaForElever: true, resultat: RESULTAT }));
    await setDoc(svarRef(db, "fs-oppen", "e4a"), { classId: "4a", svar: { f3: 2 }, uppdaterad: Timestamp.fromMillis(Date.now() - 60000) });
  });
});

describe("FK tester: resultat och elevens skrivningar på frågestunden", () => {
  it("eleven i klassen läser resultatet i en stängd frågestund, andra klasser inte", async () => {
    const s = await assertSucceeds(getDoc(fsRef(env.as("e4a"), "fs-res")));
    assert.deepEqual(s.data().resultat, RESULTAT);
    await assertFails(getDoc(fsRef(env.as("e4b"), "fs-res")));
  });
  it("eleven kan inte skriva resultat, status eller visaForElever, och inte skapa eller radera", async () => {
    const e = env.as("e4a");
    await assertFails(updateDoc(fsRef(e, "fs-res"), { resultat: { antalSvar: 99, fragor: {} } }));
    await assertFails(updateDoc(fsRef(e, "fs-oppen"), { visaForElever: true }));
    await assertFails(deleteDoc(fsRef(e, "fs-res")));
    await assertFails(setDoc(fsRef(e, "ny"), fsDok({ createdBy: "e4a", status: "forberedd" })));
  });
  it("resultat kan inte skapas direkt (skapa = förberedd/öppen)", async () => {
    await assertFails(setDoc(fsRef(env.ak4(), "ny"), fsDok({ visaForElever: true, resultat: RESULTAT })));
  });
  it("resultat måste vara en map", async () => {
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-res"), { resultat: "x" }));
  });
});

describe("FK tester: svarsvärden", () => {
  it("blandad lista (index + text) och flyttal nekas", async () => {
    await assertFails(skriv("fs-oppen", { f1: [0, "a"] }));
    await assertFails(skriv("fs-oppen", { f2: ["a", 1] }));
    await assertFails(skriv("fs-oppen", { f3: 2.5 }));
    await assertFails(skriv("fs-oppen", { f1: [-1] }));
    await assertFails(skriv("fs-oppen", { f3: true }));
  });
  it("rimliga värden för alla tre typerna går igenom", async () => {
    await assertSucceeds(skriv("fs-oppen", { f1: [0, 1], f2: ["Film", "Glass"], f3: 5 }));
    await assertSucceeds(skriv("fs-oppen", { f1: [0, 1, 2, 3, 4, 5, 6, 7], f2: [], f3: null }));
  });
  it("svar på en frågestund som inte finns nekas", async () => {
    await assertFails(skriv("saknas", { f3: 3 }));
  });
  it("elev som lämnat klassen kan inte svara längre", async () => {
    await env.seed(async (db) => {
      await updateDoc(doc(db, "classes", "4a"), { studentIds: arrayRemove("e4a") });
      await updateDoc(doc(db, "students", "e4a"), { classIds: [] });
    });
    await assertFails(skriv("fs-oppen", { f3: 3 }));
  });
  it("orphan-svar: läraren kan radera ett svar (classId på svaret) även när frågestunden är borta", async () => {
    await env.seed((db) => deleteDoc(fsRef(db, "fs-oppen")));
    await assertSucceeds(deleteDoc(svarRef(env.ak4(), "fs-oppen", "e4a")));
  });
  it("orphan-svar: läsning när frågestunden är borta (bara eleven själv)", async () => {
    await env.seed((db) => deleteDoc(fsRef(db, "fs-oppen")));
    await assertSucceeds(getDoc(svarRef(env.as("e4a"), "fs-oppen", "e4a")));
    await assertFails(getDoc(svarRef(env.ak4(), "fs-oppen", "e4a")), "känd begränsning: lärarens läsning slår upp frågestunden");
  });
});
