// ============================================================================
// Lärarsidans sex flöden mot Functions-, Auth- och Firestore-EMULATORERNA (#999).
// ----------------------------------------------------------------------------
// Appens egen datakod (src/data.js, data-teacher-accounts.js, season.js) kör mot
// de riktiga reglerna och de riktiga funktionerna, med samma anrop som sidorna gör:
//   admin     1 klass med elevkonto   2 lärarkonto   3 område   4 säsong och ämne
//   årskurs   5 egna och andras områden              6 allt som servern ska neka
//
// Körs i en emulatorkopia, se docs/LARARSIDAN_EMULATORPROV.md. Utan emulator hoppas
// flödena över. Med emulator men utan demo-projekt stannar filen direkt.
// Alla namn börjar på t999- och städas bort efteråt, även adminkontot: annars är
// "det sista adminkontot" i functions-teacher-accounts inte det sista.
// ============================================================================

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { test, before, after } from "node:test";

const env = process.env;
const emulator = env.FIRESTORE_EMULATOR_HOST && env.FIREBASE_AUTH_EMULATOR_HOST && env.FUNCTIONS_EMULATOR_HOST;
const PROJEKT = /projectId: "([^"]+)"/.exec(readFileSync(new URL("../src/firebase-config.js", import.meta.url), "utf8"))[1];
if (emulator) {
  assert.match(PROJEKT, /^demo-/, "src/firebase-config.js har inte ett demo-projekt: kör i en emulatorkopia");
  assert.equal(env.GCLOUD_PROJECT, PROJEKT, "emulatorn och appen ska ha samma demo-projekt");
}
const prov = (namn, fn) => test(namn, { skip: emulator ? false : "kräver Functions-, Auth- och Firestore-emulatorn", timeout: 60_000 }, fn);

const PW = "Hemlis999";
const EPOST = "@larare.pluggportalen.local";
let admin, adminApp, aAuth, aDb, data, konto, api, saesong, firebase;
let adminUid, sasongFore;

const dok = async (vag) => {
  const s = await aDb.doc(vag).get();
  return s.exists ? s.data() : null;
};
const inlogg = (uid) => aAuth.getUser(uid).then((u) => u, () => null);
const loggaIn = async (namn, losen = PW) => {
  await data.logout();
  return konto.signInTeacher(namn, losen);
};
const somLarare = async (namn, losen) => {
  const r = await loggaIn(namn, losen);
  assert.equal(r.ok, true, r.error);
};
/** Servern nekar: reglerna ger permission-denied, funktionerna samma kod och ett svenskt besked. */
const nekas = (lofte, vad) => assert.rejects(lofte, (e) => {
  assert.equal(String(e.code).replace(/^functions\//, ""), "permission-denied", `${vad}: ${e.code} ${e.message}`);
  return true;
}, vad);
const omrade = (id, name, order) => ({
  id, name, order, coverEmoji: "🗺️", description: "Prov",
  texts: [{ title: "Text", body: "Hej" }], quiz: [], pairs: [],
});

before(async () => {
  if (!emulator) return;
  admin = (await import("firebase-admin")).default;
  adminApp = admin.initializeApp({ projectId: PROJEKT }, "larare-emulator-999");
  aAuth = admin.auth(adminApp);
  aDb = admin.firestore(adminApp);

  const { installeraFirebaseEmulator } = await import("./helpers/firebase-emulator-loader.js");
  installeraFirebaseEmulator();
  // Sist registrerad krok frågas först, så den här vinner över fb-emu/functions.js.
  const functions = new URL("./helpers/riktiga-functions-999.mjs", import.meta.url).href;
  register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (/^https:\\/\\/www\\.gstatic\\.com\\/firebasejs\\/[^/]+\\/firebase-functions\\.js$/.test(spec)) return { shortCircuit: true, url: ${JSON.stringify(functions)} };
  return next(spec, ctx);
}`)}`);
  data = await import("../src/data.js");
  konto = await import("../src/auth.js");
  api = await import("../src/data-teacher-accounts.js");
  saesong = await import("../src/season.js");
  firebase = { ...(await import("../src/firebase-config.js")), ...(await import("firebase/firestore")) };

  sasongFore = await dok("config/season");
  const u = await aAuth.createUser({ email: `t999-admin${EPOST}`, password: PW, displayName: "Admin 999" });
  adminUid = u.uid;
  await aAuth.setCustomUserClaims(adminUid, { teacher: true, admin: true });
  await aDb.doc(`teacherAccounts/${adminUid}`).set({ username: "t999-admin", displayName: "Admin 999", role: "admin", classIds: [], active: true });
});

