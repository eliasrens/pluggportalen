// ============================================================================
// E2E (#925): dekormaten mot callablen butikKop i Functions-, Auth- och
// Firestore-EMULATORERNA, anropad som klienten (bara { itemId }).
//
//   varje rätt säljs året runt (ingen säsong) till KATALOGpriset (skickat pris ignoreras)
//   en gång: ett andra köp drar inget och ger ingen ownedCounts-räknare
//   ingen djurmat: appleCount och husdjuren rörs aldrig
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
import { MAT_VAROR } from "../src/mat-katalog.js";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "pluggportalen-so-2026";
const FS_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
const FN_HOST = process.env.FUNCTIONS_EMULATOR_HOST || "127.0.0.1:5001";
process.env.FIRESTORE_EMULATOR_HOST = FS_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;

const adminApp = admin.initializeApp({ projectId: PROJECT_ID }, "butik-mat-admin");
const adb = adminApp.firestore();
const app = initializeApp({ apiKey: "fake-api-key", projectId: PROJECT_ID }, "butik-mat-client");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${AUTH_HOST}`, { disableWarnings: true });
const fns = getFunctions(app, "europe-west1");
connectFunctionsEmulator(fns, FN_HOST.split(":")[0], Number(FN_HOST.split(":")[1]));
const kop = (itemId, extra = {}) => httpsCallable(fns, "butikKop", { timeout: 60_000 })({ itemId, ...extra }).then((r) => r.data);

const PW = "butikmat925";
const ELEV = "matelev925";
const sd = async () => (await adb.doc(`studentData/${ELEV}`).get()).data() || {};

after(async () => {
  await signOut(auth).catch(() => {});
  await deleteApp(app).catch(() => {});
  await adminApp.delete().catch(() => {});
});

test("seed + inloggning (ingen säsong på)", async () => {
  await admin.auth(adminApp).createUser({ uid: ELEV, email: `${ELEV}@elev.pluggportalen.local`, password: PW }).catch(() => {});
  await adb.doc(`students/${ELEV}`).set({ namn: "Elev", username: ELEV });
  await adb.doc(`studentData/${ELEV}`).set({ coins: 1000, ownedItems: [], xp: 0, appleCount: 3 });
  await adb.doc("config/season").delete().catch(() => {});
  await signInWithEmailAndPassword(auth, `${ELEV}@elev.pluggportalen.local`, PW);
});

test("varje rätt köps till katalogpriset (skickat pris ignoreras), en gång, ingen djurmat", async () => {
  let coins = 1000;
  for (const it of MAT_VAROR) {
    const r = await kop(it.id, { price: 1 });
    assert.equal(r.ok, true, `${it.id}: ${JSON.stringify(r)}`);
    coins -= it.price;
    const d = await sd();
    assert.equal(d.coins, coins, `${it.id} ska kosta ${it.price}`);
    assert.ok(d.ownedItems.includes(it.id), `${it.id} ägs`);
  }
  const d = await sd();
  assert.equal(d.appleCount, 3, "appleCount orörd");
  assert.equal(d.ownedCounts, undefined, "inga exemplar-räknare – dekormat köps en gång");
  assert.equal(d.pets, undefined, "inga husdjur");
});

test("ett andra köp av samma rätt drar inget", async () => {
  const fore = await sd();
  const r = await kop("mat-tarta");
  assert.equal(r.ok, true, JSON.stringify(r));
  const d = await sd();
  assert.equal(d.coins, fore.coins, "redan ägd → inget dras");
  assert.equal(d.ownedItems.filter((id) => id === "mat-tarta").length, 1);
});

test("för lite pengar → nej, inget dras", async () => {
  await adb.doc(`studentData/${ELEV}`).update({ coins: 10, ownedItems: [] });
  const r = await kop("mat-kakor");
  assert.equal(r.ok, false);
  const d = await sd();
  assert.equal(d.coins, 10);
  assert.deepEqual(d.ownedItems, []);
});
