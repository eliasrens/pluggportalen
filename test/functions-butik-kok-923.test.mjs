// ============================================================================
// E2E (#923): köksmöblerna mot callablen butikKop i Functions-, Auth- och
// Firestore-EMULATORERNA, anropad som klienten (bara { itemId }).
//
//   alla tolv säljs till KATALOGpriset (skickat pris ignoreras), året runt
//   (ingen samling/säsong) och hamnar i ownedItems
//   möbler är multi-varor: andra exemplaret dras och räknas i ownedCounts
//   för lite pengar → nej, inget dras
//
// Körs via emulators:exec --only functions,auth,firestore (FUNCTIONS_EMULATOR_HOST).
// ============================================================================

import assert from "node:assert/strict";
import { test, after } from "node:test";
import admin from "firebase-admin";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut, connectAuthEmulator } from "firebase/auth";
import { getFunctions, httpsCallable, connectFunctionsEmulator } from "firebase/functions";
import { KOK_VAROR } from "../src/kok-katalog.js";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "pluggportalen-so-2026";
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const FN_HOST = process.env.FUNCTIONS_EMULATOR_HOST || "127.0.0.1:5001";
process.env.FIRESTORE_EMULATOR_HOST = FS_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "butik-kok-admin");
const adb = adminApp.firestore();
const app = initializeApp({ apiKey: "fake-api-key", projectId: PROJECT_ID }, "butik-kok-client");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${AUTH_HOST}`, { disableWarnings: true });
const fns = getFunctions(app, "europe-west1");
connectFunctionsEmulator(fns, FN_HOST.split(":")[0], Number(FN_HOST.split(":")[1]));
const kop = (itemId, extra = {}) => httpsCallable(fns, "butikKop", { timeout: 60_000 })({ itemId, ...extra }).then((r) => r.data);

const PW = "butikkok923";
const ELEV = "kokelev923";
const sd = async () => (await adb.doc(`studentData/${ELEV}`).get()).data() || {};

after(async () => {
  await signOut(auth).catch(() => {});
  await deleteApp(app).catch(() => {});
  await adminApp.delete().catch(() => {});
});

test("seed + inloggning", async () => {
  await admin.auth(adminApp).createUser({ uid: ELEV, email: `${ELEV}@elev.pluggportalen.local`, password: PW }).catch(() => {});
  await adb.doc(`students/${ELEV}`).set({ namn: "Elev", username: ELEV });
  await adb.doc(`studentData/${ELEV}`).set({ coins: 3000, ownedItems: [], xp: 0 });
  await signInWithEmailAndPassword(auth, `${ELEV}@elev.pluggportalen.local`, PW);
});

test("alla tolv köksmöbler säljs till katalogpriset (skickat pris ignoreras)", async () => {
  let coins = 3000;
  for (const it of KOK_VAROR) {
    const r = await kop(it.id, { price: 1 });
    assert.equal(r.ok, true, `${it.id}: ${JSON.stringify(r)}`);
    coins -= it.price;
    const d = await sd();
    assert.equal(d.coins, coins, it.id);
    assert.ok(d.ownedItems.includes(it.id), it.id);
  }
  assert.equal(coins, 3000 - 1565);
});

test("andra köksbänken dras och räknas (multi-vara)", async () => {
  const fore = await sd();
  const r = await kop("kok-bank");
  assert.equal(r.ok, true, JSON.stringify(r));
  const d = await sd();
  assert.equal(d.coins, fore.coins - 80);
  assert.equal(d.ownedCounts?.["kok-bank"], 2, JSON.stringify(d.ownedCounts));
});

test("för lite pengar → nej, inget dras", async () => {
  await adb.doc(`studentData/${ELEV}`).update({ coins: 100 });
  const r = await kop("kok-kylfrys");
  assert.equal(r.ok, false, JSON.stringify(r));
  assert.equal((await sd()).coins, 100);
});
