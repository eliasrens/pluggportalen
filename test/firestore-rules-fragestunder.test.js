// ============================================================================
// Regel-tester: Fråga klassen (#930, epic #929, spec
// docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md §4, testnyckel FK).
// ----------------------------------------------------------------------------
// fragestunder/{fsId} och fragestunder/{fsId}/svar/{elevUid}. Riggen:
// test/helpers/roller-env.js – Årskurs 4 (ak4) har 4a/4b, Årskurs 5 (ak5) har
// 5a; eleverna e4a (4a), e4b (4b), e5a (5a) + klasskamraten e4a2 (4a, här).
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  arrayUnion, collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where,
  writeBatch, Timestamp,
} from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
before(async () => { env = await createRollerEnv("pluggportalen-rules-test-fragestunder"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

const FRAGOR = [
  { id: "f1", typ: "rosta", text: "Vad ska vi göra på fredag?", alternativ: [{ text: "Film", emoji: "🎬" }, { text: "Rast" }], flera: false },
  { id: "f2", typ: "onska", text: "Vad vill du lära dig mer om?", exempel: "Rymden" },
  { id: "f3", typ: "skala", text: "Hur kändes lektionen?", minEtikett: "Inte alls", maxEtikett: "Jättebra", stil: "stjarnor" },
];
const fsDok = (over = {}) => ({
  classId: "4a", createdBy: "ak4", titel: "Fredagsaktivitet", fragor: FRAGOR, visning: "live", anonym: true,
  visaForElever: false, status: "oppen", ...over,
});
const svarDok = (over = {}) => ({
  classId: "4a", svar: { f1: [0], f2: ["Film!"], f3: 4 }, uppdaterad: serverTimestamp(), ...over,
});

// fs-oppen, fs-forb, fs-stangd (4a), fs-5a (5a, öppen) – med svar på plats.
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "students", "e4a2"), { namn: "e4a2", username: "e4a2", classIds: ["4a"] });
    await updateDoc(doc(db, "classes", "4a"), { studentIds: arrayUnion("e4a2") });
    await setDoc(doc(db, "fragestunder", "fs-oppen"), fsDok());
    await setDoc(doc(db, "fragestunder", "fs-forb"), fsDok({ status: "forberedd" }));
    await setDoc(doc(db, "fragestunder", "fs-stangd"), fsDok({ status: "stangd", visaForElever: true }));
    await setDoc(doc(db, "fragestunder", "fs-5a"), fsDok({ classId: "5a", createdBy: "ak5" }));
    const gammalt = Timestamp.fromMillis(Date.now() - 60000);
    await setDoc(doc(db, "fragestunder", "fs-oppen", "svar", "e4a"), svarDok({ uppdaterad: gammalt }));
    await setDoc(doc(db, "fragestunder", "fs-oppen", "svar", "e4a2"), svarDok({ svar: { f1: [1] }, uppdaterad: gammalt }));
    await setDoc(doc(db, "fragestunder", "fs-stangd", "svar", "e4a"), svarDok({ uppdaterad: gammalt }));
    await setDoc(doc(db, "fragestunder", "fs-5a", "svar", "e5a"), svarDok({ classId: "5a", uppdaterad: gammalt }));
  });
});

const elev = (uid) => env.as(uid);
const fsRef = (db, id) => doc(db, "fragestunder", id);
const svarRef = (db, fs, uid) => doc(db, "fragestunder", fs, "svar", uid);

