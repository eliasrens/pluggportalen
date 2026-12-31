// ============================================================================
// E2E (#926): de tre små rummen mot callablen butikKop i Functions-, Auth- och
// Firestore-EMULATORERNA, anropad som klienten (bara { itemId }).
//
//   Litet rum/Kammare/Pentry säljs till KATALOGpriset (skickat pris ignoreras)
//   och läggs SIST i ownedItems – köpordningen är rummens ordning, så storleken
//   (getRoomSize/getRooms i data-room.js) följer köpet
//   ett rum köps en gång: andra köpet drar inget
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
import { getItem, roomUpgradeCount } from "../src/shop-items.js";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "pluggportalen-so-2026";
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const FN_HOST = process.env.FUNCTIONS_EMULATOR_HOST || "127.0.0.1:5001";
process.env.FIRESTORE_EMULATOR_HOST = FS_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "butik-smarum-admin");
const adb = adminApp.firestore();
const app = initializeApp({ apiKey: "fake-api-key", projectId: PROJECT_ID }, "butik-smarum-client");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${AUTH_HOST}`, { disableWarnings: true });
const fns = getFunctions(app, "europe-west1");
connectFunctionsEmulator(fns, FN_HOST.split(":")[0], Number(FN_HOST.split(":")[1]));
const kop = (itemId, extra = {}) => httpsCallable(fns, "butikKop", { timeout: 60_000 })({ itemId, ...extra }).then((r) => r.data);

const PW = "butiksmarum926";
const ELEV = "smarumelev926";
const sd = async () => (await adb.doc(`studentData/${ELEV}`).get()).data() || {};

after(async () => {
  await signOut(auth).catch(() => {});
  await deleteApp(app).catch(() => {});
  await adminApp.delete().catch(() => {});
});

test("seed + inloggning (eleven har redan Extra rum)", async () => {
  await admin.auth(adminApp).createUser({ uid: ELEV, email: `${ELEV}@elev.pluggportalen.local`, password: PW }).catch(() => {});
  await adb.doc(`students/${ELEV}`).set({ namn: "Elev", username: ELEV });
  await adb.doc(`studentData/${ELEV}`).set({ coins: 1000, ownedItems: ["soffa", "rum-2"], xp: 0 });
  await signInWithEmailAndPassword(auth, `${ELEV}@elev.pluggportalen.local`, PW);
});

test("de tre små rummen säljs till katalogpriset och läggs sist i köpordning", async () => {
  let coins = 1000;
  for (const id of ["rum-litet-2", "rum-litet-1", "rum-litet-3"]) {
    const r = await kop(id, { price: 1 });
    assert.equal(r.ok, true, `${id}: ${JSON.stringify(r)}`);
    coins -= getItem(id).price;
    const d = await sd();
    assert.equal(d.coins, coins, id);
    assert.equal(d.ownedItems.at(-1), id, `${id} sist i ownedItems`);
  }
  assert.equal(coins, 1000 - 450);
  const d = await sd();
  assert.deepEqual(d.ownedItems, ["soffa", "rum-2", "rum-litet-2", "rum-litet-1", "rum-litet-3"]);
  assert.equal(roomUpgradeCount(d.ownedItems), 4); // 1 + 4 = fem rum
  assert.equal(d.ownedCounts?.["rum-litet-1"], undefined, "single-vara – inget antal");
});

test("ett litet rum köps en gång – andra köpet drar inget", async () => {
  const fore = await sd();
  const r = await kop("rum-litet-1");
  assert.equal(r.ok, true, JSON.stringify(r));
  const d = await sd();
  assert.equal(d.coins, fore.coins);
  assert.deepEqual(d.ownedItems, fore.ownedItems);
});

test("för lite pengar → nej, inget dras", async () => {
  await adb.doc(`studentData/${ELEV}`).set({ coins: 99, ownedItems: [] });
  const r = await kop("rum-litet-1");
  assert.equal(r.ok, false, JSON.stringify(r));
  const d = await sd();
  assert.equal(d.coins, 99);
  assert.deepEqual(d.ownedItems, []);
});
