// ============================================================================
// Kontokravet i elevfunktionerna (functions/elev-konto.js) mot Firestore-EMULATORN.
// ----------------------------------------------------------------------------
// De riktiga funktionerna ur functions/index.js körs i testets egen process med
// .run({ auth, data }) – Functions-emulatorn startar en process per funktion, och
// här anropas ett femtiotal. Vägen klienten → httpsCallable prövas i varje
// funktions egen testfil.
//
// Sju konton mot varje funktion: utan elevdokument (men i klassens studentIds
// och med studentData), elev i klassen, elev i en annan klass, årskurslärare med
// och utan klassen, admin och utloggad.
//   * elevfunktionerna: bara elever kommer förbi kravet
//   * matchfunktionerna: bara den som gått med
//   * msAvsluta och kgAvsluta: resultatet lämnas till deltagare och lärare med klassen
//
// Körs via:  npm run test:functions
// ============================================================================

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test, before, after } from "node:test";
import admin from "firebase-admin";
import { kravElev } from "../functions/elev-konto.js";

// Eget projekt: filen delar emulator med de andra functions-testerna.
const PROJECT_ID = process.env.GCLOUD_PROJECT = "pluggportalen-elev-konto-test";
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT_ID, databaseURL: `http://127.0.0.1:9000?ns=${PROJECT_ID}` });
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";
process.env.FIREBASE_DATABASE_EMULATOR_HOST ||= "127.0.0.1:9000";
const funktioner = await import("../functions/index.js");

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "ek-admin");
const adb = admin.firestore(adminApp);

const KLASS = "ek-4a";
const LARARE = { "ek-ak4": { role: "arskurs", classIds: [KLASS] }, "ek-ak5": { role: "arskurs", classIds: ["ek-5a"] }, "ek-admin": { role: "admin" } };
const INTE_KLART = "Kontot är inte klart. Säg till din lärare.";

/** Anropa som `uid` (null = utloggad) → { data } eller { kod, text }. */
function som(uid, namn, data = {}) {
  const roll = LARARE[uid]?.role;
  const token = roll === "admin" ? { teacher: true, admin: true } : roll ? { teacher: true, role: "arskurs" } : {};
  return funktioner[namn].run({ data, auth: uid ? { uid, token } : undefined }).then(
    (svar) => ({ data: svar }),
    (e) => ({ kod: e.code, text: e.message })
  );
}

before(async () => {
  for (const uid of ["ek-utan", "ek-elev", "ek-kompis", "ek-annan"]) {
    await adb.doc(`studentData/${uid}`).set({ coins: 500 });
    if (uid !== "ek-utan") await adb.doc(`students/${uid}`).set({ namn: uid, username: uid, classIds: [uid === "ek-annan" ? "ek-5a" : KLASS] });
  }
  for (const [uid, konto] of Object.entries(LARARE)) {
    await adb.doc(`teacherAccounts/${uid}`).set({ active: true, ...konto });
  }
  const enabledModules = ["hitta-ratt", "schack", "matchdagen", "brakresan"];
  await adb.doc(`classes/${KLASS}`).set({ name: "4A", studentIds: ["ek-elev", "ek-kompis", "ek-utan"], enabledModules });
  await adb.doc("classes/ek-5a").set({ name: "5A", studentIds: ["ek-annan"], enabledModules });
});

after(async () => {
  // functions/ har sin egen firebase-admin; dess app håller annars processen vid liv.
  const { getApps, deleteApp } = createRequire(new URL("../functions/index.js", import.meta.url))("firebase-admin/app");
  await Promise.all([adminApp.delete(), ...getApps().map((a) => deleteApp(a))]);
});

const ELEVFUNKTIONER = {
  hittaRattSubmit: {}, butikKop: { itemId: "finns-inte" },
  ...Object.fromEntries(["StartRound", "Answer", "Rework", "FinishRound", "AbortRound", "AckDragon", "RenameDragon", "Hunt"].map((n) => [`brakresa${n}`, {}])),
  ...Object.fromEntries(["Vanta", "SlutaVanta", "GaMed", "Utmana", "Svara", "Drag", "GeUpp", "Remi", "KravaVinst", "DatorVinst", "LektionMynt", "PusselMynt"]
    .map((n) => [`schack${n}`, { classId: KLASS }])),
  ...Object.fromEntries(["Utmana", "Svara", "Fraga", "Svar", "Tick", "GeUpp"].map((n) => [`md${n}`, { classId: KLASS }])),
};

test("elevfunktionerna: konto utan elevdokument, lärare och utloggad nekas; elever kommer förbi kravet", async () => {
  const namn = Object.keys(ELEVFUNKTIONER);
  assert.equal(namn.length, 28);
  for (const uid of ["ek-utan", ...Object.keys(LARARE), null, "ek-elev", "ek-annan"]) {
    for (const n of namn) {
      const r = await som(uid, n, ELEVFUNKTIONER[n]);
      const vad = `${n} som ${uid || "utloggad"}: ${JSON.stringify(r)}`;
      if (uid === null) assert.equal(r.kod, "unauthenticated", vad);
      else if (uid === "ek-utan") assert.deepEqual([r.kod, r.text], ["permission-denied", INTE_KLART], vad);
      else if (uid in LARARE) assert.ok(r.kod === "permission-denied" && /elever|Lärar/.test(r.text), vad);
      else assert.ok(r.text !== INTE_KLART && r.kod !== "unauthenticated" && r.kod !== "internal", vad);
    }
  }
});

