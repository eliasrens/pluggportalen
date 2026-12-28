// ============================================================================
// QA-seed och styrning för Fråga klassen – projektorvyn (#934) – BARA mot emulatorn.
// Körs efter admin/qa-larkonton-seed.mjs + qa-larkonton-roller-seed.mjs
// (klassen 4A, läraren qaarskurs4; lilla123).
//
//   node admin/qa-fraga-934-seed.mjs        seed i 4A, båda ÖPPNA:
//       qa-fp-live  visning live: rosta (fredag) + onska (lära sig) + skala – 18 svar
//       qa-fp-tyst  visning tyst: en rosta – 3 svar (projektorn startar dold)
//   node admin/qa-fraga-934-seed.mjs svara <id> <uid> <f1> <f2> <f3>
//       skriv/ändra ett svar (uid = valfritt id, t.ex. qa-elev-30; f1 = index med komma,
//       f2 = önskningar med komma, f3 = 1–5, "-" = tomt)
// Svaren skrivs med Admin SDK (som elevens sparning, rensade) – projektorn räknar
// svarsdokumenten, så låtsas-uid räcker för att fylla staplar och ordmoln.
// Utan emulatoråtkomst från din egen terminal: skriv samma dokument via
// preview-proxyns REST (Authorization: Bearer owner):
//   PATCH <preview>/v1/projects/pluggportalen-so-2026/databases/(default)/documents/fragestunder/qa-fp-live/svar/<uid>
// ============================================================================

import { auth, db, isEmulator, teacherUsernameToEmail } from "./_shared.mjs";
import { FieldValue } from "firebase-admin/firestore";
import { rensaSvar, validateFragestund } from "../src/fraga/fraga-modell.js";

if (!isEmulator) {
  console.error("✗ Bara mot emulatorn (sätt FIRESTORE_EMULATOR_HOST och FIREBASE_AUTH_EMULATOR_HOST).");
  process.exit(1);
}

const larare = (await auth.getUserByEmail(teacherUsernameToEmail("qaarskurs4"))).uid;
const ref = (id) => db.doc(`fragestunder/${id}`);
const nu = FieldValue.serverTimestamp();

const LIVE = [
  { typ: "rosta", text: "Vad ska vi göra på fredag?", alternativ: [
    { text: "Titta på film", emoji: "🎬" }, { text: "Spela spel", emoji: "🎲" }, { text: "Leka ute", emoji: "⚽" }, { text: "Pyssla", emoji: "🎨" }] },
  { typ: "onska", text: "Vad vill du lära dig mer om?", exempel: "rymden" },
  { typ: "skala", text: "Hur kändes veckan?", minEtikett: "Inte bra", maxEtikett: "Jättebra", stil: "smileys" },
];
const TYST = [
  { typ: "rosta", text: "Vilken bok ska vi läsa högt?", alternativ: [
    { text: "Bröderna Lejonhjärta", emoji: "🦁" }, { text: "Harry Potter", emoji: "🧙" }, { text: "Pippi", emoji: "🐴" }] },
];

// 18 elever: [fredag, önskningar, veckan]
const SVAR = [
  [0, ["Rymden", "Dinosaurier"], 4], [0, ["rymden!"], 5], [2, ["Vikingarna", "Hajar"], 3], [0, ["Rymden", "Djur i havet"], 4],
  [1, ["Dinosaurier"], 5], [2, ["Vulkaner"], 2], [0, ["Hajar", "rymden"], 4], [1, ["Fotboll", "Vikingarna"], 5],
  [0, ["Hur man bygger robotar"], 3], [3, ["Djur i havet"], 4], [0, ["Rymden"], 5], [2, ["Dinosaurier", "Egypten"], 4],
  [1, ["Vulkaner", "Rymden"], 3], [0, ["Vikingarna"], 4], [2, ["Rita serier"], 5], [0, ["Hajar"], 4],
  [1, ["Rymden", "Svarta hål"], 2], [0, ["Dinosaurier"], 4],
];

function fragestund(titel, fragor, visning) {
  const r = validateFragestund({ classId: "4a", titel, fragor, visning, anonym: true, visaForElever: false });
  if (!r.ok) throw new Error(JSON.stringify(r.fel));
  return { ...r.value, createdBy: larare, skapad: nu, status: "oppen", oppnad: nu };
}

async function svara(fsId, uid, svar) {
  const fs = (await ref(fsId).get()).data();
  await ref(fsId).collection("svar").doc(uid).set({ classId: fs.classId, svar: rensaSvar(svar, fs.fragor), uppdaterad: nu });
}

async function nollstall(fsId, data) {
  await ref(fsId).set(data);
  for (const d of (await ref(fsId).collection("svar").get()).docs) await d.ref.delete();
}

const [cmd, id, ...arg] = process.argv.slice(2);
if (!cmd) {
  await nollstall("qa-fp-live", fragestund("Fredag och veckan", LIVE, "live"));
  for (const [n, [f1, f2, f3]] of SVAR.entries()) {
    await svara("qa-fp-live", `qa-elev-${String(n + 1).padStart(2, "0")}`, { f1: [f1], f2, f3 });
  }
  await nollstall("qa-fp-tyst", fragestund("Högläsning", TYST, "tyst"));
  for (const [n, f1] of [0, 1, 0].entries()) await svara("qa-fp-tyst", `qa-elev-${n + 1}`, { f1: [f1] });
  console.log(`✓ 4A: qa-fp-live (live, ${SVAR.length} svar) + qa-fp-tyst (tyst, 3 svar), båda öppna.`);
} else if (cmd === "svara") {
  const [uid, f1, f2, f3] = arg;
  const tom = (v) => v == null || v === "-";
  await svara(id, uid, {
    f1: tom(f1) ? [] : f1.split(",").map(Number),
    f2: tom(f2) ? [] : f2.split(","),
    f3: tom(f3) ? null : Number(f3),
  });
  console.log(`✓ ${uid} svarade på ${id}`);
} else {
  console.error(`okänt kommando: ${cmd}`);
  process.exit(1);
}
process.exit(0);
