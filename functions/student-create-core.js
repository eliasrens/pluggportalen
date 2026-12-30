// ============================================================================
// Pluggporten – kärnan i adminCreateStudent (functions/student-create-core.js)
// ----------------------------------------------------------------------------
// Admin skapar ett elevkonto: inloggningen (Auth) och elevens tre dokument
// (students, studentData, studentCredentials). Dokumentens form är densamma som
// importens (butik/klass-membership.js, kopia av src/klass-membership.js).
// Admin SDK:t injiceras, samma mönster som login-core.js.
//
// Ordning: Auth-kontot först (uid:t blir dokumentens id), sedan alla dokument i
// EN batch. Misslyckas batchen tas Auth-kontot bort igen, så att samma
// användarnamn går att använda vid nästa försök. Klasskopplingen görs av
// klienten efteråt (data-classes.setClassStudents), som förut.
//
// Lösenordet loggas aldrig: `logg` får bara uid och felkod.
// ============================================================================

import { LoginError, checkPassword, checkUsername, usernameToEmail } from "./login-core.js";
import { defaultStudentData, newStudentDoc, studentCredentialsDoc } from "./butik/klass-membership.js";

export const MAX_NAME_LEN = 100;
const AVATAR_RE = /^[A-Za-z0-9_-]{1,60}$/;

const felkod = (err) => String(err?.code || err?.errorInfo?.code || err?.name || "okänd");
const upptaget = (username) => new LoginError("already-exists", `Användarnamnet "${username}" är redan taget.`);

/** Validera och normalisera anropet. Kastar LoginError("invalid-argument"). */
export function validateNewStudent(raw) {
  const d = raw && typeof raw === "object" ? raw : {};
  const namn = typeof d.namn === "string" ? d.namn.trim() : "";
  if (!namn || namn.length > MAX_NAME_LEN) {
    throw new LoginError("invalid-argument", `Elevens namn ska vara 1–${MAX_NAME_LEN} tecken.`);
  }
  const avatarId = d.avatarId == null || d.avatarId === "" ? "fox" : d.avatarId;
  if (typeof avatarId !== "string" || !AVATAR_RE.test(avatarId)) {
    throw new LoginError("invalid-argument", "Ogiltig avatar.");
  }
  return { namn, username: checkUsername(d.username), password: checkPassword(d.password), avatarId };
}

/**
 * Skapa eleven. `deps` = { auth, db, serverTimestamp, logg?(text, info) }.
 * @returns {Promise<{uid:string}>}
 */
export async function createStudent({ auth, db, serverTimestamp, logg = () => {} }, raw) {
  const { namn, username, password, avatarId } = validateNewStudent(raw);
  const dubblett = await db.collection("students").where("username", "==", username).limit(1).get();
  if (!dubblett.empty) throw upptaget(username);

  let uid;
  try {
    ({ uid } = await auth.createUser({ email: usernameToEmail(username), password }));
  } catch (err) {
    const kod = felkod(err);
    if (kod === "auth/email-already-exists") throw upptaget(username);
    if (kod === "auth/invalid-password") {
      throw new LoginError("invalid-argument", "Lösenordet godtogs inte (minst 6 tecken).");
    }
    logg("adminCreateStudent: kontot skapades inte", { kod });
    throw new LoginError("internal", "Kunde inte skapa elevkontot. Försök igen.");
  }

  const studentRef = db.collection("students").doc(uid);
  try {
    const batch = db.batch();
    batch.create(studentRef, newStudentDoc({ namn, username, avatarId }));
    batch.create(db.collection("studentData").doc(uid), defaultStudentData(avatarId));
    batch.create(
      db.collection("studentCredentials").doc(uid),
      studentCredentialsDoc({ username, password }, serverTimestamp())
    );
    await batch.commit();
  } catch (err) {
    logg("adminCreateStudent: dokumenten skrevs inte", { uid, kod: felkod(err) });
    // Ett commit-fel kan komma EFTER att batchen landat (tidsgräns, nätavbrott):
    // finns elevdokumentet är kontot helt och ska behållas.
    const landade = await studentRef.get().then((s) => s.exists, () => null);
    if (landade === true) return { uid };
    if (landade === null) {
      throw new LoginError("internal", "Det är oklart om elevkontot skapades. Ladda om sidan och kontrollera elevlistan.");
    }
    try {
      await auth.deleteUser(uid);
    } catch (e) {
      logg("adminCreateStudent: inloggningen kunde inte tas bort igen", { uid, kod: felkod(e) });
      throw new LoginError("internal", `Kunde inte skapa elevkontot, och användarnamnet "${username}" är nu upptaget. Välj ett annat användarnamn.`);
    }
    throw new LoginError("internal", "Kunde inte skapa elevkontot. Försök igen.");
  }
  return { uid };
}
