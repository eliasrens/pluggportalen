// ============================================================================
// Tester #926: små rum mot callablen butikKop i EMULATORERNA – blandad köpordning.
//
//   alla sex rums-uppgraderingar köps i blandad ordning (litet före stort osv.):
//   efter VARJE köp får det nya rummet rätt storlek och inget tidigare rum byter
//   storlek (getRooms läser det lagrade dokumentet, som klienten)
//   två samtidiga köp (litet + stort) – båda landar, mynten stämmer, storlekarna
//   följer den lagrade ordningen
//
// Körs via emulators:exec --only functions,auth,firestore (FUNCTIONS_EMULATOR_HOST).
// ============================================================================

import assert from "node:assert/strict";
import { test, after } from "node:test";
import admin from "firebase-admin";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut, connectAuthEmulator } from "firebase/auth";
import { getFunctions, httpsCallable, connectFunctionsEmulator } from "firebase/functions";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { getItem } from "../src/shop-items.js";

installeraFirebaseStubbe();
const { getRooms, getRoomCount } = await import("../src/data-room.js");

const PROJECT_ID = process.env.GCLOUD_PROJECT || "pluggportalen-so-2026";
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const FN_HOST = process.env.FUNCTIONS_EMULATOR_HOST || "127.0.0.1:5001";
process.env.FIRESTORE_EMULATOR_HOST = FS_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "butik-smarum-tester-admin");
const adb = adminApp.firestore();
const app = initializeApp({ apiKey: "fake-api-key", projectId: PROJECT_ID }, "butik-smarum-tester-client");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${AUTH_HOST}`, { disableWarnings: true });
const fns = getFunctions(app, "europe-west1");
connectFunctionsEmulator(fns, FN_HOST.split(":")[0], Number(FN_HOST.split(":")[1]));
const kop = (itemId) => httpsCallable(fns, "butikKop", { timeout: 60_000 })({ itemId }).then((r) => r.data);

const PW = "butiksmarumtest926";
const ELEV = "smarumtester926";
const sd = async () => (await adb.doc(`studentData/${ELEV}`).get()).data() || {};
const storlekar = (d) => getRooms(d).map((r) => r.storlek);

after(async () => {
  await signOut(auth).catch(() => {});
  await deleteApp(app).catch(() => {});
  await adminApp.delete().catch(() => {});
});

test("seed + inloggning (ny elev, inga rum)", async () => {
  await admin.auth(adminApp).createUser({ uid: ELEV, email: `${ELEV}@elev.pluggportalen.local`, password: PW }).catch(() => {});
  await adb.doc(`students/${ELEV}`).set({ namn: "Elev", username: ELEV });
  await adb.doc(`studentData/${ELEV}`).set({ coins: 5000, ownedItems: ["soffa"], xp: 0 });
  await signInWithEmailAndPassword(auth, `${ELEV}@elev.pluggportalen.local`, PW);
});

test("blandad köpordning: nya rummet får rätt storlek, gamla rum byter aldrig storlek", async () => {
  const ordning = ["rum-litet-2", "rum-3", "rum-litet-1", "rum-2", "rum-litet-3", "rum-4"];
  let fore = storlekar(await sd());
  assert.deepEqual(fore, ["normal"]);
  let coins = 5000;
  for (const id of ordning) {
    const r = await kop(id);
    assert.equal(r.ok, true, `${id}: ${JSON.stringify(r)}`);
    coins -= getItem(id).price;
    const d = await sd();
    assert.equal(d.coins, coins, id);
    const nu = storlekar(d);
    assert.equal(nu.length, fore.length + 1, `${id}: ett rum till`);
    assert.deepEqual(nu.slice(0, fore.length), fore, `${id}: tidigare rum oförändrade`);
    assert.equal(nu.at(-1), getItem(id).litet ? "litet" : "normal", `${id}: nya rummets storlek`);
    fore = nu;
  }
  assert.deepEqual(fore, ["normal", "litet", "normal", "litet", "normal", "litet", "normal"]);
  assert.equal(getRoomCount(await sd()), 7);
});

test("två samtidiga köp (litet + stort) – båda landar, storlekarna följer lagrad ordning", async () => {
  await adb.doc(`studentData/${ELEV}`).set({ coins: 1000, ownedItems: [] });
  const [a, b] = await Promise.all([kop("rum-litet-1"), kop("rum-2")]);
  assert.equal(a.ok && b.ok, true, JSON.stringify([a, b]));
  const d = await sd();
  assert.equal(d.coins, 1000 - 100 - 250);
  const rum = d.ownedItems.filter((x) => x.startsWith("rum-"));
  assert.equal(rum.length, 2);
  assert.deepEqual(storlekar(d), ["normal", ...rum.map((id) => (getItem(id).litet ? "litet" : "normal"))]);
});
