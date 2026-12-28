// ============================================================================
// Tester-kantfall #944 (Pluggmynt för läxträningen): bonusarna i bocken
// laxor/{id}/elev/{uid}.bonusar mot förfalskade skrivningar – borttagning,
// dubbletter, fler än 18, fel typ, dold läxa, annan elevs bock, annan klass.
// Riggen: test/helpers/roller-env.js. Körs av `npm run test:rules`.
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, serverTimestamp, setDoc, updateDoc, Timestamp } from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
const DAG = 24 * 60 * 60 * 1000;
const ts = (ms) => Timestamp.fromMillis(Date.now() + ms);

before(async () => { env = await createRollerEnv("pluggportalen-rules-test-laxor-mynt-tester"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

const laxaDok = (over = {}) => ({
  classId: "4a", createdBy: "ak4", titel: "Glosor", bilagor: [{ id: "b1", typ: "glosor" }],
  synligFran: ts(-DAG), klarTill: ts(3 * DAG), arkiverad: false, myntPa: true, ...over,
});

beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "laxor", "L1"), laxaDok());
    await setDoc(doc(db, "laxor", "Lsen"), laxaDok({ synligFran: ts(DAG) }));
    await setDoc(doc(db, "laxor", "L1", "elev", "e4a"),
      { classId: "4a", klar: false, bonusar: ["glosor80:b1", "tabellmal:t1"], uppdaterad: ts(-DAG) });
  });
});

const bock = (uid = "e4a", laxa = "L1") => doc(env.as(uid), "laxor", laxa, "elev", uid);
const upd = (bonusar, uid, laxa) => updateDoc(bock(uid, laxa), { bonusar, uppdaterad: serverTimestamp() });

describe("bonusar: förfalskningar (#944 tester)", () => {
  it("borttagning av en bonus nekas, tom lista nekas, fältet raderat nekas", async () => {
    await assertFails(upd(["glosor80:b1"]));
    await assertFails(upd([]));
    await assertFails(setDoc(bock(), { classId: "4a", klar: false, uppdaterad: serverTimestamp() }));
  });
  it("byte av en bonus mot en annan (samma storlek) nekas", async () => {
    await assertFails(upd(["glosor80:b1", "glosor100:b1"]));
  });
  it("samma ordning omkastad går (ingenting nytt)", async () => {
    await assertSucceeds(upd(["tabellmal:t1", "glosor80:b1"]));
  });
  it("dubblett nekas", async () => {
    await assertFails(upd(["glosor80:b1", "tabellmal:t1", "glosor80:b1"]));
  });
  it("18 går, 19 nekas", async () => {
    const ids = Array.from({ length: 17 }, (_, i) => `glosor100:x${i}`);
    await assertSucceeds(upd(["glosor80:b1", "tabellmal:t1", ...ids.slice(0, 16)]));
    await assertFails(upd(["glosor80:b1", "tabellmal:t1", ...ids]));
  });
  it("inte en lista, null, sträng, bool, null i listan nekas (nästlade listor stoppas redan av SDK:t)", async () => {
    await assertFails(upd("glosor80:b1,tabellmal:t1"));
    await assertFails(upd(null));
    await assertFails(upd(["glosor80:b1", "tabellmal:t1", true]));
    await assertFails(upd(["glosor80:b1", "tabellmal:t1", null]));
  });
  it("radbrytning, prefix/suffix utanför mönstret nekas", async () => {
    for (const fel of ["glosor100:b1\n", " glosor100:b1", "xglosor100:b1", "glosor100:b1/../x", "GLOSOR100:b1", ""]) {
      await assertFails(upd(["glosor80:b1", "tabellmal:t1", fel]), JSON.stringify(fel));
    }
  });
  it("läxan inte synlig än: ingen bonus (ingen bock alls)", async () => {
    await assertFails(setDoc(bock("e4a", "Lsen"),
      { classId: "4a", klar: false, bonusar: ["glosor80:b1"], uppdaterad: serverTimestamp() }));
  });
  it("annan elevs bock och elev i annan klass nekas", async () => {
    await assertFails(updateDoc(doc(env.as("e4b"), "laxor", "L1", "elev", "e4a"),
      { bonusar: ["glosor80:b1", "tabellmal:t1", "glosor100:b1"], uppdaterad: serverTimestamp() }));
    await assertFails(setDoc(bock("e4b"),
      { classId: "4a", klar: false, bonusar: ["glosor80:b1"], uppdaterad: serverTimestamp() }));
  });
  it("myntPa slås av efteråt: gamla bonusar kvar går, ny nekas", async () => {
    await env.seed((db) => setDoc(doc(db, "laxor", "L1"), laxaDok({ myntPa: false })));
    await assertSucceeds(updateDoc(bock(), { klar: true, uppdaterad: serverTimestamp() }));
    await assertFails(upd(["glosor80:b1", "tabellmal:t1", "glosor100:b1"]));
  });
});