after(async () => {
  if (!emulator || !aDb) return;
  await data?.logout();
  if (firebase) await firebase.terminate(firebase.db).catch(() => {});
  const { users } = await aAuth.listUsers(1000);
  for (const u of users.filter((x) => /^t999-/.test(x.email || ""))) {
    await aAuth.deleteUser(u.uid);
    for (const c of ["teacherAccounts", "students", "studentData", "studentCredentials"]) await aDb.doc(`${c}/${u.uid}`).delete();
  }
  for (const k of (await aDb.collection("classes").listDocuments()).filter((d) => d.id.startsWith("t999-"))) await aDb.recursiveDelete(k);
  for (const s of (await aDb.collection("subjects").listDocuments()).filter((d) => d.id.startsWith("t999-"))) await aDb.recursiveDelete(s);
  if (sasongFore) await aDb.doc("config/season").set(sasongFore);
  else await aDb.doc("config/season").delete();
  await adminApp.delete();
});

prov("1 admin: klass med elevkonto, nytt namn och bort – elevkontot finns kvar och går att logga in på", async () => {
  await somLarare("t999-admin");
  await data.upsertClass("t999-klass", { name: "T999", order: 1 });
  const id = await data.upsertStudent(null, { namn: "Prov Elev", username: "t999-elev", password: PW, avatarId: "fox" });
  await data.setClassStudents("t999-klass", [id]);
  assert.deepEqual((await dok("classes/t999-klass")).studentIds, [id]);
  assert.deepEqual((await dok(`students/${id}`)).classIds, ["t999-klass"]);

  await data.upsertClass("t999-klass", { name: "T999 ny" });
  const klass = await dok("classes/t999-klass");
  assert.deepEqual([klass.name, klass.studentIds], ["T999 ny", [id]], "eleverna är kvar efter namnbytet");
  assert.equal((await data.getClasses()).find((c) => c.id === "t999-klass").name, "T999 ny", "listan visar det nya namnet");

  await data.deleteClass("t999-klass");
  assert.equal(await dok("classes/t999-klass"), null);
  assert.deepEqual((await dok(`students/${id}`)).classIds, []);
  await data.logout();
  const r = await data.login("t999-elev", PW);
  assert.equal(r.ok, true, r.error);
  assert.equal(r.student.id, id);
});

prov("2 admin: lärarkonto – skapa, ändra, stäng av, aktivera, nytt lösenord, ny roll, radera", async () => {
  await aDb.doc("classes/t999-4a").set({ name: "4A", studentIds: [] });
  await aDb.doc("classes/t999-4b").set({ name: "4B", studentIds: [] });
  await somLarare("t999-admin");
  await api.createTeacher({ displayName: "Lärare 999", username: "t999-larare", password: PW, role: "arskurs", classIds: ["t999-4a"] });
  const rad = async () => (await api.listTeacherAccounts()).find((k) => k.username === "t999-larare");
  const { uid } = await rad();

  await api.updateTeacher({ uid, displayName: "Lärare Ny", classIds: ["t999-4a", "t999-4b"] });
  const andrad = await rad();
  assert.deepEqual([andrad.displayName, andrad.classIds], ["Lärare Ny", ["t999-4a", "t999-4b"]]);

  await api.setTeacherActive(uid, false);
  assert.equal((await rad()).active, false);
  assert.deepEqual(await loggaIn("t999-larare"), { ok: false, error: "Kontot är avstängt. Kontakta admin." });
  await somLarare("t999-admin");
  await api.setTeacherActive(uid, true);
  await api.setTeacherPassword(uid, "Nyhemlis999");
  assert.equal((await loggaIn("t999-larare", PW)).ok, false, "det gamla lösenordet gäller inte");
  await somLarare("t999-larare", "Nyhemlis999");
  assert.equal(konto.isAdmin(), false);

  await somLarare("t999-admin");
  await api.updateTeacher({ uid, role: "admin" });
  await somLarare("t999-larare", "Nyhemlis999");
  assert.equal(konto.isAdmin(), true, "den nya rollen gäller vid nästa inloggning");

  await somLarare("t999-admin");
  await aDb.doc("subjects/t999-kvar").set({ name: "Kvar", order: 1 });
  await aDb.doc("subjects/t999-kvar/areas/material").set({ name: "Material", order: 1, createdBy: uid, createdByName: "Lärare Ny" });
  await api.deleteTeacher(uid);
  assert.equal(await rad(), undefined);
  assert.equal(await inlogg(uid), null, "inloggningen är borta");
  assert.deepEqual(await dok("subjects/t999-kvar/areas/material"), { name: "Material", order: 1 }, "materialet finns kvar och är admins");
});

