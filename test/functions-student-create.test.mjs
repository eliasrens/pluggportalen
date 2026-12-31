// ============================================================================
// E2E: Cloud Functionen adminCreateStudent mot Functions- + Auth- + Firestore-
// EMULATORERNA. Anropas som lärarsidan gör (httpsCallable, europe-west1).
// ----------------------------------------------------------------------------
//   * bara admin – alla andra konton nekas och inget skapas
//   * kontot och de tre dokumenten har samma form som importens, eleven loggar in
//   * upptaget namn och ogiltiga uppgifter ger tydliga svenska fel
//   * allt eller inget: fel i batchen lämnar varken inloggning eller dokument
//     (kärnan direkt, med en felande db/auth)
//   * lösenordet finns aldrig i loggar eller felmeddelanden
//
// Körs via:  npm run test:functions
// ============================================================================

import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import admin from "firebase-admin";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signInWithCustomToken, signOut, connectAuthEmulator } from "firebase/auth";
import { getFunctions, httpsCallable, connectFunctionsEmulator } from "firebase/functions";
import { createStudent, validateNewStudent } from "../functions/student-create-core.js";
import { usernameToEmail } from "../functions/login-core.js";
import { defaultStudentData } from "../src/klass-membership.js";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "pluggportalen-so-2026";
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const FN_HOST = process.env.FUNCTIONS_EMULATOR_HOST || "127.0.0.1:5001";
process.env.FIRESTORE_EMULATOR_HOST = FS_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "sc-test-admin");
const aAuth = admin.auth(adminApp);
const aDb = admin.firestore(adminApp);

