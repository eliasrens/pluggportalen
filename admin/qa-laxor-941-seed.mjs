// ============================================================================
// QA-seed för lärarens "X av N klara" och översikt (#941, Läxor F) – BARA mot
// emulatorn. Körs EFTER admin/qa-laxor-939-seed.mjs (läxorna qa-glosor och
// qa-tabell i 4A) och lägger elevbockar med resultat för 4a02–4a04:
//   qa-glosor: 4a02 klar, 100 % (3 försök); 4a03 inte klar, 75 %; 4a04 trasigt
//              resultat (text i stället för tal → "–" i översikten)
//   qa-tabell: 4a02 klar, bäst 20 i rad (målet); 4a03 inte klar, bäst 8 i rad
// 4a01 (Alva) lämnas orörd – testet är att hon bockar Klar! själv.
// Används av admin/qa-laxor-939-preview.sh.
// ============================================================================

import { Timestamp } from "firebase-admin/firestore";
import { db, isEmulator } from "./_shared.mjs";

if (!isEmulator) {
  console.error("✗ Bara mot emulatorn (FIRESTORE_EMULATOR_HOST och FIREBASE_AUTH_EMULATOR_HOST).");
  process.exit(1);
}
const NU = Date.now();
const ts = (ms) => Timestamp.fromMillis(ms);
const uid = async (username) => (await db.collection("students").where("username", "==", username).get()).docs[0]?.id;
const bock = async (laxaId, username, falt) => {
  const id = await uid(username);
  if (!id) return console.warn(`  ${username} saknas – hoppar över`);
  await db.doc(`laxor/${laxaId}/elev/${id}`).set({ classId: "4a", klar: false, klarNar: null, uppdaterad: ts(NU), ...falt });
};

await bock("qa-glosor", "4a02", { klar: true, klarNar: ts(NU - 2 * 60 * 60 * 1000), glosor: { b1: { basta: 100, forsok: 3, senast: ts(NU) } } });
await bock("qa-glosor", "4a03", { glosor: { b1: { basta: 75, forsok: 1, senast: ts(NU) } } });
await bock("qa-glosor", "4a04", { glosor: { b1: { basta: "massor", forsok: "x" } } });
await bock("qa-tabell", "4a02", { klar: true, klarNar: ts(NU - 26 * 60 * 60 * 1000), tabell: { b1: { basta: 20, ratt: 64, forsok: 4, senast: ts(NU) } } });
await bock("qa-tabell", "4a03", { tabell: { b1: { basta: 8, ratt: 19, forsok: 2, senast: ts(NU) } } });

console.log("✓ Bockar med glos-/tabellresultat för 4a02–4a04 (#941).");
process.exit(0);
