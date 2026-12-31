// ============================================================================
// Rolltabellen för funktionerna: lärarnas och matchernas callables per konto.
// ----------------------------------------------------------------------------
// Kompletterar functions-elev-konto.test.mjs, som prövar elevfunktionerna med
// alla konton och matchfunktionerna med elever. Här prövas
//   * lärarnas funktioner med alla sju konton
//   * matchfunktionerna med årskurslärare med och utan klassen, och admin
//   * klassens spel (schack, vänskapsmatcher) med en elev i en annan klass och en
//     klasskamrat som inte är med
// Samma sätt att anropa: de riktiga funktionerna ur functions/index.js körs i
// testets egen process med .run({ auth, data }).
//
// Körs via:  npm run test:functions
// ============================================================================

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test, before, after } from "node:test";
import admin from "firebase-admin";

// Eget projekt: filen delar emulator med de andra functions-testerna.
const PROJECT_ID = process.env.GCLOUD_PROJECT = "pluggportalen-rolltabell-test";
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT_ID, databaseURL: `http://127.0.0.1:9000?ns=${PROJECT_ID}` });
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";
process.env.FIREBASE_DATABASE_EMULATOR_HOST ||= "127.0.0.1:9000";
const funktioner = await import("../functions/index.js");

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "rt-admin-app");
const adb = admin.firestore(adminApp);
const aauth = admin.auth(adminApp);

const KLASS = "rt-4a";
const LARARE = {
  "rt-ak4": { role: "arskurs", classIds: [KLASS] },
  "rt-ak5": { role: "arskurs", classIds: ["rt-5a"] },
  "rt-admin": { role: "admin" },
};
const token = (uid) => ({ arskurs: { teacher: true, role: "arskurs" }, admin: { teacher: true, admin: true } })[LARARE[uid]?.role] || {};
// Utloggad, utan elevdokument (men i klassens studentIds), i klassen, i en annan klass, och lärarna.
const KONTON = [null, "rt-utan", "rt-elev", "rt-annan", ...Object.keys(LARARE)];

/** Anropa som `uid` (null = utloggad) → { data } eller { kod, text }. */
function som(uid, namn, data = {}) {
  return funktioner[namn].run({ data, auth: uid ? { uid, token: token(uid) } : undefined }).then(
    (svar) => ({ data: svar }),
    (e) => ({ kod: e.code, text: e.message })
  );
}
const nekad = (r) => ["permission-denied", "unauthenticated"].includes(r.kod);

before(async () => {
  for (const [uid, classId] of [["rt-elev", KLASS], ["rt-kompis", KLASS], ["rt-tredje", KLASS], ["rt-annan", "rt-5a"]]) {
    await adb.doc(`students/${uid}`).set({ namn: uid, username: uid, classIds: [classId] });
  }
  const enabledModules = ["schack", "matchdagen"];
  await adb.doc(`classes/${KLASS}`).set({ name: "4A", studentIds: ["rt-utan", "rt-elev", "rt-kompis", "rt-tredje"], enabledModules });
  await adb.doc("classes/rt-5a").set({ name: "5A", studentIds: ["rt-annan"], enabledModules });
  for (const [uid, konto] of Object.entries(LARARE)) {
    await adb.doc(`teacherAccounts/${uid}`).set({ active: true, ...konto });
    await aauth.createUser({ uid, email: `${uid}@larare.test` });
    await aauth.setCustomUserClaims(uid, token(uid));
  }
  await aauth.createUser({ uid: "rt-kompis", email: "rt-kompis@elev.test" });
  await adb.doc("schackPartier/rt-parti").set({ classId: KLASS, vit: "rt-elev", svart: "rt-kompis", status: "slut" });
  await adb.doc("schackPartier/rt-pagar").set({ classId: KLASS, vit: "rt-elev", svart: "rt-kompis", status: "pagar" });
  await adb.doc("mdVanskap/rt-match").set({ classId: KLASS, spelare: ["rt-elev", "rt-kompis"], status: "pagar" });
});

after(async () => {
  // functions/ har sin egen firebase-admin; dess app håller annars processen vid liv.
  const { getApps, deleteApp } = createRequire(new URL("../functions/index.js", import.meta.url))("firebase-admin/app");
  await Promise.all([adminApp.delete(), ...getApps().map((a) => deleteApp(a))]);
});

/** Bara `far` kommer förbi behörigheten; ingen annan får ett svar. */
async function prova(namn, data, far) {
  for (const uid of KONTON) {
    const r = await som(uid, namn, data);
    const vad = `${namn} som ${uid || "utloggad"}: ${JSON.stringify(r)}`;
    if (far.includes(uid)) assert.ok(!nekad(r) && r.kod !== "internal", vad);
    else assert.ok(nekad(r), vad);
  }
}

