// ============================================================================
// QA-seed och styrning för Fråga klassen – resultatvyn (#933) – BARA mot emulatorn.
// Körs efter admin/qa-larkonton-seed.mjs + qa-larkonton-roller-seed.mjs
// (klasserna 4A/4B, qaarskurs4, eleverna 4a01–4a04 = Alva, Bilal, Cleo, Dante; lilla123).
//
//   node admin/qa-fraga-933-seed.mjs                 seed i 4A, båda ÖPPNA med 2 elevsvar:
//                                                    qa-fs-anon (anonym) + qa-fs-namn (med namn)
//   node admin/qa-fraga-933-seed.mjs svara <id> <elev> <f1> <f2> <f3>
//                                                    skriv/ändra elevens svar (som elevens sparning)
//       t.ex. svara qa-fs-namn 4a03 2 "Rymden,Dinosaurier" 5   (f1 = index, f2 = önskningar med komma, f3 = 1–5, "-" = tomt)
//   node admin/qa-fraga-933-seed.mjs radera <id> <elev>   ta bort elevens svarsdokument
//   node admin/qa-fraga-933-seed.mjs stang <id> | oppna <id>
// ============================================================================

import { auth, db, isEmulator, teacherUsernameToEmail, usernameToEmail } from "./_shared.mjs";
import { FieldValue } from "firebase-admin/firestore";
import { rensaSvar, validateFragestund } from "../src/fraga/fraga-modell.js";

if (!isEmulator) {
  console.error("✗ Bara mot emulatorn (sätt FIRESTORE_EMULATOR_HOST och FIREBASE_AUTH_EMULATOR_HOST).");
  process.exit(1);
}

const larare = (await auth.getUserByEmail(teacherUsernameToEmail("qaarskurs4"))).uid;
const ref = (id) => db.doc(`fragestunder/${id}`);
const elevUid = async (username) => (await auth.getUserByEmail(usernameToEmail(username))).uid;
const nu = FieldValue.serverTimestamp();

const FRAGOR = [
  { typ: "rosta", text: "Vad ska vi göra på fredag?", flera: true, alternativ: [
    { text: "Titta på film", emoji: "🎬" }, { text: "Lek ute, i skogen", emoji: "⚽" }, { text: "Pyssla", emoji: "✂️" }] },
  { typ: "onska", text: "Vad vill du lära dig mer om?", exempel: "rymden" },
  { typ: "skala", text: "Hur kändes veckan?", minEtikett: "Inte alls bra", maxEtikett: "Jättebra", stil: "smileys" },
];

function fragestund(titel, anonym) {
  const r = validateFragestund({ classId: "4a", titel, fragor: FRAGOR, visning: "live", anonym, visaForElever: false });
  if (!r.ok) throw new Error(JSON.stringify(r.fel));
  return { ...r.value, createdBy: larare, skapad: nu, status: "oppen", oppnad: nu };
}

async function svara(fsId, elev, svar) {
  const fs = (await ref(fsId).get()).data();
  await ref(fsId).collection("svar").doc(await elevUid(elev)).set({
    classId: fs.classId, svar: rensaSvar(svar, fs.fragor), uppdaterad: nu,
  });
}

const [cmd, id, ...arg] = process.argv.slice(2);
if (!cmd) {
  for (const [fsId, titel, anonym] of [["qa-fs-anon", "Fredag (anonym)", true], ["qa-fs-namn", "Fredag (med namn)", false]]) {
    await ref(fsId).set(fragestund(titel, anonym));
    for (const d of (await ref(fsId).collection("svar").get()).docs) await d.ref.delete();
    await svara(fsId, "4a01", { f1: [0], f2: ["Rymden", 'Säg "hej", tack'], f3: 4 });
    await svara(fsId, "4a02", { f1: [0, 1], f2: ["rymden!"], f3: 5 });
  }
  console.log("✓ 4A: qa-fs-anon (anonym) + qa-fs-namn (med namn), öppna, svar från 4a01 (Alva) och 4a02 (Bilal).");
} else if (cmd === "svara") {
  const [elev, f1, f2, f3] = arg;
  const tom = (v) => v == null || v === "-";
  await svara(id, elev, {
    f1: tom(f1) ? [] : f1.split(",").map(Number),
    f2: tom(f2) ? [] : f2.split(","),
    f3: tom(f3) ? null : Number(f3),
  });
  console.log(`✓ ${elev} svarade på ${id}`);
} else if (cmd === "radera") {
  await ref(id).collection("svar").doc(await elevUid(arg[0])).delete();
  console.log(`✓ ${arg[0]}s svar på ${id} borta`);
} else if (cmd === "stang") {
  await ref(id).update({ status: "stangd", stangd: nu });
  console.log(`✓ ${id} stängd`);
} else if (cmd === "oppna") {
  await ref(id).update({ status: "oppen", oppnad: nu, stangd: FieldValue.delete(), resultat: FieldValue.delete() });
  console.log(`✓ ${id} öppen`);
} else {
  console.error(`okänt kommando: ${cmd}`);
  process.exit(1);
}
process.exit(0);
