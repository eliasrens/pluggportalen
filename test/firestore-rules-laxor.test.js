// ============================================================================
// Regel-tester: Läxor (#937, epic #936, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md
// §3, §7.1). Testnyckel LX i docs/BEHORIGHETER.md.
// ----------------------------------------------------------------------------
// laxor/{laxaId} och laxor/{laxaId}/elev/{uid}. Riggen: test/helpers/roller-env.js
// – Årskurs 4 (ak4) har 4a/4b, Årskurs 5 (ak5) har 5a; eleverna e4a (4a),
// e4b (4b), e5a (5a). Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, Timestamp,
} from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";
import { seedElever } from "./helpers/rules-env.js";
import { tolkaGlosor } from "../src/laxor/glosor-inklistring.js";
import glosor from "../src/laxor/typer/glosor.js";

let env;
const DAG = 24 * 60 * 60 * 1000;
const ts = (ms) => Timestamp.fromMillis(Date.now() + ms);

before(async () => { env = await createRollerEnv("pluggportalen-rules-test-laxor"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

const TEXT = { id: "b1", typ: "text", text: "Läs sidorna 12–15." };
const pdf = (classId, laxaId, id = "b2") => ({
  id, typ: "pdf", filId: "f1", filnamn: "las.pdf", storlek: 1000, mime: "application/pdf", sokvag: `laxor/${classId}/${laxaId}/f1.pdf`,
});
const laxaDok = (over = {}) => ({
  classId: "4a", createdBy: "ak4", titel: "Läsläxa v. 3", amne: "Svenska", beskrivning: "",
  bilagor: [TEXT], synligFran: ts(-DAG), klarTill: ts(3 * DAG), arkiverad: false, myntPa: true,
  skapad: ts(-DAG), andrad: ts(-DAG), ...over,
});
const bock = (over = {}) => ({ classId: "4a", klar: true, klarNar: serverTimestamp(), uppdaterad: serverTimestamp(), ...over });

// L1 (4a, synlig), Lfram (4a, syns om en dag), Lark (4a, arkiverad),
// Lgammal (4a, synlig, slutdatum passerat), L5 (5a, synlig).
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await seedElever(env, { kompis: ["4a"] });
  await env.seed(async (db) => {
    await setDoc(doc(db, "laxor", "L1"), laxaDok({ bilagor: [TEXT, pdf("4a", "L1")] }));
    await setDoc(doc(db, "laxor", "Lfram"), laxaDok({ synligFran: ts(DAG) }));
    await setDoc(doc(db, "laxor", "Lark"), laxaDok({ arkiverad: true }));
    await setDoc(doc(db, "laxor", "Lgammal"), laxaDok({ synligFran: ts(-10 * DAG), klarTill: ts(-3 * DAG) }));
    await setDoc(doc(db, "laxor", "L5"), laxaDok({ classId: "5a", createdBy: "ak5" }));
    await setDoc(doc(db, "laxor", "L1", "elev", "e4a"), {
      classId: "4a", klar: false, klarNar: null, glosor: { b3: { basta: 80, forsok: 2, senast: ts(-DAG) } },
      bonusar: ["glosor80:b3"], uppdaterad: ts(-DAG),
    });
    await setDoc(doc(db, "laxor", "L5", "elev", "e5a"), { classId: "5a", klar: true, klarNar: ts(-DAG), uppdaterad: ts(-DAG) });
  });
});

const elev = (uid) => env.as(uid);
const bockRef = (db, laxa, uid) => doc(db, "laxor", laxa, "elev", uid);

describe("laxor/{id}: läsa", () => {
  it("eleven läser en synlig läxa i sin klass – även efter slutdatum", async () => {
    await assertSucceeds(getDoc(doc(elev("e4a"), "laxor", "L1")));
    await assertSucceeds(getDoc(doc(elev("e4a"), "laxor", "Lgammal")));
  });
  it("eleven ser inte en läxa före synligFran, inte en arkiverad, inte en annan klass", async () => {
    await assertFails(getDoc(doc(elev("e4a"), "laxor", "Lfram")));
    await assertFails(getDoc(doc(elev("e4a"), "laxor", "Lark")));
    await assertFails(getDoc(doc(elev("e4a"), "laxor", "L5")));
    await assertFails(getDoc(doc(elev("e4b"), "laxor", "L1")));
  });
  it("elevens lyssnare: classId + arkiverad == false + synligFran <= nu", async () => {
    const q = query(collection(elev("e4a"), "laxor"), where("classId", "==", "4a"), where("arkiverad", "==", false),
      where("synligFran", "<=", Timestamp.now()));
    const s = await assertSucceeds(getDocs(q));
    assert.deepEqual(s.docs.map((d) => d.id).sort(), ["L1", "Lgammal"]);
    // Utan synligFran-villkoret kan frågan träffa dolda läxor → nekas. (En gräns i framtiden
    // nekades ensam men släpptes en gång i hela sviten under last – emulatorn bevisar inte
    // alltid olikheten mot request.time, så det fallet testas inte.)
    await assertFails(getDocs(query(collection(elev("e4a"), "laxor"), where("classId", "==", "4a"), where("arkiverad", "==", false))));
    await assertFails(getDocs(query(collection(elev("e4a"), "laxor"), where("classId", "==", "4b"), where("arkiverad", "==", false),
      where("synligFran", "<=", Timestamp.now()))));
  });
  it("läraren läser allt i sina klasser (även dolda och arkiverade) men inte andra klasser", async () => {
    for (const id of ["L1", "Lfram", "Lark"]) await assertSucceeds(getDoc(doc(env.ak4(), "laxor", id)));
    await assertFails(getDoc(doc(env.ak4(), "laxor", "L5")));
    const s = await assertSucceeds(getDocs(query(collection(env.ak4(), "laxor"), where("classId", "in", ["4a", "4b"]))));
    assert.equal(s.size, 4);
    await assertFails(getDocs(collection(env.ak4(), "laxor")));
    await assertSucceeds(getDocs(collection(env.admin(), "laxor")));
    await assertFails(getDoc(doc(env.ak4av(), "laxor", "L1")), "avstängt konto");
  });
});

describe("laxor/{id}: skapa, ändra, radera", () => {
  it("läraren skapar i sin klass med createdBy = sig själv; inte i en annan klass", async () => {
    await assertSucceeds(setDoc(doc(env.ak4(), "laxor", "N1"), laxaDok()));
    await assertSucceeds(setDoc(doc(env.ak4(), "laxor", "N2"), laxaDok({ classId: "4b" })));
    await assertFails(setDoc(doc(env.ak4(), "laxor", "N3"), laxaDok({ classId: "5a" })));
    await assertFails(setDoc(doc(env.ak4(), "laxor", "N4"), laxaDok({ createdBy: "ak5" })));
    await assertSucceeds(setDoc(doc(env.admin(), "laxor", "N5"), laxaDok({ classId: "5a", createdBy: "admin1" })));
    await assertFails(setDoc(doc(env.ak4av(), "laxor", "N6"), laxaDok({ createdBy: "ak4av" })));
  });
  it("D (#940): PDF + en inklistrad gloslista (40 ordpar, egna rubriker) går igenom", async () => {
    const text = Array.from({ length: 40 }, (_, i) => `ord ${i + 1}\tpalabra ${i + 1}`).join("\n");
    const g = glosor.validera({ fran: "Svenska", till: "Spanska", par: tolkaGlosor(text).par });
    assert.equal(g.ok, true);
    await assertSucceeds(setDoc(doc(env.ak4(), "laxor", "G1"), laxaDok({ bilagor: [pdf("4a", "G1", "b1"), { id: "b2", typ: "glosor", ...g.value }] })));
  });
  it("eleven kan aldrig skapa, ändra eller radera en läxa", async () => {
    await assertFails(setDoc(doc(elev("e4a"), "laxor", "N1"), laxaDok({ createdBy: "e4a" })));
    await assertFails(updateDoc(doc(elev("e4a"), "laxor", "L1"), { titel: "Ingen läxa!" }));
    await assertFails(deleteDoc(doc(elev("e4a"), "laxor", "L1")));
  });
  it("fälten: hasOnly, titel 1–80, ämne ≤ 40, beskrivning ≤ 500, typer", async () => {
    const ny = (over, id = "X") => setDoc(doc(env.ak4(), "laxor", id), laxaDok(over));
    await assertFails(ny({ okand: 1 }));
    await assertFails(ny({ titel: "" }));
    await assertSucceeds(ny({ titel: "x".repeat(80) }));
    await assertFails(ny({ titel: "x".repeat(81) }));
    await assertSucceeds(ny({ amne: null }));
    await assertFails(ny({ amne: "x".repeat(41) }));
    await assertSucceeds(ny({ beskrivning: "x".repeat(500) }));
    await assertFails(ny({ beskrivning: "x".repeat(501) }));
    await assertFails(ny({ klarTill: "fredag" }));
    await assertFails(ny({ arkiverad: "nej" }));
    await assertFails(ny({ myntPa: 1 }));
    const utanMynt = laxaDok();
    delete utanMynt.myntPa;
    await assertFails(setDoc(doc(env.ak4(), "laxor", "X"), utanMynt), "myntPa krävs");
  });
  it("bilagor 1–6 med id och känd typ", async () => {
    const ny = (bilagor, id = "X") => setDoc(doc(env.ak4(), "laxor", id), laxaDok({ bilagor }));
    const n = (k) => Array.from({ length: k }, (_, i) => ({ ...TEXT, id: `b${i}` }));
    await assertFails(ny([]));
    await assertSucceeds(ny(n(6)));
    await assertFails(ny(n(7)));
    await assertFails(ny([{ ...TEXT, typ: "video" }]));
    await assertFails(ny([{ ...TEXT, id: "har punkt." }]));
    await assertFails(ny([TEXT, "text"]));
    await assertFails(ny(n(5).concat([{ typ: "text", text: "utan id" }])), "sjätte bilagan prövas också");
  });
  it("en pdf-bilaga pekar bara på en fil i läxans egen mapp", async () => {
    await assertSucceeds(setDoc(doc(env.ak4(), "laxor", "P1"), laxaDok({ bilagor: [pdf("4a", "P1")] })));
    await assertFails(setDoc(doc(env.ak4(), "laxor", "P2"), laxaDok({ bilagor: [pdf("4a", "L1")] })), "annan läxas fil");
    await assertFails(setDoc(doc(env.ak4(), "laxor", "P3"), laxaDok({ bilagor: [pdf("5a", "P3")] })), "annan klass fil");
    await assertFails(setDoc(doc(env.ak4(), "laxor", "P4"), laxaDok({ bilagor: [{ ...pdf("4a", "P4"), sokvag: "laxor/4a/P4/x/f.pdf" }] })));
    await assertFails(setDoc(doc(env.ak4(), "laxor", "P5"), laxaDok({ bilagor: [{ ...pdf("4a", "P5"), sokvag: null }] })));
  });
  it("ändra: classId och createdBy byts aldrig; arkivera går", async () => {
    await assertSucceeds(updateDoc(doc(env.ak4(), "laxor", "L1"), { titel: "Läsläxa v. 4", andrad: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(env.ak4(), "laxor", "L1"), { arkiverad: true }));
    await assertFails(updateDoc(doc(env.ak4(), "laxor", "L1"), { classId: "4b" }));
    await assertFails(updateDoc(doc(env.ak4(), "laxor", "L1"), { createdBy: "ak5" }));
    await assertFails(updateDoc(doc(env.ak5(), "laxor", "L1"), { titel: "Min nu" }));
    await assertSucceeds(updateDoc(doc(env.admin(), "laxor", "L5"), { titel: "Admins ändring" }));
  });
  it("radera: läraren med klassen", async () => {
    await assertFails(deleteDoc(doc(env.ak5(), "laxor", "L1")));
    await assertSucceeds(deleteDoc(doc(env.ak4(), "laxor", "L1")));
    await assertSucceeds(deleteDoc(doc(env.admin(), "laxor", "L5")));
  });
});

describe("laxor/{id}/elev/{uid}: bocken", () => {
  it("läsa: eleven själv och läraren med klassen – aldrig klasskamrater eller andra lärare", async () => {
    await assertSucceeds(getDoc(bockRef(elev("e4a"), "L1", "e4a")));
    await assertSucceeds(getDoc(bockRef(elev("e4a"), "Lgammal", "e4a")), "eget, inte skapat än");
    await assertSucceeds(getDoc(bockRef(env.ak4(), "L1", "e4a")));
    await assertSucceeds(getDocs(collection(env.ak4(), "laxor", "L1", "elev")), "18 av 24 klara");
    await assertFails(getDoc(bockRef(env.ak5(), "L1", "e4a")));
    await assertFails(getDoc(bockRef(env.as("kompis", {}), "L1", "e4a")));
    await assertFails(getDocs(collection(elev("e4a"), "laxor", "L1", "elev")));
  });
  it("eleven bockar av sin egen synliga läxa – även efter slutdatum", async () => {
    await assertSucceeds(updateDoc(bockRef(elev("e4a"), "L1", "e4a"), { klar: true, klarNar: serverTimestamp(), uppdaterad: serverTimestamp() }));
    await assertSucceeds(setDoc(bockRef(elev("e4a"), "Lgammal", "e4a"), bock()));
  });
  it("inte före synligFran, inte arkiverad, inte en annan klass, inte någon annans bock", async () => {
    await assertFails(setDoc(bockRef(elev("e4a"), "Lfram", "e4a"), bock()));
    await assertFails(setDoc(bockRef(elev("e4a"), "Lark", "e4a"), bock()));
    await assertFails(setDoc(bockRef(elev("e4a"), "L5", "e4a"), bock({ classId: "5a" })));
    await assertFails(setDoc(bockRef(elev("e4b"), "L1", "e4b"), bock()));
    await assertFails(setDoc(bockRef(elev("e4a"), "L1", "e4b"), bock()));
    await assertFails(setDoc(bockRef(elev("e4a"), "Saknas", "e4a"), bock()));
  });
  it("läraren skriver aldrig i bocken, men raderar den (med läxan)", async () => {
    await assertFails(setDoc(bockRef(env.ak4(), "L1", "e4b"), bock()));
    await assertFails(updateDoc(bockRef(env.admin(), "L1", "e4a"), { klar: true, uppdaterad: serverTimestamp() }));
    await assertFails(deleteDoc(bockRef(env.ak5(), "L1", "e4a")));
    await assertFails(deleteDoc(bockRef(elev("e4a"), "L1", "e4a")));
    await assertSucceeds(deleteDoc(bockRef(env.ak4(), "L1", "e4a")));
  });
  it("radera går även när läxan redan är borta (classId i bocken)", async () => {
    await env.seed((db) => deleteDoc(doc(db, "laxor", "L5")));
    await assertSucceeds(deleteDoc(bockRef(env.ak5(), "L5", "e5a")));
  });
  it("fälten: hasOnly, classId = läxans, uppdaterad = serverns tid, glosor/tabell ≤ 6", async () => {
    const ny = (over) => setDoc(bockRef(elev("e4a"), "Lgammal", "e4a"), bock(over));
    await assertFails(ny({ mynt: 100 }));
    await assertFails(ny({ classId: "4b" }));
    await assertFails(ny({ uppdaterad: ts(-DAG) }));
    await assertFails(ny({ klar: "ja" }));
    await assertFails(ny({ klarNar: "igår" }));
    await assertSucceeds(ny({ klar: false, klarNar: null }));
    const sex = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`b${i}`, { basta: 100, forsok: 1, senast: ts(0) }]));
    await assertSucceeds(ny({ glosor: sex, tabell: sex }));
    await assertFails(ny({ glosor: { ...sex, b6: { basta: 1 } } }));
    await assertFails(ny({ tabell: { ...sex, b6: { basta: 1 } } }));
    await assertFails(ny({ glosor: ["b1"] }));
  });
  it("bonusar får bara växa: aldrig tas bort, aldrig dubbleras", async () => {
    const ref = bockRef(elev("e4a"), "L1", "e4a");
    const upd = (bonusar) => updateDoc(ref, { bonusar, uppdaterad: serverTimestamp() });
    await assertSucceeds(upd(["glosor80:b3", "glosor100:b3"]));
    await assertFails(upd(["glosor100:b3"]), "glosor80 togs bort");
    await assertFails(upd([]), "allt togs bort");
    await assertFails(upd(["glosor80:b3", "glosor100:b3", "glosor100:b3"]), "dubblett");
    await assertSucceeds(updateDoc(ref, { bonusar: arrayUnion("tabellmal:b4"), uppdaterad: serverTimestamp() }));
    await assertFails(updateDoc(ref, { klar: true, bonusar: null, uppdaterad: serverTimestamp() }));
    const s = await getDoc(ref);
    assert.deepEqual(s.data().bonusar, ["glosor80:b3", "glosor100:b3", "tabellmal:b4"]);
    // Att ta bort fältet helt = att ta bort bonusarna.
    await assertFails(setDoc(ref, bock({ classId: "4a", klar: true })));
    // Ny bock: högst 18, inga dubbletter.
    const ny = (bonusar) => setDoc(bockRef(elev("e4a"), "Lgammal", "e4a"), bock({ bonusar }));
    await assertFails(ny(["glosor80:b1", "glosor80:b1"]));
    await assertFails(ny(Array.from({ length: 19 }, (_, i) => `tabellmal:b${i}`)));
    await assertSucceeds(ny(Array.from({ length: 18 }, (_, i) => `tabellmal:b${i}`)));
  });
});
