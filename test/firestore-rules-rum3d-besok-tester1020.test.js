// Testarens emulatorprov för besöket (#1020): den riktiga data.js mot de riktiga reglerna, och varje skrivväg till kamraten.
// Kör (kräver emulatorn): firebase emulators:exec --only firestore "node --test test/firestore-rules-rum3d-besok-tester1020.test.js"
import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, runTransaction } from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

// src/ importerar Firebase från gstatic: peka på npm-paketet, och låt db vara elevens emulatorkontext.
const bas = import.meta.url;
const url = (kod) => `data:text/javascript,${encodeURIComponent(kod)}`;
const FS = `export * from ${JSON.stringify(import.meta.resolve("firebase/firestore"))};
import { setDoc as s } from ${JSON.stringify(import.meta.resolve("firebase/firestore"))};
export const getFirestore = () => globalThis.__db;
export const setDoc = (ref, ...a) => { globalThis.__forsok.push("setDoc " + ref.path); return s(ref, ...a); };`;
const AUTH = `export const getAuth = () => globalThis.__auth; export const onAuthStateChanged = (_, f) => { globalThis.__lyssnare.push(f); };
export const setPersistence = async () => {}, signOut = async () => {}, signInWithEmailAndPassword = async () => {}, createUserWithEmailAndPassword = async () => {};
export const indexedDBLocalPersistence = 1, browserSessionPersistence = 2, inMemoryPersistence = 3;`;
const krok = `export async function resolve(spec, ctx, next) {
  if (spec.endsWith("/firebase-app.js")) return { shortCircuit: true, url: ${JSON.stringify(url("export const initializeApp = () => ({}), deleteApp = async () => {};"))} };
  if (spec.endsWith("/firebase-auth.js")) return { shortCircuit: true, url: ${JSON.stringify(url(AUTH))} };
  if (spec.endsWith("/firebase-firestore.js") && ctx.parentURL?.includes("/src/")) return { shortCircuit: true, url: ${JSON.stringify(url(FS))} };
  return next(spec, ctx);
}`;

let env, data;
before(async () => {
  env = await createRollerEnv("pluggportalen-rules-test-rum3d-besok-t1020");
  globalThis.__forsok = [];
  globalThis.__lyssnare = [];
  globalThis.__auth = { currentUser: { uid: "e4a", getIdTokenResult: async () => ({ claims: {} }) } };
  globalThis.__db = env.elev("e4a");
  const minne = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
  globalThis.localStorage = minne();
  globalThis.sessionStorage = minne();
  register(url(krok), bas);
  data = await import("../src/data.js");
});
after(async () => { if (env?.testEnv) await env.testEnv.cleanup(); });

const KAMRAT = { coins: 40, ownedItems: ["soffa"], room: { placements: {}, tre: { v: 1, saker: {}, djur: {} } } };
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  globalThis.__forsok.length = 0;
  data.clearStudentDataCache();
  await env.seed(async (db) => {
    for (const id of ["kompis", "utan"]) await setDoc(doc(db, "students", id), { namn: id, username: id, classIds: ["4a"] });
    await setDoc(doc(db, "studentData", "kompis"), KAMRAT);
  });
});
const finns = async (sokvag) => { let ja; await env.seed(async (db) => { ja = (await getDoc(doc(db, sokvag))).exists(); }); return ja; };