const klient = initializeApp({ apiKey: "fake-api-key", projectId: PROJECT_ID }, "sc-test-klient");
const kAuth = getAuth(klient);
connectAuthEmulator(kAuth, `http://${AUTH_HOST}`, { disableWarnings: true });
const fns = getFunctions(klient, "europe-west1");
connectFunctionsEmulator(fns, FN_HOST.split(":")[0], Number(FN_HOST.split(":")[1]));
const skapa = (d) => httpsCallable(fns, "adminCreateStudent")(d).then((r) => r.data);
const kod = (e) => String(e?.code || "").replace(/^functions\//, "");

const PW = "Hemlis-sc-1";
const ny = (username, extra = {}) => ({ namn: "Ny Elev", username, password: PW, avatarId: "fox", ...extra });
const kontoFinns = (username) => aAuth.getUserByEmail(usernameToEmail(username)).then((u) => u.uid, () => null);
const elevDok = (username) => aDb.collection("students").where("username", "==", username).get();
const inloggadSom = async (uid) => {
  if (uid) await signInWithCustomToken(kAuth, await aAuth.createCustomToken(uid));
  else await signOut(kAuth);
};
async function ingetSkapat(username) {
  assert.equal(await kontoFinns(username), null, "ingen inloggning");
  assert.equal((await elevDok(username)).size, 0, "inget elevdokument");
}

before(async () => {
  const konto = async (uid, claims, dok) => {
    await aAuth.createUser({ uid, email: `${uid}@larare.pluggportalen.local`, password: "larare123" });
    if (claims) await aAuth.setCustomUserClaims(uid, claims);
    if (dok) await aDb.doc(`teacherAccounts/${uid}`).set(dok);
  };
  await konto("sc-admin", { teacher: true, admin: true }, { role: "admin", active: true });
  await konto("sc-av", { teacher: true, admin: true }, { role: "admin", active: false });
  await konto("sc-ak4", { teacher: true, role: "arskurs" }, { role: "arskurs", active: true, classIds: ["sc-4a"] });
  await konto("sc-frammande");
  await konto("sc-elev");
  await aDb.doc("students/sc-elev").set({ namn: "Elev", username: "sc-elev", classIds: ["sc-4a"] });
});

after(async () => {
  await signOut(kAuth).catch(() => {});
  await deleteApp(klient).catch(() => {});
  await adminApp.delete().catch(() => {});
});

test("bara admin: utloggad, konto utan dokument, elev, årskurslärare och avstängd admin nekas", async () => {
  await inloggadSom(null);
  await assert.rejects(skapa(ny("sc-nekad")), (e) => kod(e) === "unauthenticated");
  for (const uid of ["sc-frammande", "sc-elev", "sc-ak4", "sc-av"]) {
    await inloggadSom(uid);
    await assert.rejects(skapa(ny("sc-nekad")), (e) => kod(e) === "permission-denied" && /bara admin/.test(e.message), uid);
  }
  await ingetSkapat("sc-nekad");
});

test("admin skapar en elev: svaret är bara uid, dokumenten har rätt form och eleven loggar in", async () => {
  await inloggadSom("sc-admin");
  const svar = await skapa(ny(" SC-Omar1 ", { namn: "  Omar  ", classIds: ["sc-4a"], coins: 999, admin: true }));
  assert.deepEqual(Object.keys(svar), ["uid"]);
  const { uid } = svar;
  const [s, d, c, u] = await Promise.all([
    aDb.doc(`students/${uid}`).get(), aDb.doc(`studentData/${uid}`).get(),
    aDb.doc(`studentCredentials/${uid}`).get(), aAuth.getUser(uid),
  ]);
  assert.deepEqual(s.data(), { namn: "Omar", username: "sc-omar1", avatarId: "fox" });
  assert.deepEqual(d.data(), defaultStudentData("fox"));
  const { updatedAt, ...cred } = c.data();
  assert.deepEqual(cred, { username: "sc-omar1", password: PW });
  assert.ok(updatedAt, "updatedAt satt");
  assert.equal(u.email, usernameToEmail("sc-omar1"));
  assert.equal(u.customClaims?.teacher, undefined);
  assert.equal(kAuth.currentUser.uid, "sc-admin", "adminens egen session är orörd");

  const cred2 = await signInWithEmailAndPassword(kAuth, usernameToEmail("sc-omar1"), PW);
  assert.equal(cred2.user.uid, uid);
});

test("upptaget användarnamn: samma text som förut, oavsett skiftläge och var namnet finns", async () => {
  await inloggadSom("sc-admin");
  const upptaget = (namn) => (e) => kod(e) === "already-exists" && e.message === `Användarnamnet "${namn}" är redan taget.`;
  await assert.rejects(skapa(ny("SC-OMAR1")), upptaget("sc-omar1"));
  await aAuth.createUser({ email: usernameToEmail("sc-baraauth"), password: PW });
  await assert.rejects(skapa(ny("sc-baraauth")), upptaget("sc-baraauth"));
  assert.equal((await elevDok("sc-baraauth")).size, 0);
  await assert.rejects(skapa(ny("sc-elev")), upptaget("sc-elev"));
  assert.equal(await kontoFinns("sc-elev"), null, "ingen inloggning skapas när bara dokumentet finns");
});

test("två samtidiga anrop med samma användarnamn ger ett konto", async () => {
  await inloggadSom("sc-admin");
  const r = await Promise.allSettled([skapa(ny("sc-dubbel")), skapa(ny("sc-dubbel"))]);
  assert.deepEqual(r.map((x) => x.status).sort(), ["fulfilled", "rejected"]);
  assert.equal(kod(r.find((x) => x.status === "rejected").reason), "already-exists");
  assert.equal((await elevDok("sc-dubbel")).size, 1);
});

test("ogiltiga uppgifter nekas innan något skapas", async () => {
  await inloggadSom("sc-admin");
  for (const [namn, d] of Object.entries({
    "kort användarnamn": ny("ab"), "å i användarnamnet": ny("sc-åsa"), "användarnamn som inte är text": ny(12345),
    "kort lösenord": ny("sc-fel", { password: "12345" }), "långt lösenord": ny("sc-fel", { password: "x".repeat(65) }),
    "lösenord saknas": ny("sc-fel", { password: undefined }), "tomt namn": ny("sc-fel", { namn: "  " }),
    "långt namn": ny("sc-fel", { namn: "x".repeat(101) }), "ogiltig avatar": ny("sc-fel", { avatarId: "<b>" }), "inget alls": null,
  })) {
    await assert.rejects(skapa(d), (e) => kod(e) === "invalid-argument" && !e.message.includes("12345"), namn);
  }
  await ingetSkapat("sc-fel");
  assert.equal(validateNewStudent(ny("sc-ok", { avatarId: undefined })).avatarId, "fox");
});

// --- Allt eller inget: kärnan direkt ------------------------------------------------

/** deps där batchens commit byts ut; loggen samlas i `rader`. */
function deps(commit, { auth = aAuth, db = {} } = {}) {
  const rader = [];
  const felDb = {
    collection: (n) => aDb.collection(n),
    batch: () => {
      const b = aDb.batch();
      const riktig = b.commit.bind(b);
      b.commit = () => commit(riktig);
      return b;
    },
    ...db,
  };
  return { rader, deps: { auth, db: felDb, serverTimestamp: () => admin.firestore.FieldValue.serverTimestamp(), logg: (...a) => rader.push(JSON.stringify(a)) } };
}
const utanLosenord = (rader, err) => {
  assert.ok(rader.length, "felet loggas");
  for (const t of [...rader, err.message]) assert.ok(!t.includes(PW), "lösenordet syns inte");
};

test("fel i batchen: inloggningen tas bort igen och namnet går att använda", async () => {
  const { rader, deps: d } = deps(async () => { throw new Error(`påhittat fel som citerar ${PW}`); });
  const err = await createStudent(d, ny("sc-halv")).then(() => null, (e) => e);
  assert.equal(err?.code, "internal");
  utanLosenord(rader, err);
  await ingetSkapat("sc-halv");
  await inloggadSom("sc-admin");
  assert.ok((await skapa(ny("sc-halv"))).uid);
});

test("svarsfel efter att batchen landat: kontot är helt och behålls", async () => {
  const { deps: d } = deps(async (riktig) => { await riktig(); throw new Error("deadline-exceeded"); });
  const { uid } = await createStudent(d, ny("sc-sen"));
  assert.equal(await kontoFinns("sc-sen"), uid);
  assert.ok((await aDb.doc(`studentCredentials/${uid}`).get()).exists);
});

test("inloggningen går inte att ta bort igen: tydligt fel som ber om ett annat namn", async () => {
  const auth = { createUser: (u) => aAuth.createUser(u), deleteUser: async () => { throw new Error("nere"); } };
  const { rader, deps: d } = deps(async () => { throw new Error("nej"); }, { auth });
  const err = await createStudent(d, ny("sc-kvar")).then(() => null, (e) => e);
  assert.match(err.message, /"sc-kvar" är nu upptaget/);
  utanLosenord(rader, err);
  assert.equal((await elevDok("sc-kvar")).size, 0);
});

// --- Fel från auth.createUser: kontot kan ändå ha skapats ----------------------------

/** Auth där createUser skapar kontot (om `skapas`) och sedan kastar `felkod`. */
function felandeAuth(felkod, { skapas, deleteUser = (uid) => aAuth.deleteUser(uid) }) {
  const borttagna = [];
  return {
    borttagna,
    createUser: async (u) => {
      if (skapas) await aAuth.createUser(u);
      throw Object.assign(new Error(`intern ${PW}`), { code: felkod });
    },
    deleteUser: (uid) => { borttagna.push(uid); return deleteUser(uid); },
  };
}
const forsok = async (username, auth) => {
  const { rader, deps: d } = deps((riktig) => riktig(), { auth });
  return { rader, err: await createStudent(d, ny(username)).then(() => null, (e) => e) };
};

test("kontot skapades men svaret uteblev: inget konto kvar och samma namn går att använda", async () => {
  // Det andra felet: SDK:t försökte igen själv och möttes av sitt eget konto.
  for (const [username, felkod] of [["sc-timeout", "app/network-timeout"], ["sc-omforsok", "auth/email-already-exists"]]) {
    const { rader, err } = await forsok(username, felandeAuth(felkod, { skapas: true }));
    assert.equal(err?.message, "Kunde inte skapa elevkontot. Försök igen.", felkod);
    utanLosenord(rader, err);
    await ingetSkapat(username);
    await inloggadSom("sc-admin");
    assert.ok((await skapa(ny(username))).uid);
  }
});

test("kontot skapades aldrig: svenskt fel utan detaljer, och inget annat att städa", async () => {
  const { rader, err } = await forsok("sc-autfel", felandeAuth("auth/internal-error", { skapas: false }));
  assert.equal(err?.message, "Kunde inte skapa elevkontot. Försök igen.");
  utanLosenord(rader, err);
  await ingetSkapat("sc-autfel");
});

test("städningen rör aldrig ett befintligt konto med samma användarnamn", async () => {
  const { uid } = await aAuth.createUser({ email: usernameToEmail("sc-annan"), password: PW });
  for (const felkod of ["app/network-timeout", "auth/email-already-exists"]) {
    const auth = felandeAuth(felkod, { skapas: false });
    const { err } = await forsok("sc-annan", auth);
    assert.equal(err?.code, felkod === "app/network-timeout" ? "internal" : "already-exists");
    assert.ok(auth.borttagna.length === 1 && auth.borttagna[0] !== uid, "bara det egna uid:t");
    assert.equal(await kontoFinns("sc-annan"), uid, "kontot är kvar");
  }
});

test("städningen misslyckas: läraren får veta att namnet kan vara upptaget", async () => {
  const nere = async () => { throw new Error("nere"); };
  const { rader, err } = await forsok("sc-oklar", felandeAuth("app/network-timeout", { skapas: true, deleteUser: nere }));
  assert.equal(err?.code, "internal");
  assert.match(err.message, /"sc-oklar" kan nu vara upptaget/);
  utanLosenord(rader, err);
  assert.equal((await elevDok("sc-oklar")).size, 0);
});