prov("3 admin: område – skapa, ändra, duplicera och ta bort", async () => {
  await somLarare("t999-admin");
  await data.upsertSubject("t999-so", { name: "SO 999", order: 1, icon: "📘", description: "" });
  await data.saveArea("t999-so", "vikingar", omrade("vikingar", "Vikingar", await data.nextAreaOrder("t999-so")));
  const skapat = await dok("subjects/t999-so/areas/vikingar");
  assert.deepEqual([skapat.name, skapat.order, skapat.createdBy, skapat.createdByName], ["Vikingar", 1, adminUid, "Admin 999"]);

  await data.saveArea("t999-so", "vikingar", { ...omrade("vikingar", "Vikingatiden", 1), createdBy: "nagon-annan" });
  const andrat = await dok("subjects/t999-so/areas/vikingar");
  assert.deepEqual([andrat.name, andrat.createdBy], ["Vikingatiden", adminUid], "ägaren går inte att skriva över");

  const kopia = await data.duplicateArea("t999-so", "vikingar");
  assert.deepEqual((await data.getAreas("t999-so")).map((a) => [a.id, a.name, a.order]),
    [["vikingar", "Vikingatiden", 1], [kopia, "Vikingatiden (kopia)", 2]]);
  assert.equal((await dok(`subjects/t999-so/areas/${kopia}`)).texts[0].body, "Hej", "innehållet följer med");

  await data.deleteArea("t999-so", kopia);
  assert.deepEqual((await data.getAreas("t999-so")).map((a) => a.id), ["vikingar"]);
});

prov("4 admin: säsongen sparas och ett ämne skapas", async () => {
  await somLarare("t999-admin");
  const till = Date.now() + 86_400_000;
  await saesong.saveSeason({ season: "vinter", halloween: false, halloweenUntil: null, jul: true, julUntil: till });
  const s = await dok("config/season");
  assert.deepEqual([s.season, s.halloween, s.jul, s.julUntil.toMillis(), s.updatedBy], ["vinter", false, true, till, adminUid]);

  await data.upsertSubject("t999-no", { name: "NO 999", order: 2, icon: "🔬", description: "Prov" });
  const amne = (await data.getSubjects()).find((a) => a.id === "t999-no");
  assert.deepEqual([amne.name, amne.order, amne.icon], ["NO 999", 2, "🔬"]);
});

/** Årskurskontot som 5 och 6 delar: klass 4A, inte 4B. */
let arskurs;
async function arskurskonto() {
  if (arskurs) return arskurs;
  for (const [id, name] of [["t999-4a", "4A"], ["t999-4b", "4B"]]) await aDb.doc(`classes/${id}`).set({ name, order: 1, studentIds: [] });
  await somLarare("t999-admin");
  ({ uid: arskurs } = await api.createTeacher({ displayName: "Årskurs 4", username: "t999-ak4", password: PW, role: "arskurs", classIds: ["t999-4a"] }));
  return arskurs;
}

