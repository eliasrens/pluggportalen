// ============================================================================
// Regel-tester: Fråga klassen, kärnans version (#951, testnyckel FK).
// ----------------------------------------------------------------------------
// fragestunder.karnaVersion är ett valfritt heltal 1–1000. Frågestunder från
// före #951 saknar fältet och ska fungera som förut.
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteField, doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { KARNA_VERSION } from "../src/fraga/delat.js";
import { validateFragestund } from "../src/fraga/fraga-modell.js";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
before(async () => { env = await createRollerEnv("pluggportalen-rules-test-fragestunder-karna"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

const { karnaVersion, ...UTAN } = validateFragestund({
  classId: "4a", titel: "Fredag", fragor: [{ typ: "skala", text: "Hur kändes lektionen?" }], visaForElever: true,
}).value;
const fsDok = (over = {}) => ({ ...UTAN, createdBy: "ak4", status: "forberedd", ...over });
const fsRef = (db, id) => doc(db, "fragestunder", id);
const RESULTAT = { antalSvar: 0, fragor: { f1: { antal: 0, fordelning: [0, 0, 0, 0, 0], medel: 0 } } };

beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(fsRef(db, "fs-utan"), fsDok());
    await setDoc(fsRef(db, "fs-med"), fsDok({ karnaVersion: KARNA_VERSION }));
  });
});

const OGILTIGA = [0, -1, 1001, 1.5, "1", true, null, [1], { v: 1 }];

describe("fragestunder.karnaVersion", () => {
  it("skapa: med fältet (1–1000) och utan fältet", async () => {
    await assertSucceeds(setDoc(fsRef(env.ak4(), "n1"), { ...fsDok({ karnaVersion }), skapad: serverTimestamp() }));
    await assertSucceeds(setDoc(fsRef(env.ak4(), "n2"), fsDok({ karnaVersion: 1000 })));
    await assertSucceeds(setDoc(fsRef(env.ak4(), "n3"), fsDok()));
  });
  it("skapa: fel typ eller utanför 1–1000 nekas", async () => {
    for (const v of OGILTIGA) await assertFails(setDoc(fsRef(env.ak4(), "n4"), fsDok({ karnaVersion: v })));
  });
  it("ändra: fel typ eller utanför 1–1000 nekas", async () => {
    for (const v of OGILTIGA) await assertFails(updateDoc(fsRef(env.ak4(), "fs-utan"), { karnaVersion: v }));
  });
  for (const id of ["fs-utan", "fs-med"]) {
    it(`${id}: ändra, öppna, stänga, publicera resultat och öppna igen som förut`, async () => {
      const ref = fsRef(env.ak4(), id);
      await assertSucceeds(updateDoc(ref, { titel: "Ny titel" }));
      await assertSucceeds(updateDoc(ref, { status: "oppen", oppnad: serverTimestamp() }));
      await assertSucceeds(setDoc(doc(env.as("e4a"), "fragestunder", id, "svar", "e4a"), {
        classId: "4a", svar: { f1: 4 }, uppdaterad: serverTimestamp(),
      }));
      await assertSucceeds(updateDoc(ref, { status: "stangd", stangd: serverTimestamp() }));
      await assertSucceeds(updateDoc(ref, { resultat: RESULTAT }));
      await assertSucceeds(updateDoc(ref, { status: "oppen", stangd: deleteField(), resultat: deleteField() }));
    });
  }
  it("en äldre förberedd frågestund får fältet när den sparas på nytt", async () => {
    await assertSucceeds(updateDoc(fsRef(env.ak4(), "fs-utan"), { titel: "Ny titel", karnaVersion: KARNA_VERSION }));
  });
});
