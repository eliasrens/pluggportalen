// ============================================================================
// Delad fixtur: de konton varje läsregel prövas med (firestore-rules-konton*.test.js).
// ----------------------------------------------------------------------------
//   utan     inloggad, står i klassens studentIds men saknar elevdokument
//   elev     elev i klassen 4a                annan   elev i klassen 5a
//   bada     elev i 4a och 5a                 kompis  elev i 4a (den som läses)
//   klasslos elev utan klass (classIds: [])   gammal  elevdokument med bara namn,
//                                                     utan username och classIds
//   ak4      årskurslärare med 4a             ak5     årskurslärare med 5a
//   admin    admin                            utloggad
// ============================================================================

import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { createRulesEnv, seedElever } from "./rules-env.js";

export const KLASSER = {
  "4a": ["utan", "elev", "kompis", "bada"],
  "5a": ["annan", "bada"],
};
const ELEVER = { elev: ["4a"], kompis: ["4a"], annan: ["5a"], bada: ["4a", "5a"], klasslos: [] };
export const KONTON = ["utloggad", "utan", "elev", "annan", "bada", "klasslos", "gammal", "ak4", "ak5", "admin"];

export async function createKontonEnv(projectId) {
  const env = await createRulesEnv(projectId);
  const arskurs = { teacher: true, role: "arskurs" };
  const claims = { ak4: arskurs, ak5: arskurs, admin: { teacher: true, admin: true } };
  return {
    ...env,
    som: (konto) => konto === "utloggad" ? env.unauth() : env.testEnv.authenticatedContext(konto, claims[konto]).firestore(),
    seed: (fn) => env.testEnv.withSecurityRulesDisabled((ctx) => fn(ctx.firestore())),
  };
}

/** Läs med varje konto: `far` går igenom, resten nekas. Alla avvikelser i samma fel. */
export async function provaKonton(env, namn, las, far) {
  const fel = [];
  for (const konto of KONTON) {
    await (far.includes(konto) ? assertSucceeds : assertFails)(las(env.som(konto), konto))
      .catch((e) => fel.push(`${konto} ${far.includes(konto) ? "ska få" : "ska nekas"}: ${e.message}`));
  }
  assert.deepEqual(fel, [], namn);
}

/** Konton och klasser. `klass` = extra fält på klassdokumenten. */
export async function seedKonton(env, klass = {}) {
  await seedElever(env, ELEVER);
  await env.seed(async (db) => {
    await setDoc(doc(db, "students", "gammal"), { namn: "gammal" });
    for (const [uid, classIds] of [["ak4", ["4a"]], ["ak5", ["5a"]]]) {
      await setDoc(doc(db, "teacherAccounts", uid), { username: uid, displayName: uid, role: "arskurs", classIds, active: true });
    }
    for (const [id, studentIds] of Object.entries(KLASSER)) {
      await setDoc(doc(db, "classes", id), { name: id.toUpperCase(), studentIds, ...klass });
    }
  });
}
