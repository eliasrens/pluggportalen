// ============================================================================
// Lärarsidans elevkonton: KLIENTENS riktiga kod (src/data.js upsertStudent och
// deleteStudent, src/teacher-class-accounts.js) mot Auth- + Firestore-
// EMULATORERNA och reglerna. adminCreateStudent körs med sin riktiga kärna
// (test/helpers/fb-emu/functions.js).
//
// Körs via:  npm run test:import
// ============================================================================

import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import admin from "firebase-admin";
import { installeraFirebaseEmulator } from "./helpers/firebase-emulator-loader.js";
import { installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, "kör mot emulatorn");

const adminApp = admin.initializeApp({ projectId: "pluggportalen-so-2026" }, "elevkonto-klient");
const aAuth = admin.auth(adminApp);
const aDb = admin.firestore(adminApp);

installeraFirebaseEmulator();
const data = await import("../src/data.js");
const klientAuth = await import("../src/auth.js");
installeraWebbStubbe(); // efter SDK:t (som annars läser window-stubben), före lärarsidans modul
const { createAccountsFromEntries } = await import("../src/teacher-class-accounts.js");

const PW = "Hemlis900";
const elev = (username, namn = "Elev") => ({ namn, username, password: PW, avatarId: "fox" });
const finns = async (vag) => (await aDb.doc(vag).get()).exists;
const elevDok = async (username) => (await aDb.collection("students").where("username", "==", username).get()).docs;

before(async () => {
  const u = await aAuth.createUser({ email: "larare1010@larare.pluggportalen.local", password: "larare123" });
  await aAuth.setCustomUserClaims(u.uid, { teacher: true, admin: true });
  const r = await klientAuth.signInTeacher("larare1010", "larare123");
  assert.equal(r.ok, true, r.error);
});

after(async () => {
  await klientAuth.signOutCurrent();
  await adminApp.delete().catch(() => {});
});

test("ny elev: läraren är kvar inloggad och eleven kan logga in", async () => {
  const id = await data.upsertStudent(null, elev("klient901", "Klient"));
  assert.equal(klientAuth.isAdmin(), true, "lärarens session är orörd");
  for (const c of ["students", "studentData", "studentCredentials"]) assert.ok(await finns(`${c}/${id}`), c);

  const r = await data.login("klient901", PW);
  assert.equal(r.ok, true, r.error);
  assert.deepEqual([r.student.id, r.student.namn], [id, "Klient"]);
  await data.logout();
  assert.equal((await klientAuth.signInTeacher("larare1010", "larare123")).ok, true);
});

test("upptaget användarnamn ger samma svenska fel som förut", async () => {
  await assert.rejects(
    data.upsertStudent(null, elev("KLIENT901")),
    (e) => e.message === 'Användarnamnet "klient901" är redan taget.'
  );
  assert.equal((await elevDok("klient901")).length, 1);
});

test("flera konton i rad: ett fel mitt i behåller de som hann skapas", async () => {
  const steg = [];
  const rader = [elev("mass901"), elev("mass902"), elev("klient901"), elev("mass904")];
  const err = await createAccountsFromEntries(rader, (i, n) => steg.push(`${i}/${n}`)).then(() => null, (e) => e);
  assert.match(err.message, /"klient901" är redan taget/);
  assert.deepEqual(err.created.map((c) => [c.username, c.password]), [["mass901", PW], ["mass902", PW]]);
  assert.deepEqual(steg, ["1/4", "2/4"]);
  assert.equal((await elevDok("mass902"))[0].id, err.created[1].id);
  assert.equal((await elevDok("mass904")).length, 0);
});