describe("fragestunder/{fsId}: läsa", () => {
  it("eleven läser en öppen och en stängd frågestund i sin klass", async () => {
    await assertSucceeds(getDoc(fsRef(elev("e4a"), "fs-oppen")));
    await assertSucceeds(getDoc(fsRef(elev("e4a"), "fs-stangd")));
  });
  it("en förberedd frågestund syns aldrig för eleven", async () => {
    await assertFails(getDoc(fsRef(elev("e4a"), "fs-forb")));
  });
  it("elev i en annan klass nekas läsa", async () => {
    await assertFails(getDoc(fsRef(elev("e4b"), "fs-oppen")));
    await assertFails(getDoc(fsRef(elev("e5a"), "fs-oppen")));
    await assertFails(getDoc(fsRef(elev("e4a"), "fs-5a")));
  });
  it("elevens menylyssnare: where classId in [...] + status == oppen", async () => {
    const q = query(collection(elev("e4a"), "fragestunder"), where("classId", "in", ["4a"]), where("status", "==", "oppen"));
    const s = await assertSucceeds(getDocs(q));
    assert.deepEqual(s.docs.map((d) => d.id), ["fs-oppen"]);
    await assertFails(getDocs(query(collection(elev("e4a"), "fragestunder"), where("classId", "==", "4a"))));
    await assertFails(getDocs(query(collection(elev("e4a"), "fragestunder"), where("classId", "in", ["4a", "5a"]), where("status", "==", "oppen"))));
  });
  it("läraren med klassen läser allt (även förberett); årskurskonto utan klassen nekas", async () => {
    await assertSucceeds(getDoc(fsRef(env.ak4(), "fs-forb")));
    await assertSucceeds(getDoc(fsRef(env.admin(), "fs-5a")));
    await assertFails(getDoc(fsRef(env.ak5(), "fs-oppen")));
    await assertFails(getDoc(fsRef(env.ak4av(), "fs-oppen")));
    const s = await assertSucceeds(getDocs(query(collection(env.ak4(), "fragestunder"), where("classId", "in", ["4a", "4b"]))));
    assert.equal(s.size, 3);
    await assertFails(getDocs(collection(env.ak4(), "fragestunder")));
  });
});

describe("fragestunder/{fsId}: skapa", () => {
  it("läraren skapar förberedd eller öppen i sin klass – aldrig stängd", async () => {
    await assertSucceeds(setDoc(fsRef(env.ak4(), "n1"), { ...fsDok({ status: "forberedd" }), skapad: serverTimestamp() }));
    await assertSucceeds(setDoc(fsRef(env.ak4(), "n2"), { ...fsDok(), skapad: serverTimestamp(), oppnad: serverTimestamp() }));
    await assertFails(setDoc(fsRef(env.ak4(), "n3"), fsDok({ status: "stangd" })));
  });
  it("createdBy = sig själv; inte i en annan klass; årskurskonto utan klassen och elever nekas", async () => {
    await assertFails(setDoc(fsRef(env.ak4(), "n4"), fsDok({ createdBy: "ak5" })));
    await assertFails(setDoc(fsRef(env.ak4(), "n5"), fsDok({ classId: "5a" })));
    await assertFails(setDoc(fsRef(env.ak5(), "n6"), fsDok({ createdBy: "ak5" })));
    await assertFails(setDoc(fsRef(elev("e4a"), "n7"), fsDok({ createdBy: "e4a" })));
    await assertSucceeds(setDoc(fsRef(env.admin(), "n8"), fsDok({ classId: "6a", createdBy: "admin1" })));
  });
  it("fälten valideras: titel 1–80, 1–10 frågor, visning, bool-fälten, inga okända fält", async () => {
    const ak4 = env.ak4();
    await assertSucceeds(setDoc(fsRef(ak4, "v0"), fsDok({ titel: "x".repeat(80), fragor: Array(10).fill(FRAGOR[0]) })));
    await assertFails(setDoc(fsRef(ak4, "v1"), fsDok({ titel: "" })));
    await assertFails(setDoc(fsRef(ak4, "v2"), fsDok({ titel: "x".repeat(81) })));
    await assertFails(setDoc(fsRef(ak4, "v3"), fsDok({ fragor: [] })));
    await assertFails(setDoc(fsRef(ak4, "v4"), fsDok({ fragor: Array(11).fill(FRAGOR[0]) })));
    await assertFails(setDoc(fsRef(ak4, "v5"), fsDok({ visning: "hemlig" })));
    await assertFails(setDoc(fsRef(ak4, "v6"), fsDok({ anonym: "ja" })));
    await assertFails(setDoc(fsRef(ak4, "v7"), fsDok({ visaForElever: 1 })));
    await assertFails(setDoc(fsRef(ak4, "v8"), fsDok({ okant: true })));
    const { anonym, ...utan } = fsDok();
    await assertFails(setDoc(fsRef(ak4, "v9"), utan), "anonym saknas");
  });
});

