// ============================================================================
// Delad emulator-rigg för regel-testerna (firestore-rules*.test.js).
// ----------------------------------------------------------------------------
// Initierar @firebase/rules-unit-testing mot den RIKTIGA firestore.rules och
// exponerar de tre kontexterna testerna resonerar i:
//   * unauth()  – ingen Auth alls
//   * elev(uid) – inloggad elev, uid == doc-id, ingen teacher-claim
//   * teacher() – admin (claims teacher + admin, #678 – årskurskonton testas
//                 i firestore-rules-roller-*.test.js)
// Varje testfil skapar sin EGEN rigg med ett UNIKT projectId (node --test kan
// köra filerna parallellt mot samma emulator – olika projekt = ingen krock)
// och äger sin egen seed i beforeEach.
// ============================================================================

import { readFileSync } from "node:fs";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";

/**
 * Skapa en regel-testrigg mot firestore.rules.
 * @param {string} projectId unikt per testfil
 * @returns {Promise<{testEnv, unauth, elev, teacher}>}
 */
export async function createRulesEnv(projectId) {
  const testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"),
    },
  });
  return {
    testEnv,
    unauth: () => testEnv.unauthenticatedContext().firestore(),
    elev: (uid) => testEnv.authenticatedContext(uid).firestore(),
    teacher: () => testEnv.authenticatedContext("larare1", { teacher: true, admin: true }).firestore(),
  };
}

/**
 * Elevkonton: students/{uid} för testets elever. Ett konto utan elevdokument är
 * inte en elev i reglerna (riktigElev). Anropas i beforeEach efter clearFirestore.
 * @param {{testEnv: object}} env riggen från createRulesEnv
 * @param {Record<string, string[]>} elever { uid: [klass-id, …] }
 */
export async function seedElever(env, elever) {
  await env.testEnv.withSecurityRulesDisabled(async (ctx) => {
    for (const [uid, classIds] of Object.entries(elever)) {
      await setDoc(doc(ctx.firestore(), "students", uid), { namn: uid, username: uid, classIds });
    }
  });
}
