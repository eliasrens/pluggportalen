// ============================================================================
// Regel-tester: Rumstid (#1023, docs/DATAMODELL.md `rumstid`).
// ----------------------------------------------------------------------------
// classes/{id}.rumstid är lärarens reglage: en bool som admin och årskurskontot med
// klassen slår på och av, och som klassens elever bara läser. studentData/{uid}.rumstid är
// elevens egen tid (#1022), som src/rum3d/rumstid-spara.js skriver i en transaktion.
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteField, doc, getDoc, runTransaction, setDoc, updateDoc } from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
before(async () => { env = await createRollerEnv("pluggportalen-rules-test-rumstid"); });
after(async () => { if (env?.testEnv) await env.testEnv.cleanup(); });
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
});

const klass = (db, id = "4a") => doc(db, "classes", id);
const lage = async (id = "4a") => (await getDoc(klass(env.admin(), id))).data().rumstid;

describe("Lärarens reglage: classes/{id}.rumstid", () => {
  it("admin och årskurskontot slår på och av i sina klasser", async () => {
    for (const [db, id] of [[env.admin(), "4a"], [env.admin(), "5a"], [env.ak4(), "4a"], [env.ak4(), "4b"], [env.ak5(), "5a"]]) {
      for (const pa of [true, false]) {
        await assertSucceeds(updateDoc(klass(db, id), { rumstid: pa }));
        assert.equal(await lage(id), pa);
      }
    }
  });

  it("fältet får tas bort, och en klass utan fältet kan ändras som förut", async () => {
    await assertSucceeds(updateDoc(klass(env.ak4()), { hiddenModes: ["memory"] }));
    await assertSucceeds(updateDoc(klass(env.ak4()), { rumstid: true }));
    await assertSucceeds(updateDoc(klass(env.ak4()), { rumstid: deleteField() }));
    assert.equal(await lage(), undefined);
  });

  it("läget stoppar inte andra ändringar i klassen", async () => {
    await assertSucceeds(updateDoc(klass(env.ak4()), { rumstid: true }));
    await assertSucceeds(updateDoc(klass(env.ak4()), { hiddenModules: ["lasresan"] }));
    await assertSucceeds(updateDoc(klass(env.admin()), { name: "4A igen" }));
    assert.equal(await lage(), true);
  });

  it("annan årskurs, avstängt konto, elev och utloggad nekas, både på och av", async () => {
    const nekade = { annan: env.ak5(), avstangd: env.ak4av(), elev: env.elev("e4a"), annanElev: env.elev("e5a"), utloggad: env.unauth() };
    for (const fran of [undefined, true]) {
      if (fran) await env.seed((db) => updateDoc(klass(db), { rumstid: fran }));
      for (const [vem, db] of Object.entries(nekade)) {
        for (const till of [true, false, deleteField()]) {
          await assertFails(updateDoc(klass(db), { rumstid: till }), vem);
        }
      }
      assert.equal(await lage(), fran);
    }
  });

  it("allt som inte är en bool nekas, för admin och årskurskontot", async () => {
    for (const db of [env.admin(), env.ak4()]) {
      for (const fel of ["true", "", 1, 0, 1.5, null, {}, { pa: true }, [], [true], new Date()]) {
        await assertFails(updateDoc(klass(db), { rumstid: fel }), JSON.stringify(fel));
      }
    }
    await assertFails(setDoc(klass(env.admin(), "4c"), { name: "4C", studentIds: [], rumstid: "true" }));
    await assertSucceeds(setDoc(klass(env.admin(), "4c"), { name: "4C", studentIds: [], rumstid: true }));
    assert.equal(await lage(), undefined);
  });

  it("tillsammans med ett otillåtet fält nekas hela skrivningen", async () => {
    for (const extra of [{ name: "Smyg" }, { studentIds: [] }, { hiddenVillages: ["4b"] }, { order: 3 }, { rumstidFri: true }, { rum3d: true }]) {
      await assertFails(updateDoc(klass(env.ak4()), { rumstid: true, ...extra }), JSON.stringify(extra));
    }
    await assertFails(updateDoc(klass(env.ak4()), { "rumstid.pa": true }));
    assert.equal(await lage(), undefined);
  });

  it("klassens elev läser läget, en elev i en annan klass gör det inte", async () => {
    await assertSucceeds(updateDoc(klass(env.ak4()), { rumstid: true }));
    assert.equal((await assertSucceeds(getDoc(klass(env.elev("e4a"))))).data().rumstid, true);
    await assertFails(getDoc(klass(env.elev("e5a"))));
  });
});

describe("Elevens egen tid: studentData/{uid}.rumstid", () => {
  const TID = { dag: "2026-12-31", anvant: 60, snabb: 30 };
  const sd = (db, uid = "e4a") => doc(db, "studentData", uid);
  // Samma skrivning som src/rum3d/rumstid-spara.js: läs, och uppdatera bara rumstid.
  const spara = (db, rumstid) => runTransaction(db, async (tx) => {
    await tx.get(sd(db));
    tx.update(sd(db), { rumstid });
  });

  it("eleven sparar sin tid, om och om igen, och inget annat fält ändras", async () => {
    const fore = (await getDoc(sd(env.admin()))).data();
    await assertSucceeds(spara(env.elev("e4a"), TID));
    await assertSucceeds(spara(env.elev("e4a"), { ...TID, anvant: 120 }));
    await assertSucceeds(spara(env.elev("e4a"), { dag: "2027-01-01", anvant: 0, snabb: 0 }));
    assert.deepEqual((await getDoc(sd(env.admin()))).data(), { ...fore, rumstid: { dag: "2027-01-01", anvant: 0, snabb: 0 } });
  });

  it("en klasskamrat, en elev i en annan klass och en utloggad nekas", async () => {
    await env.seed((db) => updateDoc(klass(db), { studentIds: ["e4a", "kamrat"] }));
    await env.seed((db) => setDoc(doc(db, "students", "kamrat"), { namn: "K", username: "kamrat", classIds: ["4a"] }));
    for (const db of [env.elev("kamrat"), env.elev("e5a"), env.unauth()]) {
      await assertFails(updateDoc(sd(db), { rumstid: TID }));
    }
    assert.equal((await getDoc(sd(env.admin()))).data().rumstid, undefined);
  });
});
