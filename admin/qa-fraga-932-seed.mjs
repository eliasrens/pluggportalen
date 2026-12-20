// ============================================================================
// QA-seed och styrning för Fråga klassen – eleven (#932) – BARA mot emulatorn.
// Körs efter admin/qa-larkonton-seed.mjs + qa-larkonton-roller-seed.mjs
// (klasserna 4A/4B, qaarskurs4, eleverna 4a01–4a04 / 4b01–4b03, lilla123).
//
//   node admin/qa-fraga-932-seed.mjs              seed: en ÖPPEN (qa-fs-oppen, tre frågor,
//                                                 visaForElever) + en FÖRBEREDD (qa-fs-forberedd) i 4A
//   node admin/qa-fraga-932-seed.mjs oppna <id>   öppna (förberedd/stängd → öppen, resultat bort)
//   node admin/qa-fraga-932-seed.mjs stang <id>   stäng + skriv resultat (som lärarens Stäng)
//   node admin/qa-fraga-932-seed.mjs ny           ännu en öppen i 4A (flash + listan)
//   node admin/qa-fraga-932-seed.mjs svar <id>    skriv ut svarsdokumenten (uid → svar)
// ============================================================================

import { auth, db, isEmulator, teacherUsernameToEmail } from "./_shared.mjs";
import { FieldValue } from "firebase-admin/firestore";
import { sammanstallFragestund, validateFragestund } from "../src/fraga/fraga-modell.js";

if (!isEmulator) {
  console.error("✗ Bara mot emulatorn (sätt FIRESTORE_EMULATOR_HOST och FIREBASE_AUTH_EMULATOR_HOST).");
  process.exit(1);
}

const larare = (await auth.getUserByEmail(teacherUsernameToEmail("qaarskurs4"))).uid;
const ref = (id) => db.doc(`fragestunder/${id}`);

function fragestund(titel, fragor, over = {}) {
  const r = validateFragestund({ classId: "4a", titel, fragor, visning: "live", anonym: true, visaForElever: true });
  if (!r.ok) throw new Error(JSON.stringify(r.fel));
  return { ...r.value, createdBy: larare, skapad: FieldValue.serverTimestamp(), ...over };
}

const FREDAG = [
  { typ: "rosta", text: "Vad ska vi göra på fredag?", alternativ: [
    { text: "Titta på film", emoji: "🎬" }, { text: "Lek ute", emoji: "⚽" }, { text: "Pyssla", emoji: "✂️" }, { text: "Spela spel", emoji: "🎲" }] },
  { typ: "onska", text: "Vad vill du lära dig mer om?", exempel: "rymden" },
  { typ: "skala", text: "Hur kändes veckan?", minEtikett: "Inte alls bra", maxEtikett: "Jättebra" },
];

const [cmd, id] = process.argv.slice(2);
const nu = FieldValue.serverTimestamp();
if (!cmd) {
  await ref("qa-fs-oppen").set(fragestund("Fredagsaktivitet", FREDAG, { status: "oppen", oppnad: nu }));
  await ref("qa-fs-forberedd").set(fragestund("Hemlig förberedd", [
    { typ: "rosta", text: "Ska den här synas?", alternativ: [{ text: "Ja" }, { text: "Nej" }] }], { status: "forberedd" }));
  console.log("✓ 4A: qa-fs-oppen (öppen, 3 frågor, visaForElever) + qa-fs-forberedd. Elev 4a01 / lilla123.");
} else if (cmd === "oppna") {
  await ref(id).update({ status: "oppen", oppnad: nu, stangd: FieldValue.delete(), resultat: FieldValue.delete() });
  console.log(`✓ ${id} öppen`);
} else if (cmd === "stang") {
  const fs = (await ref(id).get()).data();
  await ref(id).update({ status: "stangd", stangd: nu });
  const svar = (await ref(id).collection("svar").get()).docs.map((d) => d.data());
  if (fs.visaForElever) await ref(id).update({ resultat: sammanstallFragestund(fs.fragor, svar) });
  console.log(`✓ ${id} stängd (${svar.length} svar${fs.visaForElever ? ", resultat publicerat" : ""})`);
} else if (cmd === "ny") {
  const r = db.collection("fragestunder").doc();
  await r.set(fragestund("Hur var lektionen?", [{ typ: "skala", text: "Hur kändes lektionen?", stil: "smileys" }], { status: "oppen", oppnad: nu }));
  console.log(`✓ ny öppen: ${r.id}`);
} else if (cmd === "svar") {
  for (const d of (await ref(id).collection("svar").get()).docs) console.log(d.id, JSON.stringify(d.data().svar), d.data().classId);
} else {
  console.error(`okänt kommando: ${cmd}`);
  process.exit(1);
}
process.exit(0);