describe("besöket mot de riktiga reglerna (testaren, #1020)", () => {
  it("den riktiga getStudentData läser en kamrat utan att skriva", async () => {
    assert.deepEqual(await data.getStudentData("kompis"), KAMRAT);
    assert.equal((await data.getStudent("kompis")).namn, "kompis");
    assert.deepEqual(globalThis.__forsok, []);
  });

  it("kontroll: omvägen ser setDoc (elevens eget dokument saknas och skapas)", async () => {
    await data.getStudentData("e4a").catch(() => null); // finns redan i grunddatan
    assert.deepEqual(globalThis.__forsok, []);
    await env.seed((db) => deleteDoc(doc(db, "studentData", "e4a")));
    data.clearStudentDataCache();
    await data.getStudentData("e4a").catch(() => null);
    assert.deepEqual(globalThis.__forsok, ["setDoc studentData/e4a"]);
  });

  it("kamrat utan studentData: nekas vid läsningen, inget skrivförsök, inget dokument", async () => {
    await assert.rejects(data.getStudentData("utan"), (e) => e.code === "permission-denied");
    assert.deepEqual(globalThis.__forsok, []);
    assert.equal((await data.getStudent("utan")).namn, "utan");
    assert.equal(await finns("studentData/utan"), false);
    // Även om koden kom så långt som till ensureStudentData nekar reglerna.
    await assertFails(setDoc(doc(env.elev("e4a"), "studentData", "utan"), data.defaultStudentData()));
    assert.equal(await finns("studentData/utan"), false);
  });

  it("låst hus: den riktiga getStudentData nekas utan skrivförsök", async () => {
    await env.seed((db) => updateDoc(doc(db, "studentData", "kompis"), { husLast: true }));
    await assert.rejects(data.getStudentData("kompis"), (e) => e.code === "permission-denied");
    assert.deepEqual(globalThis.__forsok, []);
  });

  for (const husLast of [false, true]) {
    it(`alla skrivvägar till kamraten nekas (husLast ${husLast})`, async () => {
      await env.seed((db) => updateDoc(doc(db, "studentData", "kompis"), { husLast }));
      const db = env.elev("e4a"), sd = doc(db, "studentData", "kompis");
      await assertFails(setDoc(sd, { coins: 41 }, { merge: true }));
      await assertFails(setDoc(sd, KAMRAT));
      await assertFails(updateDoc(sd, { "room.paletteId": "sol" }));
      await assertFails(deleteDoc(sd));
      await assertFails(writeBatch(db).update(sd, { coins: 0 }).commit());
      await assertFails(runTransaction(db, async (tx) => { tx.update(sd, { coins: 0 }); }));
      await assertFails(setDoc(doc(db, "students", "kompis"), { namn: "x" }, { merge: true }));
      await assertFails(deleteDoc(doc(db, "students", "kompis")));
      for (const under of ["lasresaAttempts", "ekvationsresa", "ekvationsresaAttempts", "brakresa", "brakresaRounds", "brakresaRewards", "brakresaHunts", "hittaPa"]) {
        await assertFails(addDoc(collection(db, "studentData", "kompis", under), { a: 1 }));
      }
      await assertFails(setDoc(doc(db, "hittaRattMeta", "ledare"), { packs: {} }));
      await assertFails(setDoc(doc(db, "hittaRattPokaler", "kompis"), { packs: {} }));
      await env.seed(async (adm) => assert.deepEqual((await getDoc(doc(adm, "studentData", "kompis"))).data(), { ...KAMRAT, husLast }));
    });
  }

  it("en klasskamrats underlag går inte att läsa: försök och omgångar", async () => {
    const db = env.elev("e4a");
    for (const under of ["lasresaAttempts", "brakresa", "ekvationsresa"]) await assertFails(getDocs(collection(db, "studentData", "kompis", under)));
    await assertSucceeds(getDoc(doc(db, "studentData", "kompis")));
  });

  it("fakta: vem läser en elevs uppgifter och pokaler (olåst och låst)", async () => {
    await env.seed(async (db) => {
      await setDoc(doc(db, "classes", "4a"), { name: "4A", studentIds: ["kompis", "e4a"] });
      await setDoc(doc(db, "students", "e4a"), { namn: "e4a", classIds: ["4a"] });
      await setDoc(doc(db, "students", "e5a"), { namn: "e5a", classIds: ["5a"] });
      await setDoc(doc(db, "students", "kompis"), { namn: "kompis", classIds: ["4a"] });
      await setDoc(doc(db, "hittaRattPokaler", "kompis"), { packs: {} });
    });
    const vem = { kamrat: env.elev("e4a"), annanKlass: env.elev("e5a"), utanKonto: env.elev("finns-ej"), utloggad: env.unauth() };
    const prova = async () => {
      const ut = {};
      for (const [namn, db] of Object.entries(vem)) {
        ut[namn] = await Promise.all(["studentData", "students", "hittaRattPokaler"].map((s) => getDoc(doc(db, s, "kompis")).then(() => "ja", () => "nej")));
      }
      return ut;
    };
    const nej = ["nej", "nej", "nej"];
    assert.deepEqual(await prova(), { kamrat: ["ja", "ja", "ja"], annanKlass: nej, utanKonto: nej, utloggad: nej });
    await env.seed((db) => updateDoc(doc(db, "studentData", "kompis"), { husLast: true }));
    assert.deepEqual(await prova(), { kamrat: ["nej", "ja", "ja"], annanKlass: nej, utanKonto: nej, utloggad: nej });
  });
});
