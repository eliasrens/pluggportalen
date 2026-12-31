// ============================================================================
// E2E (#924): matplatsens 8 möbler mot callablen butikKop i Functions-, Auth- och
// Firestore-EMULATORERNA, anropad som klienten (bara { itemId }).
//
//   varje möbel säljs året runt (ingen säsong) till KATALOGpriset (skickat pris ignoreras)
//   multi-varor: andra exemplaret dras igen och ownedCounts räknas upp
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
import { MATPLATS_VAROR } from "../src/matplats-katalog.js";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "pluggportalen-so-2026";
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const FN_HOST = process.env.FUNCTIONS_EMULATOR_HOST || "127.0.0.1:5001";
process.env.FIRESTORE_EMULATOR_HOST = FS_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "butik-matplats-admin");
const adb = adminApp.firestore();
const app = initializeApp({ apiKey: "fake-api-key", projectId: PROJECT_ID }, "butik-matplats-client");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${AUTH_HOST}`, { disableWarnings: true });
const fns = getFunctions(app, "europe-west1");
connectFunctionsEmulator(fns, FN_HOST.split(":")[0], Number(FN_HOST.split(":")[1]));
const kop = (itemId, extra = {}) => httpsCallable(fns, "butikKop", { timeout: 60_000 })({ itemId, ...extra }).then((r) => r.data);

const PW = "butikmatplats924";
const ELEV = "matplatselev924";
const sd = async () => (await adb.doc(`studentData/${ELEV}`).get()).data() || {};

after(async () => {
  await signOut(auth).catch(() => {});
  await deleteApp(app).catch(() => {});
  await adminApp.delete().catch(() => {});
});

test("seed + inloggning (ingen säsong på)", async () => {
  await admin.auth(adminApp).createUser({ uid: ELEV, email: `${ELEV}@elev.pluggportalen.local`, password: PW }).catch(() => {});
  await adb.doc(`students/${ELEV}`).set({ namn: "Elev", username: ELEV });
  await adb.doc(`studentData/${ELEV}`).set({ coins: 2000, ownedItems: [], xp: 0 });
  await adb.doc("config/season").delete().catch(() => {});
  await signInWithEmailAndPassword(auth, `${ELEV}@elev.pluggportalen.local`, PW);
});

test("varje matplatsmöbel köps till katalogpriset (skickat pris ignoreras)", async () => {
  let coins = 2000;
  for (const it of MATPLATS_VAROR) {
    const r = await kop(it.id, { price: 1 });
    assert.equal(r.ok, true, `${it.id}: ${JSON.stringify(r)}`);
    coins -= it.price;
    const d = await sd();
    assert.equal(d.coins, coins, `${it.id} ska kosta ${it.price}`);
    assert.ok(d.ownedItems.includes(it.id), `${it.id} ägs`);
  }
});

test("multi-vara: en andra köksstol dras igen och räknas i ownedCounts", async () => {
  const fore = await sd();
  const r = await kop("koksstol");
  assert.equal(r.ok, true, JSON.stringify(r));
  const d = await sd();
  assert.equal(d.coins, fore.coins - 55);
  assert.equal(d.ownedCounts?.koksstol, 2, `ownedCounts: ${JSON.stringify(d.ownedCounts)}`);
});

test("för lite pengar → nej, inget dras", async () => {
  await adb.doc(`studentData/${ELEV}`).update({ coins: 179 });
  const r = await kop("langbord");
  assert.equal(r.ok, false);
  const d = await sd();
  assert.equal(d.coins, 179);
  assert.equal(d.ownedCounts?.langbord ?? 1, 1, "inget nytt exemplar");
});