describe("fragestunder/{fsId}: ändra, statusflöde, radera", () => {
  it("forberedd → oppen → stangd → oppen; aldrig tillbaka till förberedd, aldrig förberedd → stängd", async () => {
    const ref = fsRef(env.ak4(), "fs-forb");
    await assertFails(updateDoc(ref, { status: "stangd" }));
    await assertSucceeds(updateDoc(ref, { status: "oppen", oppnad: serverTimestamp() }));
    await assertFails(updateDoc(ref, { status: "forberedd" }));
    await assertSucceeds(updateDoc(ref, { status: "stangd", stangd: serverTimestamp() }));
    await assertSucceeds(updateDoc(ref, { status: "oppen", stangd: deleteField() }));
    await assertFails(updateDoc(ref, { status: "avslutad" }));
  });
  it("frågorna får ändras när frågestunden är förberedd – inte efter att den öppnats", async () => {
    const ny = [{ ...FRAGOR[0], alternativ: [{ text: "Bad" }, { text: "Rast" }] }];
    await assertSucceeds(updateDoc(fsRef(env.ak4(), "fs-forb"), { fragor: ny, titel: "Ny titel" }));
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-oppen"), { fragor: ny }));
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-stangd"), { fragor: ny }));
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-stangd"), { fragor: ny, status: "oppen" }), "inte heller när den öppnas igen");
    await assertSucceeds(updateDoc(fsRef(env.ak4(), "fs-oppen"), { anonym: false, visning: "tyst", titel: "Bytt titel" }));
  });
  it("classId och createdBy ändras aldrig", async () => {
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-oppen"), { classId: "4b" }));
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-oppen"), { createdBy: "ak5" }));
    await assertFails(updateDoc(fsRef(env.admin(), "fs-oppen"), { classId: "5a" }));
  });
  it("årskurskonto utan klassen och elever kan inte ändra eller radera", async () => {
    await assertFails(updateDoc(fsRef(env.ak5(), "fs-oppen"), { status: "stangd" }));
    await assertFails(updateDoc(fsRef(elev("e4a"), "fs-oppen"), { status: "stangd" }));
    await assertFails(deleteDoc(fsRef(env.ak5(), "fs-oppen")));
    await assertFails(deleteDoc(fsRef(elev("e4a"), "fs-oppen")));
  });
  it("resultat (för eleverna) bara i en stängd frågestund med visaForElever", async () => {
    const resultat = { antalSvar: 1, fragor: { f3: { antal: 1, fordelning: [0, 0, 0, 1, 0], medel: 4 } } };
    await assertSucceeds(updateDoc(fsRef(env.ak4(), "fs-stangd"), { resultat }));
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-oppen"), { resultat }), "öppen");
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-stangd"), { visaForElever: false }), "resultat kvar utan visaForElever");
    await assertSucceeds(updateDoc(fsRef(env.ak4(), "fs-stangd"), { visaForElever: false, resultat: deleteField() }));
    await assertFails(updateDoc(fsRef(env.ak4(), "fs-stangd"), { status: "oppen", visaForElever: true, resultat }), "öppna igen kräver att resultatet tas bort");
  });
  it("läraren raderar med en klientbatch: alla svar + frågestunden", async () => {
    const db = env.ak4();
    const batch = writeBatch(db);
    batch.delete(svarRef(db, "fs-oppen", "e4a"));
    batch.delete(svarRef(db, "fs-oppen", "e4a2"));
    batch.delete(fsRef(db, "fs-oppen"));
    await assertSucceeds(batch.commit());
  });
});

describe("fragestunder/{fsId}/svar/{elevUid}: läsa", () => {
  it("eleven läser sitt eget svar", async () => {
    await assertSucceeds(getDoc(svarRef(elev("e4a"), "fs-oppen", "e4a")));
    await assertSucceeds(getDoc(svarRef(elev("e4a"), "fs-forb", "e4a")), "inget svar än: tomt svar");
  });
  it("klasskamrater läser aldrig varandras svar", async () => {
    await assertFails(getDoc(svarRef(elev("e4a2"), "fs-oppen", "e4a")));
    await assertFails(getDocs(collection(elev("e4a"), "fragestunder", "fs-oppen", "svar")));
    await assertFails(getDoc(svarRef(elev("e4b"), "fs-oppen", "e4a")));
  });
  it("läraren med klassen läser alla svar (lyssnaren); årskurskonto utan klassen nekas", async () => {
    const s = await assertSucceeds(getDocs(collection(env.ak4(), "fragestunder", "fs-oppen", "svar")));
    assert.equal(s.size, 2);
    await assertFails(getDocs(collection(env.ak5(), "fragestunder", "fs-oppen", "svar")));
    await assertFails(getDoc(svarRef(env.ak5(), "fs-oppen", "e4a")));
  });
});

