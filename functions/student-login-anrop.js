// ============================================================================
// Pluggporten – elevernas inloggning, callables (functions/student-login-anrop.js)
// ----------------------------------------------------------------------------
//   updateStudentLogin  läraren byter en elevs användarnamn/lösenord (login-core.js)
//   adminCreateStudent  admin skapar ett elevkonto: inloggningen och elevens tre
//                       dokument, allt eller inget (student-create-core.js)
// index.js re-exporterar dem. Rollen avgörs av teacher-role.js, som i reglerna.
// ============================================================================

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldPath, FieldValue } from "firebase-admin/firestore";
import { LoginError, updateStudentLogin as updateLogin } from "./login-core.js";
import { createStudent } from "./student-create-core.js";
import { callerRole } from "./teacher-role.js";

export const updateStudentLogin = onCall(
  { region: "europe-west1", maxInstances: 3, memory: "256MiB" },
  async (request) => {
    const caller = request.auth ? await callerRole(getFirestore(), request.auth) : null;
    if (!caller) {
      throw new HttpsError("permission-denied", "Bara lärare får ändra elevers inloggning.");
    }
    try {
      const res = await updateLogin(
        {
          auth: getAuth(),
          db: getFirestore(),
          FieldPath,
          serverTimestamp: () => FieldValue.serverTimestamp(),
        },
        request.data,
        caller
      );
      logger.info("updateStudentLogin", {
        teacher: request.auth.uid,
        role: caller.role,
        uid: res.uid,
        usernameChanged: res.usernameChanged,
        passwordChanged: res.passwordChanged,
      });
      return res;
    } catch (err) {
      if (err instanceof LoginError) throw new HttpsError(err.code, err.message);
      logger.error("updateStudentLogin oväntat fel", err);
      throw new HttpsError("internal", "Något gick fel på servern – inget ändrades.");
    }
  }
);

// Nytt elevkonto. Loggarna bär bara uid och felkod – aldrig request.data eller
// felets text, som kan citera indata.
export const adminCreateStudent = onCall(
  { region: "europe-west1", maxInstances: 3, memory: "256MiB" },
  async (request) => {
    if (!request.auth?.uid) throw new HttpsError("unauthenticated", "Logga in först.");
    if ((await callerRole(getFirestore(), request.auth))?.role !== "admin") {
      throw new HttpsError("permission-denied", "Det här kan bara admin göra.");
    }
    try {
      const res = await createStudent(
        { auth: getAuth(), db: getFirestore(), serverTimestamp: () => FieldValue.serverTimestamp(), logg: logger.error },
        request.data
      );
      logger.info("adminCreateStudent", { admin: request.auth.uid, uid: res.uid });
      return res;
    } catch (err) {
      if (err instanceof LoginError) throw new HttpsError(err.code, err.message);
      logger.error("adminCreateStudent oväntat fel", { kod: err?.code || err?.name || "okänd" });
      throw new HttpsError("internal", "Något gick fel på servern – försök igen.");
    }
  }
);
