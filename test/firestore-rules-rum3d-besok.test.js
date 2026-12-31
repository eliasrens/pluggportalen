// ============================================================================
// Regel-tester: besöket hos en klasskamrat i 3D (#1020).
// ----------------------------------------------------------------------------
// Besöket behöver ingen ny regel. Testerna visar att de fyra läsningarna i
// src/pages-klasskamrat.js går igenom, att ett låst hus och ett rum som inte finns nekas,
// och att besökaren inte kan ändra något hos kamraten ens om koden skulle försöka.
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
before(async () => { env = await createRollerEnv("pluggportalen-rules-test-rum3d-besok"); });
after(async () => { if (env?.testEnv) await env.testEnv.cleanup(); });

const KAMRAT = {
  coins: 40, ownedItems: ["soffa", "mat-pizza"], matTugg: { "mat-pizza": 1 }, pets: [{ id: "p1", name: "Gnistan" }],
  room: { placements: {}, tre: { v: 1, saker: { soffa: { x: 0, z: 0, r: 0 } }, djur: { p1: { x: 1, z: 1 } } } },
};
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "students", "kompis"), { namn: "Kompis", username: "kompis", classId: "4a", classIds: ["4a"] });
    await setDoc(doc(db, "studentData", "kompis"), KAMRAT);
    await setDoc(doc(db, "hittaRattPokaler", "kompis"), { packs: { "sverige-lan": { titel: "Sveriges län", typ: "area" } } });
  });
});
const hos = (samling = "studentData") => doc(env.elev("e4a"), samling, "kompis");

describe("besök hos en klasskamrat (#1020)", () => {
  it("de fyra läsningarna går igenom, och hela 3D-rummet följer med", async () => {
    const sd = await assertSucceeds(getDoc(hos()));
    assert.deepEqual(sd.data(), KAMRAT);
    await assertSucceeds(getDoc(hos("students")));
    const klasser = await assertSucceeds(getDocs(query(collection(env.elev("e4a"), "classes"), where("studentIds", "array-contains", "e4a"))));
    assert.deepEqual(klasser.docs.map((d) => d.id), ["4a"]);
    assert.ok((await assertSucceeds(getDoc(hos("hittaRattPokaler")))).data().packs["sverige-lan"]);
    await env.seed((db) => deleteDoc(doc(db, "hittaRattPokaler", "kompis")));
    assert.equal((await assertSucceeds(getDoc(hos("hittaRattPokaler")))).exists(), false, "ett pokaldokument som saknas är inte ett fel");
  });

  it("en elev i en annan klass kommer inte åt något av det", async () => {
    for (const samling of ["studentData", "students", "hittaRattPokaler"]) await assertFails(getDoc(doc(env.elev("e5a"), samling, "kompis")), samling);
  });

  it("den som går i två klasser kan besöka en kamrat i var och en, men inte i en tredje", async () => {
    await env.seed(async (db) => {
      await updateDoc(doc(db, "students", "e4a"), { classIds: ["5a", "4a"] });
      await updateDoc(doc(db, "classes", "5a"), { studentIds: ["e5a", "e4a"] });
    });
    const db = env.elev("e4a");
    const klasser = await assertSucceeds(getDocs(query(collection(db, "classes"), where("studentIds", "array-contains", "e4a"))));
    assert.deepEqual(klasser.docs.map((d) => d.id).sort(), ["4a", "5a"]);
    for (const samling of ["studentData", "students", "hittaRattPokaler"]) {
      for (const id of ["kompis", "e5a"]) await assertSucceeds(getDoc(doc(db, samling, id)), `${samling}/${id}`);
      await assertFails(getDoc(doc(db, samling, "e6a")), samling);
    }
  });

  it("ett låst hus nekas, och namnet till rutan går att läsa", async () => {
    await env.seed((db) => updateDoc(doc(db, "studentData", "kompis"), { husLast: true }));
    await assertFails(getDoc(hos()));
    assert.equal((await assertSucceeds(getDoc(hos("students")))).data().namn, "Kompis");
  });

  it("en kamrat utan uppgifter nekas: besöket kommer aldrig till raden som skapar dem", async () => {
    await env.seed((db) => deleteDoc(doc(db, "studentData", "kompis")));
    await assertFails(getDoc(hos()));
    await assertFails(setDoc(hos(), { coins: 0 }));
  });

  it("utan inloggning går det inte att titta in", async () => {
    await assertFails(getDoc(doc(env.unauth(), "studentData", "kompis")));
  });

  it("besökaren kan inte skriva: möbler, djur, mat, namn, låset eller allt", async () => {
    for (const andring of [
      { "room.tre.saker.soffa": { x: 1, z: 0, r: 0 } }, { "room.tre.saker.soffa": deleteField() }, { "room.tre.djur.p1": deleteField() },
      { "extraRooms.0.tre.v": 1 }, { "matTugg.mat-pizza": 2 }, { pets: [{ id: "p1", name: "Nytt" }] }, { husLast: true }, { coins: 0 },
    ]) await assertFails(updateDoc(hos(), andring), JSON.stringify(Object.keys(andring)));
    await assertFails(setDoc(hos(), {}));
    await assertFails(deleteDoc(hos()));
    await env.seed(async (db) => assert.deepEqual((await getDoc(doc(db, "studentData", "kompis"))).data(), KAMRAT));
  });
});
