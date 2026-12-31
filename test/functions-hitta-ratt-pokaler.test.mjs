// ============================================================================
// Hitta rätt! – hittaRattPokaler/{uid} (functions/hitta-ratt-pokaler.js, #1011).
// ----------------------------------------------------------------------------
// Varje elevs pokaldokument ska vara exakt det hittaRattMeta/ledare säger, efter
// varje väg som ändrar ledarna: ny omgång, ny titel, nytt facit, topplistan av
// och på, raderad karta och borttagen elev. Även när dokumentet saknades före.
// Direkt mot Firestore-emulatorn med Admin SDK. Körs av `npm run test:functions`.
// ============================================================================

import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";
import admin from "firebase-admin";
import { stangTopplista, submit, taBortElev } from "../functions/hitta-ratt-core.js";
import { raderaPack, sattTopplista, sparaPack } from "../functions/hitta-ratt-egna.js";
import { pokalerFor, skrivPokaler } from "../functions/hitta-ratt-pokaler.js";
import { PACKS } from "../functions/hitta-ratt/packs.js";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "pluggportalen-so-2026";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
const app = admin.initializeApp({ projectId: PROJECT_ID }, `hr-pokaldok-${process.pid}`);
const db = app.firestore();
const { FieldValue, FieldPath, Timestamp } = admin.firestore;
after(() => app.delete());

const karta = (id) => ({ ...PACKS["sverige-stader"], id, titel: `Karta ${id.slice(-1)}` });
const [A, B, C] = ["hrd-a", "hrd-b", "hrd-c"].map(karta);
const packs = { [A.id]: A, [B.id]: B, [C.id]: C };
const EGEN = "e-hrdpunkt0001";
const LARARE = "hrd-larare1";
const deps = { db, FieldValue, FieldPath, Timestamp, now: Date.now, packs };
const LEDARE = db.doc("hittaRattMeta/ledare");
const UIDS = ["hrd-omar", "hrd-alma", "hrd-sara"];
const [OMAR, ALMA, SARA] = UIDS;
let nr = 0;

const ORTER = [["gavle", "Gävle", 60.6749, 17.1413], ["sandviken", "Sandviken", 60.6167, 16.7667], ["hofors", "Hofors", 60.55, 16.2833], ["ockelbo", "Ockelbo", 60.8917, 16.7167]];
const egenKarta = (over = {}) => ({
  id: EGEN, title: "Gästrikland runt", type: "point", geo: "sverige-landskap", ikon: "🏞️", classIds: ["hrd5e"],
  items: ORTER.map(([id, name, lat, lon]) => ({ id, name, lat, lon })), ...over,
});
const spara = (pack) => sparaPack({ ...deps, now: () => Date.now() - 3_600_000 }, LARARE, { pack }, { namn: "Anna L" });

async function spela(uid, packId, exakta) {
  const attemptId = `hrdatt${Date.now().toString(36)}${(nr++).toString(36)}`;
  await db.doc(`hittaRattAttempts/${attemptId}`).set({ uid, packId, startedAt: Timestamp.fromMillis(Date.now() - 600_000), status: "open" });
  const items = packId === EGEN ? ORTER.map(([id, , lat, lon]) => ({ id, lat, lon })) : packs[packId].items;
  const svar = items.map((it, i) => ({ itemId: it.id, lon: it.lon, lat: i < exakta ? it.lat : it.lat - 0.4 }));
  return submit(deps, uid, { attemptId, svar });
}
const dok = async (uid) => { const s = await db.doc(`hittaRattPokaler/${uid}`).get(); return s.exists ? s.data().packs : null; };
const kartor = async (uid) => Object.keys((await dok(uid)) || {}).sort();
/** Alla elevers dokument stämmer med ledardokumentet. `saknas` = har aldrig lett. */
async function iTakt(saknas = []) {
  const ledare = (await LEDARE.get()).data()?.packs || {};
  for (const uid of UIDS) assert.deepEqual(await dok(uid), saknas.includes(uid) ? null : pokalerFor(ledare, uid), uid);
}

beforeEach(async () => {
  for (const c of ["hittaRattPacks", "hittaRattBoards", "hittaRattBest", "hittaRattAttempts", "hittaRattPokaler"]) {
    const s = await db.collection(c).get();
    await Promise.all(s.docs.filter((d) => /^(e-)?hrd/.test(d.id)).map((d) => d.ref.delete()));
  }
  await LEDARE.set({ packs: Object.fromEntries([A.id, B.id, C.id, EGEN].map((id) => [id, FieldValue.delete()])) }, { merge: true });
  await db.doc("hittaRattMeta/egnaPack").set({ packs: { [EGEN]: FieldValue.delete() } }, { merge: true });
  await db.doc("classes/hrd5e").set({ name: "5E", studentIds: UIDS, enabledModules: ["hittaratt"] });
  for (const uid of UIDS) {
    await db.doc(`students/${uid}`).set({ namn: uid.slice(4) });
    await db.doc(`studentData/${uid}`).set({ coins: 0 });
  }
});