prov("5 årskurslärare: duplicerar andras område, sköter sitt eget och nekas att ändra andras", async () => {
  const uid = await arskurskonto();
  await aDb.doc("subjects/t999-ak").set({ name: "AK", order: 3 });
  const { id: _, ...andras } = omrade("andras", "Andras", 1);
  await aDb.doc("subjects/t999-ak/areas/andras").set({ ...andras, createdBy: adminUid, createdByName: "Admin 999" });
  await somLarare("t999-ak4");

  const kopia = await data.duplicateArea("t999-ak", "andras");
  const k = await dok(`subjects/t999-ak/areas/${kopia}`);
  assert.deepEqual([k.name, k.createdBy, k.createdByName], ["Andras (kopia)", uid, "Årskurs 4"], "kopian är lärarens egen");

  await data.saveArea("t999-ak", "mitt", omrade("mitt", "Mitt", 3));
  await data.saveArea("t999-ak", "mitt", omrade("mitt", "Mitt nya", 3));
  assert.deepEqual(await dok("subjects/t999-ak/areas/mitt").then((a) => [a.name, a.createdBy]), ["Mitt nya", uid]);
  await data.deleteArea("t999-ak", "mitt");
  assert.equal(await dok("subjects/t999-ak/areas/mitt"), null);

  await nekas(data.saveArea("t999-ak", "andras", omrade("andras", "Kapat", 1)), "ändra andras område");
  await nekas(data.deleteArea("t999-ak", "andras"), "ta bort andras område");
  assert.equal((await dok("subjects/t999-ak/areas/andras")).name, "Andras", "orört");
});

prov("6 årskurslärare: servern nekar klass, elevkonto, ämne, säsong och lärarkonton, och inget ändras", async () => {
  const uid = await arskurskonto();
  const sasong = await dok("config/season");
  const elever = (await aDb.collection("students").get()).size;
  await somLarare("t999-ak4");
  // Kontrast: kontot är aktivt och får ändra i sin egen klass, men inte i en annans.
  await data.setClassHiddenModules("t999-4a", ["shop"]);
  assert.deepEqual((await dok("classes/t999-4a")).hiddenModules, ["shop"]);
  await nekas(data.setClassHiddenModules("t999-4b", ["shop"]), "ändra i en annans klass");

  await nekas(data.upsertClass("t999-ny", { name: "Ny", order: 9 }), "skapa klass");
  await nekas(data.upsertClass("t999-4a", { name: "Omdöpt" }), "döpa om sin egen klass");
  await nekas(data.setClassStudents("t999-4a", [uid]), "ändra klassens elever");
  await nekas(data.deleteClass("t999-4a"), "ta bort klass");
  await nekas(data.upsertStudent(null, { namn: "Nej", username: "t999-nej", password: PW, avatarId: "fox" }), "skapa elevkonto");
  await nekas(data.upsertSubject("t999-nytt", { name: "Nytt", order: 9, icon: "📘", description: "" }), "skapa ämne");
  await nekas(saesong.saveSeason({ season: "sommar", halloween: false, halloweenUntil: null }), "spara säsongen");

  await assert.rejects(api.listTeacherAccounts(), { message: "Det här kan bara admin göra." });
  await nekas(api.createTeacher({ displayName: "Nej", username: "t999-nej", password: PW, role: "admin", classIds: [] }), "skapa lärarkonto");
  await nekas(api.deleteTeacher(adminUid), "radera lärarkonto");
  await nekas(api.updateTeacher({ uid, role: "admin" }), "göra sig till admin genom funktionen");
  const { doc, updateDoc, db } = firebase;
  await nekas(updateDoc(doc(db, "teacherAccounts", uid), { role: "admin", classIds: ["t999-4a", "t999-4b"] }), "göra sig till admin direkt i databasen");

  const klass = await dok("classes/t999-4a");
  assert.deepEqual([klass.name, klass.studentIds], ["4A", []]);
  assert.deepEqual([await dok("classes/t999-ny"), await dok("subjects/t999-nytt")], [null, null]);
  assert.equal((await aDb.collection("students").get()).size, elever, "inget elevkonto skapades");
  assert.equal((await dok("config/season"))?.season, sasong?.season, "säsongen är orörd");
  const mitt = await dok(`teacherAccounts/${uid}`);
  assert.deepEqual([mitt.role, mitt.classIds], ["arskurs", ["t999-4a"]]);
  assert.deepEqual((await inlogg(uid)).customClaims, { teacher: true, role: "arskurs" });
  assert.ok(await inlogg(adminUid), "adminkontot finns kvar");
});
