// ============================================================================
// Regel-tester: Pluggmynt för läxträningen (#944, epic #936, spec
// docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.4, §7.1). Testnyckel LX.
//   • källan "laxa" i dagskvittot myntDag: 80 per gång, 300 per dag, ingen XP
//   • bonusar i bocken: bara formen glosor80/glosor100/tabellmal:<bilagaId>,
//     bara växa, inga dubbletter, ≤ 18, ny bonus bara med myntPa
//   • data-mynt.js tjanaMyntMed med medDok (bonusen + mynten i SAMMA
//     transaktion): en gång; arkiverad läxa eller myntPa av → hela
//     transaktionen nekas, saldot orört
// Riggen: test/helpers/roller-env.js (e4a i 4a, 100 mynt). Körs av
// `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import {
  arrayUnion, doc, getDoc, runTransaction, serverTimestamp, setDoc, updateDoc, writeBatch, Timestamp,
} from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { MYNT_DAG_KVITTON, PER_DAG, PER_GANG, myntDag, planTjana } from "../src/mynt-dag.js";
import { bonusBelopp, bonusFalt } from "../src/laxor/laxor-mynt.js";

let env;
const DAG = 24 * 60 * 60 * 1000;
const IDAG = myntDag(Date.now());
const ts = (ms) => Timestamp.fromMillis(Date.now() + ms);

before(async () => { env = await createRollerEnv("pluggportalen-rules-test-laxor-mynt"); });
after(async () => { if (env) await env.testEnv.cleanup(); });

const laxaDok = (over = {}) => ({
  classId: "4a", createdBy: "ak4", titel: "Glosor v. 51", amne: "Engelska", beskrivning: "",
  bilagor: [{ id: "b1", typ: "glosor", fran: "Svenska", till: "Engelska", par: [{ a: "hund", b: "dog" }, { a: "katt", b: "cat" }] }],
  synligFran: ts(-DAG), klarTill: ts(3 * DAG), arkiverad: false, myntPa: true, skapad: ts(-DAG), andrad: ts(-DAG), ...over,
});

// L1 synlig med mynt, Lav synlig utan mynt (myntPa false), Lark arkiverad.
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "laxor", "L1"), laxaDok());
    await setDoc(doc(db, "laxor", "Lav"), laxaDok({ myntPa: false }));
    await setDoc(doc(db, "laxor", "Lark"), laxaDok({ arkiverad: true }));
    await setDoc(doc(db, "laxor", "L1", "elev", "e4a"), { classId: "4a", klar: false, bonusar: ["glosor80:b1"], uppdaterad: ts(-DAG) });
    await setDoc(doc(db, "laxor", "Lav", "elev", "e4a"), { classId: "4a", klar: false, bonusar: ["glosor80:b1"], uppdaterad: ts(-DAG) });
  });
});

const elev = () => env.as("e4a");
async function las(...path) {
  let out;
  await env.seed(async (db) => {
    const s = await getDoc(doc(db, ...path));
    out = s.exists() ? s.data() : null;
  });
  return out;
}

/** Intjäning som batch med den riktiga planen; `kv`/`sd` skriver över för fuskförsöken. */
async function tjana(mynt, { xp = 0, kv = {}, sd = {} } = {}) {
  const db = elev();
  const p = planTjana({ kalla: "laxa", mynt, xp, sd: await las("studentData", "e4a"), kvitto: await las("studentData", "e4a", MYNT_DAG_KVITTON, IDAG) });
  const b = writeBatch(db);
  b.set(doc(db, "studentData", "e4a", MYNT_DAG_KVITTON, IDAG),
    { ...(p.kvitto || { kalla: "laxa", senastMynt: 0, senastXp: 0 }), dag: IDAG, lastAt: serverTimestamp(), ...kv }, { merge: true });
  b.update(doc(db, "studentData", "e4a"), { ...(p.sd || {}), ...sd });
  return b.commit();
}

describe("myntDag: källan laxa", () => {
  it("80 per gång går, och dagen fylls till 300", async () => {
    await assertSucceeds(tjana(PER_GANG.laxa));
    await assertSucceeds(tjana(PER_GANG.laxa));
    await assertSucceeds(tjana(PER_GANG.laxa));
    await assertSucceeds(tjana(60));
    const k = await las("studentData", "e4a", MYNT_DAG_KVITTON, IDAG);
    assert.deepEqual([k.laxa, k.kalla, (await las("studentData", "e4a")).coins], [PER_DAG.laxa, "laxa", 100 + PER_DAG.laxa]);
  });
  it("över taket per gång eller per dag nekas", async () => {
    await assertFails(tjana(80, { kv: { senastMynt: 81, laxa: 81 }, sd: { coins: 181 } }));
    await env.seed((db) => setDoc(doc(db, "studentData", "e4a", MYNT_DAG_KVITTON, IDAG),
      { dag: IDAG, kalla: "laxa", laxa: PER_DAG.laxa - 5, senastMynt: 5, senastXp: 0, lastAt: Timestamp.now() }));
    await assertFails(tjana(5, { kv: { senastMynt: 6, laxa: PER_DAG.laxa + 1 }, sd: { coins: 106 } }));
    await assertSucceeds(tjana(5));
  });
  it("XP från läxor nekas", async () => {
    await assertFails(tjana(10, { kv: { senastXp: 5, xp: 5 }, sd: { xp: 5 } }));
  });
});