describe("fragestunder/{fsId}/svar/{elevUid}: svara", () => {
  it("eleven i klassen svarar på en öppen frågestund och kan ändra sig", async () => {
    await assertSucceeds(setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), svarDok({ svar: { f1: [1] } })));
    await assertSucceeds(setDoc(svarRef(elev("e4a2"), "fs-oppen", "e4a2"), svarDok({ svar: { f1: [], f2: [], f3: null } })));
    await env.seed((db) => deleteDoc(svarRef(db, "fs-oppen", "e4a2")));
    await assertSucceeds(setDoc(svarRef(elev("e4a2"), "fs-oppen", "e4a2"), svarDok({ svar: {} })), "skapa med tomt svar");
  });
  it("elev i en annan klass nekas svara", async () => {
    await assertFails(setDoc(svarRef(elev("e4b"), "fs-oppen", "e4b"), svarDok()));
    await assertFails(setDoc(svarRef(elev("e4b"), "fs-oppen", "e4b"), svarDok({ classId: "4b" })));
    await assertFails(setDoc(svarRef(elev("e5a"), "fs-oppen", "e5a"), svarDok({ classId: "5a" })));
  });
  it("eleven kan inte svara på en förberedd eller stängd frågestund", async () => {
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-forb", "e4a"), svarDok()));
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-stangd", "e4a"), svarDok({ svar: { f1: [1] } })));
    await assertFails(updateDoc(svarRef(elev("e4a"), "fs-stangd", "e4a"), { svar: { f1: [1] }, uppdaterad: serverTimestamp() }));
  });
  it("eleven kan inte byta classId", async () => {
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), svarDok({ classId: "4b" })));
    await assertFails(updateDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), { classId: "5a", uppdaterad: serverTimestamp() }));
  });
  it("bara sitt eget svar; läraren skriver inte elevens svar", async () => {
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a2"), svarDok()));
    await assertFails(setDoc(svarRef(env.ak4(), "fs-oppen", "e4a"), svarDok()));
    await assertFails(setDoc(svarRef(env.admin(), "fs-oppen", "e4a"), svarDok()));
  });
  it("uppdaterad = serverns tid, bara fälten classId/svar/uppdaterad", async () => {
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), svarDok({ uppdaterad: Timestamp.now() })));
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), svarDok({ namn: "Elev" })));
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), { classId: "4a", uppdaterad: serverTimestamp() }), "svar saknas");
    await assertFails(setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), svarDok({ svar: "film" })), "svar är ingen map");
  });
  it("för stort svar nekas: fler än 10 frågor, okänd nyckel, för långa eller för många värden", async () => {
    const skriv = (svar) => setDoc(svarRef(elev("e4a"), "fs-oppen", "e4a"), svarDok({ svar }));
    const alla = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`f${i + 1}`, 3]));
    await assertSucceeds(skriv(alla));
    await assertFails(skriv({ ...alla, f11: 3 }), "11 nycklar");
    await assertFails(skriv({ x: [0] }), "okänd nyckel");
    await assertSucceeds(skriv({ f2: ["a".repeat(200), "b", "c"] }));
    await assertFails(skriv({ f2: ["a".repeat(201)] }), "för lång önskan");
    await assertFails(skriv({ f2: ["a", "b", "c", "d"] }), "fyra önskningar");
    await assertFails(skriv({ f1: [0, 1, 2, 3, 4, 5, 6, 7, 0] }), "nio röster");
    await assertFails(skriv({ f1: [8] }), "index utanför 0–7");
    await assertFails(skriv({ f3: 6 }), "skala 6");
    await assertFails(skriv({ f3: "x".repeat(5000) }), "en lång text som skalvärde");
    await assertFails(skriv({ f1: { a: "x".repeat(100) } }), "en map");
  });
  it("radera svar: läraren med klassen, inte eleven eller årskurskonto utan klassen", async () => {
    await assertFails(deleteDoc(svarRef(elev("e4a"), "fs-oppen", "e4a")));
    await assertFails(deleteDoc(svarRef(env.ak5(), "fs-oppen", "e4a")));
    await assertSucceeds(deleteDoc(svarRef(env.ak4(), "fs-oppen", "e4a")));
  });
});
