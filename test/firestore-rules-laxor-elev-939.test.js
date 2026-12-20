// ============================================================================
// Regel-tester: elevens läxsida (#939, Läxor C) – exakt de frågor och
// skrivningar som src/laxor/elev/laxor-watch.js gör (testnyckel LX).
//   • lyssnaren: classId in [klasser] + arkiverad == false + synligFran i
//     fönstret (> 6 veckor bakåt, <= nu − marginal) + orderBy desc + limit
//   • "nya läxor"-frågan: synligFran > gammal gräns, limit 1
//   • en elev i två klasser (in med två värden)
//   • Klar!-bocken med merge: klar/klarNar/classId/uppdaterad, glosresultat kvar
// Riggen: test/helpers/roller-env.js (e4a i 4a, e4b i 4b). Körs av npm run test:rules.
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  Timestamp, collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";
import { FRAGA_MAX, fragaGranser } from "../src/laxor/elev/laxor-elev-logik.js";

let env;
const DAG = 24 * 60 * 60 * 1000;
const ts = (ms) => Timestamp.fromMillis(Date.now() + ms);
const laxaDok = (over = {}) => ({
  classId: "4a", createdBy: "ak4", titel: "Läxa", amne: null, beskrivning: "",
  bilagor: [{ id: "b1", typ: "text", text: "x" }], synligFran: ts(-DAG), klarTill: ts(3 * DAG), arkiverad: false, myntPa: true, ...over,
});

before(async () => { env = await createRollerEnv("pluggportalen-rules-test-laxor-939"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "laxor", "A1"), laxaDok());
    await setDoc(doc(db, "laxor", "A2"), laxaDok({ synligFran: ts(-3 * DAG) }));
    await setDoc(doc(db, "laxor", "Agammal"), laxaDok({ synligFran: ts(-50 * DAG), klarTill: ts(-45 * DAG) }));
    await setDoc(doc(db, "laxor", "Afram"), laxaDok({ synligFran: ts(DAG) }));
    await setDoc(doc(db, "laxor", "Aark"), laxaDok({ arkiverad: true }));
    await setDoc(doc(db, "laxor", "B1"), laxaDok({ classId: "4b" }));
    await setDoc(doc(db, "laxor", "A1", "elev", "e4a"), {
      classId: "4a", klar: false, klarNar: null, glosor: { b3: { basta: 80, forsok: 2, senast: ts(-DAG) } }, uppdaterad: ts(-DAG),
    });
  });
});

/** Lyssnarens fråga (laxor-watch.js fraga) med fönstret ur fragaGranser. */
function elevFraga(db, klasser, fran, till, max) {
  return query(collection(db, "laxor"), where("classId", "in", klasser), where("arkiverad", "==", false),
    where("synligFran", ">", Timestamp.fromMillis(fran)), where("synligFran", "<=", Timestamp.fromMillis(till)),
    orderBy("synligFran", "desc"), limit(max));
}

describe("elevens lyssnare (#939)", () => {
  it("släpps igenom och ger klassens synliga läxor i fönstret, nyast först", async () => {
    const { fran, till } = fragaGranser(Date.now());
    const s = await assertSucceeds(getDocs(elevFraga(env.as("e4a"), ["4a"], fran, till, FRAGA_MAX)));
    assert.deepEqual(s.docs.map((d) => d.id), ["A1", "A2"], "inte äldre än 6 veckor, inte schemalagd, inte arkiverad");
  });
  it("nekas för en klass eleven inte går i", async () => {
    const { fran, till } = fragaGranser(Date.now());
    await assertFails(getDocs(elevFraga(env.as("e4a"), ["4b"], fran, till, FRAGA_MAX)));
    await assertFails(getDocs(elevFraga(env.as("e4a"), ["4a", "4b"], fran, till, FRAGA_MAX)));
  });
  it("en elev i två klasser: in med båda", async () => {
    await env.seed(async (db) => {
      const k = await getDoc(doc(db, "classes", "4b"));
      await setDoc(doc(db, "classes", "4b"), { ...k.data(), studentIds: [...k.data().studentIds, "e4a"] });
    });
    const { fran, till } = fragaGranser(Date.now());
    const s = await assertSucceeds(getDocs(elevFraga(env.as("e4a"), ["4a", "4b"], fran, till, FRAGA_MAX)));
    assert.deepEqual(s.docs.map((d) => d.id).sort(), ["A1", "A2", "B1"]);
  });
  it('"nya läxor"-frågan (limit 1, efter den gamla gränsen) släpps igenom', async () => {
    const { till } = fragaGranser(Date.now());
    const s = await assertSucceeds(getDocs(elevFraga(env.as("e4a"), ["4a"], Date.now() - 2 * DAG, till, 1)));
    assert.deepEqual(s.docs.map((d) => d.id), ["A1"]);
    const tom = await assertSucceeds(getDocs(elevFraga(env.as("e4a"), ["4a"], till - 1000, till, 1)));
    assert.equal(tom.size, 0);
  });
});

describe("Klar!-bocken (#939, sattKlar)", () => {
  const skriv = (uid, laxa, klar) => setDoc(doc(env.as(uid), "laxor", laxa, "elev", uid), {
    classId: "4a", klar, klarNar: klar ? serverTimestamp() : null, uppdaterad: serverTimestamp(),
  }, { merge: true });
  it("bocka i och ur – glosresultatet (E) finns kvar", async () => {
    await assertSucceeds(skriv("e4a", "A1", true));
    let d = (await getDoc(doc(env.as("e4a"), "laxor", "A1", "elev", "e4a"))).data();
    assert.equal(d.klar, true);
    assert.ok(d.klarNar);
    assert.equal(d.glosor.b3.basta, 80);
    await assertSucceeds(skriv("e4a", "A1", false));
    d = (await getDoc(doc(env.as("e4a"), "laxor", "A1", "elev", "e4a"))).data();
    assert.equal(d.klar, false);
    assert.equal(d.klarNar, null);
  });
  it("ny bock (inget dokument än) går också", async () => {
    await assertSucceeds(skriv("e4a", "A2", true));
  });
  it("inte i en annan klass läxa, inte en schemalagd, inte någon annans bock", async () => {
    await assertFails(setDoc(doc(env.as("e4a"), "laxor", "B1", "elev", "e4a"), {
      classId: "4b", klar: true, klarNar: serverTimestamp(), uppdaterad: serverTimestamp(),
    }));
    await assertFails(skriv("e4a", "Afram", true));
    await assertFails(updateDoc(doc(env.as("e4b"), "laxor", "A1", "elev", "e4a"), { klar: true, uppdaterad: serverTimestamp() }));
  });
});
