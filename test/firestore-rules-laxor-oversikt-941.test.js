// ============================================================================
// Regel-tester: lärarens "18 av 24 klara" och översikt (#941, Läxor F) –
// exakt de läsningar som src/laxor/larare/laxl-klara.js gör (testnyckel LX).
//   • räknefrågan: getCountFromServer(elev where klar == true) – läraren med
//     klassen, aldrig en annan lärare eller en klasskamrat
//   • översikten: getDocs(laxor/{id}/elev) – samma
//   • en RIKTIG klasskamrat (e4a2 i 4a) läser aldrig någon annans bock
//   • Klar! i och ur syns i lärarens siffra
// Riggen: test/helpers/roller-env.js (+ e4a2 i 4a). Körs av npm run test:rules.
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  Timestamp, arrayUnion, collection, doc, getCountFromServer, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
const DAG = 24 * 60 * 60 * 1000;
const ts = (ms) => Timestamp.fromMillis(Date.now() + ms);
const laxaDok = (over = {}) => ({
  classId: "4a", createdBy: "ak4", titel: "Läxa", amne: null, beskrivning: "",
  bilagor: [{ id: "b1", typ: "text", text: "x" }], synligFran: ts(-DAG), klarTill: ts(3 * DAG), arkiverad: false, myntPa: true, ...over,
});

before(async () => { env = await createRollerEnv("pluggportalen-rules-test-laxor-941"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "students", "e4a2"), { namn: "e4a2", username: "e4a2", classIds: ["4a"] });
    await updateDoc(doc(db, "classes", "4a"), { studentIds: arrayUnion("e4a2") });
    await setDoc(doc(db, "laxor", "L1"), laxaDok());
    await setDoc(doc(db, "laxor", "L1", "elev", "e4a"), {
      classId: "4a", klar: true, klarNar: ts(-1000), tabell: { b1: { basta: 12, ratt: 30, forsok: 2, senast: ts(-1000) } }, uppdaterad: ts(-1000),
    });
  });
});

const bockar = (db) => collection(db, "laxor", "L1", "elev");
const klara = (db) => query(bockar(db), where("klar", "==", true));
const elev = (uid) => env.as(uid);

describe('"X av N klara" (#941)', () => {
  it("läraren med klassen räknar och läser bockarna", async () => {
    const n = await assertSucceeds(getCountFromServer(klara(env.ak4())));
    assert.equal(n.data().count, 1);
    const s = await assertSucceeds(getDocs(bockar(env.ak4())));
    assert.deepEqual(s.docs.map((d) => d.id), ["e4a"]);
    await assertSucceeds(getCountFromServer(klara(env.admin())));
  });
  it("en annan lärare får varken räkna eller läsa", async () => {
    await assertFails(getCountFromServer(klara(env.ak5())));
    await assertFails(getDocs(bockar(env.ak5())));
  });
  it("en klasskamrat (samma klass) läser aldrig någon annans bock – inte heller räknar", async () => {
    await assertFails(getDoc(doc(elev("e4a2"), "laxor", "L1", "elev", "e4a")));
    await assertFails(getDocs(bockar(elev("e4a2"))));
    await assertFails(getCountFromServer(klara(elev("e4a2"))));
    await assertFails(getCountFromServer(klara(elev("e4a"))), "inte heller den som själv har en bock");
    await assertSucceeds(getDoc(doc(elev("e4a2"), "laxor", "L1", "elev", "e4a2")), "sin egen (inte skapad än)");
  });
  it("Klar! ur och i igen syns i lärarens siffra", async () => {
    const ref = (uid) => doc(elev(uid), "laxor", "L1", "elev", uid);
    await assertSucceeds(setDoc(ref("e4a"), { classId: "4a", klar: false, klarNar: null, uppdaterad: serverTimestamp() }, { merge: true }));
    assert.equal((await getCountFromServer(klara(env.ak4()))).data().count, 0);
    const kvar = (await getDoc(doc(env.ak4(), "laxor", "L1", "elev", "e4a"))).data();
    assert.equal(kvar.tabell.b1.basta, 12, "tabellresultatet finns kvar efter att bocken tagits ur");
    await assertSucceeds(setDoc(ref("e4a"), { classId: "4a", klar: true, klarNar: serverTimestamp(), uppdaterad: serverTimestamp() }, { merge: true }));
    await assertSucceeds(setDoc(ref("e4a2"), { classId: "4a", klar: true, klarNar: serverTimestamp(), uppdaterad: serverTimestamp() }, { merge: true }));
    assert.equal((await getCountFromServer(klara(env.ak4()))).data().count, 2);
  });
});