describe("bonusar i bocken: formen", () => {
  const upd = (laxaId, bonusar) => updateDoc(doc(elev(), "laxor", laxaId, "elev", "e4a"), { bonusar, uppdaterad: serverTimestamp() });
  it("de tre bonustyperna med ett bilage-id går", async () => {
    await assertSucceeds(upd("L1", ["glosor80:b1", "glosor100:b1"]));
    await assertSucceeds(updateDoc(doc(elev(), "laxor", "L1", "elev", "e4a"), { bonusar: arrayUnion("tabellmal:b-2_X"), uppdaterad: serverTimestamp() }));
  });
  it("fel form nekas: okänd typ, utan id, tal, map, komma, för långt id", async () => {
    for (const fel of ["tabell:b4", "glosor80:", "glosor90:b1", "glosor80:b1:x", "glosor80:b 1", "glosor80:b1,glosor100:b1", `glosor80:${"x".repeat(41)}`]) {
      await assertFails(upd("L1", ["glosor80:b1", fel]), fel);
    }
    await assertFails(upd("L1", ["glosor80:b1", 7]));
    await assertFails(upd("L1", ["glosor80:b1", { typ: "glosor100" }]));
  });
  it("myntPa av: ingen ny bonus, men bocken går att skriva som förut", async () => {
    await assertFails(upd("Lav", ["glosor80:b1", "glosor100:b1"]));
    await assertSucceeds(updateDoc(doc(elev(), "laxor", "Lav", "elev", "e4a"), { klar: true, uppdaterad: serverTimestamp() }));
  });
});

describe("data-mynt.js tjanaMyntMed: bonusen och mynten i samma transaktion", () => {
  let tjanaMyntMed;
  before(async () => {
    installeraFirebaseStubbe();
    ({ tjanaMyntMed } = await import("../src/data-mynt.js"));
  });
  const sdk = () => ({ db: elev(), doc, runTransaction, serverTimestamp, nu: Date.now });
  const bonus = (laxaId, k) => tjanaMyntMed(sdk(), "laxa", bonusBelopp(k), {
    studentId: "e4a",
    medDok: { vag: ["laxor", laxaId, "elev", "e4a"], falt: (fore, plan) => bonusFalt(fore, k, plan, { classId: "4a", uppdaterad: serverTimestamp() }) },
  });

  it("glosor100 en gång: +20 och bonusen i bocken; andra gången ingenting", async () => {
    let r = await bonus("L1", "glosor100:b1");
    assert.deepEqual([r.mynt, r.saldo], [20, 120]);
    assert.deepEqual((await las("laxor", "L1", "elev", "e4a")).bonusar, ["glosor80:b1", "glosor100:b1"]);
    r = await bonus("L1", "glosor100:b1");
    assert.deepEqual([r.mynt, r.avbrutet], [0, true]);
    assert.equal((await las("studentData", "e4a")).coins, 120);
  });
  it("utan bock: bocken skapas med klar false", async () => {
    await env.seed((db) => setDoc(doc(db, "laxor", "L2"), laxaDok({ bilagor: [{ id: "t1", typ: "tabell", tabeller: [2], division: false, mal: 20 }] })));
    const r = await bonus("L2", "tabellmal:t1");
    assert.equal(r.mynt, 15);
    const b = await las("laxor", "L2", "elev", "e4a");
    assert.deepEqual([b.klar, b.bonusar, b.classId], [false, ["tabellmal:t1"], "4a"]);
  });
  it("myntPa av eller arkiverad läxa: hela transaktionen nekas, saldot orört", async () => {
    let r = await bonus("Lav", "glosor100:b1");
    assert.deepEqual([r.mynt, r.nekad], [0, true]);
    r = await bonus("Lark", "glosor80:b1");
    assert.deepEqual([r.mynt, r.nekad], [0, true]);
    assert.equal((await las("studentData", "e4a")).coins, 100);
    assert.equal(await las("studentData", "e4a", MYNT_DAG_KVITTON, IDAG), null);
  });
  it("mynten per rätt: vanlig utbetalning, klipps mot 80", async () => {
    const r = await tjanaMyntMed(sdk(), "laxa", 95, { studentId: "e4a" });
    assert.deepEqual([r.mynt, r.tak, r.saldo], [80, true, 180]);
  });
});