describe("ny omgång", () => {
  it("första ettan får ett dokument med titel och typ; den som inte leder får inget", async () => {
    await spela(OMAR, A.id, 15);
    await spela(ALMA, A.id, 10);
    assert.deepEqual(await dok(OMAR), { [A.id]: { titel: "Karta a", typ: "point" } });
    await iTakt([ALMA, SARA]);
  });

  it("ledarbyte och delad ledning ger rätt dokument för alla berörda", async () => {
    await spela(OMAR, A.id, 15);
    await spela(ALMA, A.id, 15);
    await iTakt([SARA]);
    await spela(SARA, A.id, 18);
    assert.deepEqual([await dok(OMAR), await dok(ALMA), await kartor(SARA)], [{}, {}, [A.id]]);
    await iTakt();
  });

  it("samtidiga omgångar på två kartor: alla dokument stämmer efteråt", async () => {
    await spela(OMAR, A.id, 5);
    await spela(OMAR, B.id, 5);
    await Promise.all([spela(ALMA, A.id, 12), spela(SARA, B.id, 12), spela(OMAR, C.id, 9), spela(ALMA, C.id, 11)]);
    await iTakt();
  });

  it("utan påfyllning: en elev som redan leder två kartor får alla tre, och behåller två när en tappas", async () => {
    await spela(OMAR, A.id, 15);
    await spela(OMAR, B.id, 15);
    await db.doc(`hittaRattPokaler/${OMAR}`).delete();
    await spela(OMAR, C.id, 15);
    assert.deepEqual(await kartor(OMAR), [A.id, B.id, C.id]);
    await spela(ALMA, C.id, 19);
    assert.deepEqual([await kartor(OMAR), await kartor(ALMA)], [[A.id, B.id], [C.id]]);
  });

  it("utan påfyllning: två elever byter ledning och får båda alla sina kartor", async () => {
    await spela(OMAR, A.id, 15);
    await spela(OMAR, B.id, 15);
    await spela(ALMA, C.id, 15);
    await Promise.all([OMAR, ALMA].map((uid) => db.doc(`hittaRattPokaler/${uid}`).delete()));
    await spela(ALMA, A.id, 19);
    assert.deepEqual([await kartor(OMAR), await kartor(ALMA)], [[B.id], [A.id, C.id]]);
  });
});

describe("topplistan stängs, eleven tas bort", () => {
  it("stangTopplista: alla ledare tappar kartan och behåller sina andra", async () => {
    await spela(OMAR, A.id, 15);
    await spela(ALMA, A.id, 15);
    await spela(OMAR, B.id, 15);
    await stangTopplista(deps, A.id);
    assert.deepEqual([await kartor(OMAR), await kartor(ALMA)], [[B.id], []]);
    await iTakt([SARA]);
  });

  it("taBortElev: dokumentet raderas och de nya ledarna får sina kartor", async () => {
    await spela(OMAR, A.id, 15);
    await spela(OMAR, B.id, 15);
    await spela(ALMA, A.id, 10);
    await spela(SARA, B.id, 10);
    await taBortElev(deps, OMAR);
    assert.deepEqual([await dok(OMAR), await kartor(ALMA), await kartor(SARA)], [null, [A.id], [B.id]]);
  });
});

describe("lärarens egna kartor", () => {
  beforeEach(async () => {
    await spara(egenKarta());
    await spela(OMAR, EGEN, 4);
    await spela(ALMA, EGEN, 2);
    await spela(OMAR, A.id, 15);
  });
  const pa = (v) => sattTopplista(deps, LARARE, { packId: EGEN, pa: v });

  it("topplistan på och av", async () => {
    await pa(true);
    assert.deepEqual((await dok(OMAR))[EGEN], { titel: "Gästrikland runt", typ: "point", scope: "sverige" });
    await iTakt([ALMA, SARA]);
    await pa(false);
    assert.deepEqual(await kartor(OMAR), [A.id]);
  });

  it("ny titel: hela posten, även utan påfyllning", async () => {
    await pa(true);
    await db.doc(`hittaRattPokaler/${OMAR}`).delete();
    await spara(egenKarta({ title: "Gästrikland" }));
    assert.deepEqual(await dok(OMAR), {
      [A.id]: { titel: "Karta a", typ: "point" }, [EGEN]: { titel: "Gästrikland", typ: "point", scope: "sverige" },
    });
  });

  it("nytt facit och raderad karta: kartan försvinner", async () => {
    await pa(true);
    const items = egenKarta().items.map((it, i) => (i ? it : { ...it, lat: 60.7 }));
    await spara(egenKarta({ items }));
    assert.deepEqual(await kartor(OMAR), [A.id]);
    await spela(SARA, EGEN, 4);
    assert.deepEqual(await kartor(SARA), [EGEN]);
    await raderaPack(deps, LARARE, { packId: EGEN });
    assert.deepEqual([await kartor(OMAR), await dok(SARA)], [[A.id], {}]);
  });
});

it("skrivPokaler rör bara berörda elever", () => {
  const skrivna = (fore, efter) => {
    const ut = {};
    const tx = { set: (ref, d) => { ut[ref] = d.packs; } };
    skrivPokaler(tx, { db: { collection: () => ({ doc: (id) => id }) }, FieldValue: { serverTimestamp: () => 0 } }, "p", fore, efter);
    return ut;
  };
  const p = { uids: ["a", "b"], titel: "P", typ: "point" };
  assert.deepEqual(skrivna({ p }, p), {});
  assert.deepEqual(Object.keys(skrivna({ p }, { ...p, uids: ["b", "c"] })), ["a", "c"]);
  assert.deepEqual(skrivna({ p }, { ...p, titel: "Ny", uids: ["b"] }), { a: {}, b: { p: { titel: "Ny", typ: "point" } } });
  assert.deepEqual(skrivna(undefined, { uids: ["a"] }), { a: { p: { titel: "p", typ: "point" } } });
  assert.deepEqual(skrivna({ q: { uids: ["a"], titel: "Q" }, p }, null), { a: { q: { titel: "Q", typ: "point" } }, b: {} });
});
