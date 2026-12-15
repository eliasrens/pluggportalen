// ============================================================================
// QA-seed för Köket slut-QA (#927, Tester) – BARA mot emulatorn. Körs EFTER
// admin/qa-larkonton-seed.mjs + qa-larkonton-roller-seed.mjs (elever 4a01–4a04,
// lilla123). Ger 4a01 och 4a02 30 000 mynt. Rör INTE config/season.
// Används av admin/qa-koket-927-preview.sh.
// ============================================================================

import { db, isEmulator } from "./_shared.mjs";

if (!isEmulator) {
  console.error("✗ Bara mot emulatorn (sätt FIRESTORE_EMULATOR_HOST och FIREBASE_AUTH_EMULATOR_HOST).");
  process.exit(1);
}

for (const namn of ["4a01", "4a02"]) {
  const uid = (await db.collection("students").where("username", "==", namn).get()).docs[0]?.id;
  if (!uid) throw new Error(`${namn} saknas – kör qa-larkonton-roller-seed.mjs först`);
  await db.doc(`studentData/${uid}`).set({ coins: 30000 }, { merge: true });
  console.log(`✓ ${uid} (${namn}) har 30 000 mynt.`);
}