test("deleteStudent: eleven tas ur alla klasser där uid:t står", async () => {
  const id = await data.upsertStudent(null, elev("tillf905"));
  await aDb.doc("classes/t1").set({ name: "T1", studentIds: [id, "annan"] });
  await aDb.doc("classes/t2").set({ name: "T2", studentIds: ["annan", id] });
  assert.equal((await data.getClasses()).filter((c) => c.studentIds.includes(id)).length, 2);
  await data.deleteStudent(id);
  assert.deepEqual((await data.getClasses()).map((c) => c.studentIds), [["annan"], ["annan"]], "även i klasslistans cache");
  for (const c of ["students", "studentData", "studentCredentials"]) assert.equal(await finns(`${c}/${id}`), false, c);
});

// classes.studentIds och students.classIds ska alltid säga samma sak: reglerna
// läser elevens klasser ur students.classIds, klasslistan ur classes.studentIds.
const sammaKlasser = async (id, vantat) => {
  const dok = (await aDb.doc(`students/${id}`).get()).data();
  const listor = await aDb.collection("classes").where("studentIds", "array-contains", id).get();
  assert.deepEqual([...(dok.classIds || [])].sort(), vantat, "students.classIds");
  assert.deepEqual(listor.docs.map((d) => d.id).sort(), vantat, "classes.studentIds");
};

test("elevens klasser: båda fälten följs åt när en elev läggs till, byter klass, tas ur och när klassen raderas", async () => {
  await data.upsertClass("k1", { name: "K1" });
  await data.upsertClass("k2", { name: "K2" });
  const kompis = await data.upsertStudent(null, elev("klass907"));
  await data.setClassStudents("k1", [kompis]);
  const id = await data.upsertStudent(null, elev("klass908"));
  await sammaKlasser(id, []); // kontot finns, ingen klass än

  await data.setClassStudents("k1", [kompis, id]);
  await sammaKlasser(id, ["k1"]);
  await data.setClassStudents("k2", [id]);
  await sammaKlasser(id, ["k1", "k2"]);
  await data.setClassStudents("k1", [kompis]); // ur den gamla klassen = bytet klart
  await sammaKlasser(id, ["k2"]);
  await data.upsertStudent(id, { namn: "Nytt namn", avatarId: "owl" });
  await sammaKlasser(id, ["k2"]);

  await data.setClassStudents("k1", [kompis, id]);
  await data.deleteClass("k2");
  await sammaKlasser(id, ["k1"]);
  await data.setClassStudents("k1", [kompis]);
  await sammaKlasser(id, []);
  await sammaKlasser(kompis, ["k1"]);
});

test("elevens klasser: nekas klassdokumentet skrivs inte elevdokumentet heller", async () => {
  const a = await data.upsertStudent(null, elev("klass909"));
  // Ett ogiltigt fält i klassdokumentet: reglerna nekar hela batchen.
  await aDb.doc("classes/k3").set({ name: "K3", studentIds: [], hiddenModules: 3 });
  await assert.rejects(data.setClassStudents("k3", [a]));
  await sammaKlasser(a, []);
});

test("inloggning utan elevdokument: utloggad igen med ett tydligt besked", async () => {
  const { uid } = await aAuth.createUser({ email: "utandok906@elev.pluggportalen.local", password: PW });
  const r = await data.login("utandok906", PW);
  assert.deepEqual(r, { ok: false, error: "Kontot är inte klart. Säg till din lärare." });
  assert.equal(data.isLoggedIn(), false);
  assert.equal(await finns(`studentData/${uid}`), false, "inget dokument skapas");
});

test("en kvarvarande session utan elevdokument: elevdata skapas inte, samma besked", async () => {
  const inloggad = await klientAuth.signInStudent("utandok906", PW);
  assert.equal(inloggad.ok, true, inloggad.error);
  for (let i = 0; i < 100 && !data.isLoggedIn(); i++) await new Promise((r) => setTimeout(r, 20)); // sessionen sätts i Auth-lyssnaren
  await assert.rejects(data.getStudentData(), (e) => e.message === "Kontot är inte klart. Säg till din lärare.");
  assert.equal(await finns(`studentData/${inloggad.uid}`), false);
});