test("lärarkonton, nya elevkonton och egna kartor: bara admin", async () => {
  const saknas = { uid: "finns-inte" };
  for (const [namn, data] of Object.entries({
    adminCreateStudent: {}, adminCreateTeacher: {},
    adminUpdateTeacher: { ...saknas, displayName: "Namn" }, adminSetTeacherPassword: { ...saknas, password: "hemligt12" },
    adminSetTeacherActive: { ...saknas, active: false }, adminDeleteTeacher: saknas,
    hittaRattSparaPack: {}, hittaRattRaderaPack: {}, hittaRattSattTopplista: {},
  })) await prova(namn, data, ["rt-admin"]);
});

test("en elevs lösenord och klassens schack: läraren med klassen och admin", async () => {
  const far = ["rt-ak4", "rt-admin"];
  await prova("updateStudentLogin", { uid: "rt-kompis", password: "nytt-losen-1" }, far);
  await prova("schackLarareAvsluta", { partiId: "rt-parti" }, far);
  await prova("schackLarareTopplista", { classId: KLASS, dold: false }, far);
});

const start = () => admin.firestore.Timestamp.fromMillis(Date.now() - 60_000);
const saMatch = (sid, format) => adb.doc(`liveSessions/${sid}`).set({
  format, status: "live", participatingClassIds: [KLASS], teacherId: "rt-admin", gameMode: "multiplication_0_10",
  startedAt: start(), durationSeconds: 600,
});

// Väljer bland det eleven själv har öppnat: den som inte är med har inget att välja.
const INGET_VAL = ["guldrushChooseVictim", "datakuppChooseTarget", "datakuppGuessCode"];

test("matchens elevfunktioner: ingen lärare får ett svar", async () => {
  const FN = {
    guldrush: ["guldrushAnswer", "guldrushOpenChest", "guldrushChooseVictim"],
    datakuppen: ["datakuppAnswer", "datakuppOpenFile", "datakuppChooseTarget", "datakuppGuessCode", "datakuppPickCode"],
    meteorstorm: ["msAgera", "msRatta", "msLage"],
    kurragomma: ["kgAnslut", "kgLas", "kgSvara", "kgLeta"],
  };
  for (const [format, namn] of Object.entries(FN)) {
    const sid = `rt-${format}`;
    await saMatch(sid, format);
    const data = {
      sid, sessionId: sid, attemptId: "rtforsok01", q: { a: 2, b: 3, op: "mul" }, a: 2, b: 3, answer: 6, seq: 0, nr: 1,
      qid: "2x3", index: 0, victimUid: "rt-elev", targetUid: "rt-elev", x: 1, z: 1, code: "123456", fel: [],
    };
    for (const n of namn) {
      for (const uid of Object.keys(LARARE)) {
        const r = await som(uid, n, data);
        // Hela formen är rätt, så svaret kommer från behörigheten (eller från att kontot inget har att välja).
        assert.equal(r.kod, INGET_VAL.includes(n) ? "failed-precondition" : "permission-denied", `${n} som ${uid}: ${JSON.stringify(r)}`);
      }
    }
  }
});

test("Kurragömma: läraren med klassen och admin styr matchen", async () => {
  for (const [i, uid] of ["rt-ak4", "rt-admin"].entries()) {
    const sid = `rt-styr-${i}`;
    await saMatch(sid, "kurragomma");
    for (const n of ["kgStarta", "kgTick", "kgLarareVissla", "kgAvsluta"]) {
      const data = { sid, uid: "rt-elev" };
      assert.equal((await som("rt-ak5", n, data)).kod, "permission-denied", `${n} utan klassen`);
      const r = await som(uid, n, data);
      assert.ok(!nekad(r) && r.kod !== "internal", `${n} som ${uid}: ${JSON.stringify(r)}`);
    }
  }
});

test("klassens schack och vänskapsmatcher: en elev i en annan klass, och en klasskamrat som inte spelar, får inget svar", async () => {
  const lobby = { classId: KLASS, motstandare: "rt-elev", till: "rt-elev", utmaningId: "utmaning1", ja: true };
  const parti = { partiId: "rt-pagar", fran: "e2", till: "e4", handling: "erbjud" };
  const match = { matchId: "rt-match", val: "passa", svar: "1" };
  const nekas = async (uid, namn, data) => {
    const r = await som(uid, namn, data);
    assert.equal(r.kod, "permission-denied", `${namn} som ${uid}: ${JSON.stringify(r)}`);
  };
  for (const n of ["schackVanta", "schackSlutaVanta", "schackGaMed", "schackUtmana", "schackSvara", "mdUtmana", "mdSvara"]) await nekas("rt-annan", n, lobby);
  for (const uid of ["rt-annan", "rt-tredje"]) {
    for (const n of ["schackDrag", "schackGeUpp", "schackRemi", "schackKravaVinst"]) await nekas(uid, n, parti);
    for (const n of ["mdFraga", "mdSvar", "mdTick", "mdGeUpp"]) await nekas(uid, n, match);
    for (const op of ["fraga", "svar", "tick", "geUpp"]) await nekas(uid, "mdVanskap", { op, ...match });
  }
  for (const op of ["utmana", "svara"]) await nekas("rt-annan", "mdVanskap", { op, ...lobby });
});
