// Webb-SDK:ts firebase-functions.js (CDN) för test/helpers/firebase-emulator-loader.js.
// Testerna som kör klientkoden startar bara auth + firestore. adminCreateStudent
// körs därför här, med funktionens riktiga kärna mot samma emulatorer. Behörigheten
// och hela anropet testas i test/functions-student-create.test.mjs.
import admin from "firebase-admin";
import { createStudent } from "../../../functions/student-create-core.js";

let app;
const deps = () => {
  app ||= admin.initializeApp({ projectId: "pluggportalen-so-2026" }, "fb-emu-functions");
  return {
    auth: admin.auth(app),
    db: admin.firestore(app),
    serverTimestamp: () => admin.firestore.FieldValue.serverTimestamp(),
  };
};

export const getFunctions = () => ({});
export const httpsCallable = (_fns, namn) => async (data) => {
  if (namn !== "adminCreateStudent") throw Object.assign(new Error("unavailable"), { code: "functions/unavailable" });
  try {
    return { data: await createStudent(deps(), data) };
  } catch (err) {
    throw Object.assign(new Error(err.message), { code: `functions/${err.code}` });
  }
};