test("mdVanskap: samma krav på varje åtgärd, även varm", async () => {
  for (const op of ["utmana", "svara", "fraga", "svar", "tick", "geUpp", "varm"]) {
    assert.equal((await som("ek-utan", "mdVanskap", { op, classId: KLASS })).text, INTE_KLART, op);
  }
  assert.equal((await som("ek-admin", "mdVanskap", { op: "varm" })).kod, "permission-denied");
  assert.deepEqual((await som("ek-elev", "mdVanskap", { op: "varm" })).data, { varm: true });
});

test("schack: en elev i en annan klass kommer inte in i klassens lobby", async () => {
  assert.equal((await som("ek-annan", "schackVanta", { classId: KLASS })).kod, "permission-denied");
  assert.equal((await som("ek-elev", "schackVanta", { classId: KLASS })).kod, undefined);
});

// --- Matcherna ---------------------------------------------------------------------

const RESULTAT = { rader: [{ namn: "ek-elev", poang: 7 }] };
async function saMatch(sid, format, over = {}) {
  const start = admin.firestore.Timestamp.fromMillis(Date.now() - 60_000);
  await adb.doc(`liveSessions/${sid}`).set({
    format, status: "live", participatingClassIds: [KLASS], teacherId: "ek-admin", gameMode: "multiplication_0_10",
    startedAt: start, durationSeconds: 600, ...over,
  });
  await adb.doc(`liveSessions/${sid}/players/ek-elev`).set({ uid: "ek-elev", name: "ek-elev", classId: KLASS });
}

// Väljer bland det eleven själv har öppnat: den som inte är med har inget att välja.
const INGET_VAL = ["guldrushChooseVictim", "datakuppChooseTarget", "datakuppGuessCode"];

test("matchfunktionerna: konto utan elevdokument och elever som inte gått med nekas", async () => {
  await saMatch("ek-gr", "guldrush");
  await saMatch("ek-dk", "datakuppen");
  await saMatch("ek-ms", "meteorstorm");
  await saMatch("ek-kg", "kurragomma");
  const FN = {
    "ek-gr": ["guldrushAnswer", "guldrushOpenChest", "guldrushChooseVictim"],
    "ek-dk": ["datakuppAnswer", "datakuppOpenFile", "datakuppChooseTarget", "datakuppGuessCode", "datakuppPickCode"],
    "ek-ms": ["msAgera", "msRatta", "msLage", "msAvsluta"],
    "ek-kg": ["kgStarta", "kgAnslut", "kgLas", "kgSvara", "kgLeta", "kgTick", "kgAvsluta", "kgLarareVissla"],
  };
  const data = (sid) => ({
    sid, sessionId: sid, attemptId: "ekforsok01", q: { a: 2, b: 3, op: "mul" }, a: 2, b: 3, answer: 6, seq: 0, nr: 1,
    qid: "2x3", index: 0, victimUid: "ek-elev", targetUid: "ek-elev", uid: "ek-elev", x: 1, z: 1, code: "123456", fel: [],
  });
  for (const [sid, namn] of Object.entries(FN)) {
    for (const n of namn) {
      for (const uid of ["ek-utan", "ek-kompis", "ek-annan"]) {
        const r = await som(uid, n, data(sid));
        // Hela formen är rätt, så svaret kommer från behörigheten (eller från att eleven inget har att välja).
        assert.equal(r.kod, INGET_VAL.includes(n) ? "failed-precondition" : "permission-denied", `${n} som ${uid}: ${JSON.stringify(r)}`);
      }
    }
  }
});

test("msAvsluta och kgAvsluta: ett färdigt resultat lämnas till deltagare och lärare med klassen", async () => {
  for (const [sid, format, fn] of [["ek-ms2", "meteorstorm", "msAvsluta"], ["ek-kg2", "kurragomma", "kgAvsluta"]]) {
    await saMatch(sid, format, { status: "finished", result: RESULTAT });
    for (const uid of ["ek-elev", "ek-ak4", "ek-admin"]) {
      const r = await som(uid, fn, { sid });
      assert.deepEqual([r.data?.result, r.data?.redan], [RESULTAT, true], `${fn} som ${uid}: ${JSON.stringify(r)}`);
    }
    for (const uid of ["ek-utan", "ek-kompis", "ek-annan", "ek-ak5"]) {
      const r = await som(uid, fn, { sid });
      assert.deepEqual([r.kod, r.data], ["permission-denied", undefined], `${fn} som ${uid}`);
    }
    assert.equal((await som(null, fn, { sid })).kod, "unauthenticated");
  }
});

test("kravElev: en läsning, elevens dokument tillbaka", async () => {
  class Fel extends Error { constructor(code, m) { super(m); this.code = code; } }
  assert.equal((await kravElev(adb, { uid: "ek-elev", token: {} }, Fel)).username, "ek-elev");
  await assert.rejects(kravElev(adb, undefined, Fel), (e) => e instanceof Fel && e.code === "unauthenticated");
  await assert.rejects(kravElev(null, { uid: "x", token: { teacher: true } }, Fel, { larare: "Nej." }), (e) => e.message === "Nej.");
});
