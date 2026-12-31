// ============================================================================
// Skripten som fyller på dokumenten eleven läser i sin egen klass (#1011):
//   admin/backfill-hitta-ratt-pokaler.mjs    hittaRattPokaler ur ledarna
//   admin/backfill-mattematch-klass.mjs      mattematchKlass ur tävlingarna
// Mot Firestore-emulatorn med Admin SDK, i ett eget projekt-id. Visa-läget skriver
// inget, --commit rättar och nästa körning visar 0. Körs av `npm run test:functions`.
// ============================================================================

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { after, beforeEach, describe, it } from "node:test";
import admin from "firebase-admin";
import { fyllPaPokaler } from "../admin/backfill-hitta-ratt-pokaler.mjs";
import { rattaKopior } from "../admin/backfill-mattematch-klass.mjs";

process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8080";
const app = admin.initializeApp({ projectId: "demo-backfill-egen-klass" }, `backfill-${process.pid}`);
const db = app.firestore();
const { FieldValue, Timestamp } = admin.firestore;
after(() => app.delete());

const alla = async (samling) => Object.fromEntries((await db.collection(samling).get()).docs.map((d) => [d.id, d.data()]));
beforeEach(async () => {
  for (const samling of ["hittaRattMeta", "hittaRattPokaler", "mathCompetitions", "mattematchKlass"]) {
    await Promise.all((await db.collection(samling).get()).docs.map((d) => d.ref.delete()));
  }
});

describe("backfill-hitta-ratt-pokaler", () => {
  const kor = (commit) => fyllPaPokaler({ db, FieldValue }, { commit });
  const packs = async () => Object.fromEntries(Object.entries(await alla("hittaRattPokaler")).map(([id, d]) => [id, d.packs]));

  it("ledarnas dokument sätts till ledardokumentet, tappade töms, andra körningen visar 0", async () => {
    await db.doc("hittaRattMeta/ledare").set({ packs: {
      p1: { uids: ["omar", "alma"], titel: "Ett", typ: "point" }, "e-2": { uids: ["omar"], titel: "Två", typ: "area", scope: "sverige" },
    } });
    await db.doc("hittaRattPokaler/alma").set({ packs: { p1: { titel: "Gammal", typ: "point" } } });
    await db.doc("hittaRattPokaler/sara").set({ packs: { p1: { titel: "Ett", typ: "point" } } });
    await db.doc("hittaRattPokaler/deniz").set({ packs: {} });
    const fore = await alla("hittaRattPokaler");
    assert.deepEqual(await kor(false), { skapa: ["omar"], ratta: ["alma", "sara"] });
    assert.deepEqual(await alla("hittaRattPokaler"), fore, "visa-läget skriver inget");
    assert.deepEqual(await kor(true), { skapa: ["omar"], ratta: ["alma", "sara"] });
    assert.deepEqual(await packs(), {
      omar: { p1: { titel: "Ett", typ: "point" }, "e-2": { titel: "Två", typ: "area", scope: "sverige" } },
      alma: { p1: { titel: "Ett", typ: "point" } }, sara: {}, deniz: {},
    });
    assert.deepEqual(await kor(false), { skapa: [], ratta: [] });
  });

  it("inget ledardokument: inget att göra", async () => {
    assert.deepEqual(await kor(true), { skapa: [], ratta: [] });
    assert.deepEqual(await alla("hittaRattPokaler"), {});
  });
});

describe("backfill-mattematch-klass", () => {
  const T0 = Timestamp.fromMillis(1_700_000_000_000);
  const T1 = Timestamp.fromMillis(1_800_000_000_000);
  const tavling = (falt = {}) => ({
    name: "Mattematchen", participatingClassIds: ["4a", "5a"], startAt: T0, endAt: T1, status: "active", counterShards: 5,
    createdBy: "larare1", ...falt,
  });
  const kopia = (tavlingId, classId, falt = {}) => ({
    tavlingId, classId, name: "Mattematchen", startAt: T0, endAt: T1, status: "active", counterShards: 5, ...falt,
  });
  const lagg = (samling, dok) => Promise.all(Object.entries(dok).map(([id, d]) => db.collection(samling).doc(id).set(d)));
  const kor = (commit) => rattaKopior({ db }, { commit });
  const NOLL = { skapa: [], ratta: [], radera: [] };

  it("skapar, rättar och raderar så att kopiorna följer tävlingen; andra körningen visar 0", async () => {
    await lagg("mathCompetitions", {
      pagar: tavling(),
      stoppad: tavling({ status: "stopped", participatingClassIds: ["4a"] }),
      klar: tavling({ status: "finished", result: { top: [] } }),
    });
    await lagg("mattematchKlass", {
      pagar_4a: kopia("pagar", "4a", { name: "Gammalt namn", endAt: T0 }),
      pagar_6a: kopia("pagar", "6a"),
      stoppad_4a: kopia("stoppad", "4a"),
      klar_4a: kopia("klar", "4a"),
      borta_4a: kopia("borta", "4a"),
    });
    const plan = { skapa: ["pagar_5a"], ratta: ["klar_4a", "pagar_4a", "stoppad_4a"], radera: ["borta_4a", "pagar_6a"] };
    const fore = await alla("mattematchKlass");
    assert.deepEqual(await kor(false), plan);
    assert.deepEqual(await alla("mattematchKlass"), fore, "visa-läget skriver inget");
    assert.deepEqual(await kor(true), plan);
    assert.deepEqual(await alla("mattematchKlass"), {
      pagar_4a: kopia("pagar", "4a"), pagar_5a: kopia("pagar", "5a"),
      stoppad_4a: kopia("stoppad", "4a", { status: "stopped" }), klar_4a: kopia("klar", "4a", { status: "finished" }),
    });
    assert.deepEqual(await kor(false), NOLL);
  });

  it("ett extra fält i kopian rättas bort", async () => {
    await lagg("mathCompetitions", { t: tavling({ participatingClassIds: ["4a"] }) });
    await lagg("mattematchKlass", { t_4a: { ...kopia("t", "4a"), result: { top: [] } } });
    assert.deepEqual(await kor(true), { ...NOLL, ratta: ["t_4a"] });
    assert.deepEqual(await alla("mattematchKlass"), { t_4a: kopia("t", "4a") });
  });
});

it("båda skripten körs från kommandoraden: torrkörning som standard", async () => {
  for (const namn of ["hitta-ratt-pokaler", "mattematch-klass"]) {
    const { stdout } = await promisify(execFile)(process.execPath, [`admin/backfill-${namn}.mjs`], { cwd: new URL("..", import.meta.url) });
    assert.match(stdout, /mål: EMULATOR/);
    assert.match(stdout, /TORRKÖRNING/);
  }
});
