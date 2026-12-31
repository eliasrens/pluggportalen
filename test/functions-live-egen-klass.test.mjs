// ============================================================================
// Live (#1011): läget och resultatet i en avslutad match lämnas till deltagare som
// går i någon av matchens klasser (students.classIds) – msLage, msAvsluta, kgTick
// och kgAvsluta mot Firestore-EMULATORN. En pågående match läser inte elevdokumentet.
// Körs via:  npm run test:functions
// ============================================================================

import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import { lage, avsluta as msAvsluta } from "../functions/meteorstorm-core.js";
import { tick, avsluta as kgAvsluta } from "../functions/kurragomma-core.js";
import * as MS from "./helpers/meteorstorm-core-rig.js";
import * as KG from "./helpers/kurragomma-core-rig.js";

const DYGN = 24 * 3_600_000;
const LARARE = { uid: "larare1", teacher: true };
const slut = (rig, falt = {}) => ({
  status: "finished", finishedAt: rig.Timestamp.fromMillis(rig.END), result: { winner: null }, participatingClassIds: ["4b"], ...falt,
});

/** deps som antecknar vilka elevdokument som läses. */
function medLogg(d) {
  const lasta = [];
  const db = new Proxy(d.db, {
    get(t, k) {
      if (k === "doc") return (p) => { if (p.startsWith("students/")) lasta.push(p); return t.doc(p); };
      return typeof t[k] === "function" ? t[k].bind(t) : t[k];
    },
  });
  return { ...d, db, lasta };
}

// [namn, riggen, anropet, extra fält i den avslutade matchen]
const ANROP = [
  ["msLage", MS, (d, auth, sid) => lage(d, auth.uid, { sid }), {}],
  ["msAvsluta", MS, (d, auth, sid) => msAvsluta(d, auth, { sid }), {}],
  ["kgTick", KG, (d, auth, sid) => tick(d, auth, { sid }), { kgFas: "slut" }],
  ["kgAvsluta", KG, (d, auth, sid) => kgAvsluta(d, auth, { sid }), { kgFas: "slut" }],
];

for (const [namn, rig, anropa, falt] of ANROP) {
  describe(`${namn}: en avslutad match`, () => {
    beforeEach(() => { rig.ctl.clock = rig.END + 30 * DYGN; });
    const prova = (sid, uid) => rig.code(anropa(rig.deps(), { uid }, sid));

    it("en klass: eleven som går där får svar utan tidsgräns, även med två klasser", async () => {
      const sid = await rig.makeSession(slut(rig, falt), ["alma", "bo"]);
      await rig.klassFor("bo", "5a", "4b");
      assert.deepEqual([await prova(sid, "alma"), await prova(sid, "bo")], ["ok", "ok"]);
    });

    it("eleven som har bytt klass, saknar klass eller elevdokument nekas; läraren får svar", async () => {
      const sid = await rig.makeSession(slut(rig, falt), ["alma", "bo", "cleo"]);
      await rig.klassFor("alma", "5a");
      await rig.klassFor("bo");
      assert.deepEqual([await prova(sid, "alma"), await prova(sid, "bo")], ["permission-denied", "permission-denied"]);
      await rig.db.doc("students/cleo").set({ namn: "Cleo" });
      assert.equal(await prova(sid, "cleo"), "permission-denied", "utan classIds");
      await rig.db.doc("students/cleo").delete();
      assert.equal(await prova(sid, "cleo"), "permission-denied", "utan elevdokument");
      if (namn !== "msLage") assert.equal(await rig.code(anropa(rig.deps(), LARARE, sid)), "ok");
    });

    it("flera klasser: inom timmen för elever i någon av dem", async () => {
      const sid = await rig.makeSession(slut(rig, { ...falt, participatingClassIds: ["4b", "4d"] }), ["alma", "bo", "cleo"]);
      await rig.klassFor("bo", "4d");
      await rig.klassFor("cleo", "5a");
      rig.ctl.clock = rig.END + 60_000;
      assert.deepEqual([await prova(sid, "alma"), await prova(sid, "bo"), await prova(sid, "cleo")], ["ok", "ok", "permission-denied"]);
    });
  });
}

describe("en pågående match", () => {
  it("elevdokumentet läses inte; eleven som byter klass spelar vidare", async () => {
    MS.ctl.clock = MS.T0 + 60_000;
    const ms = await MS.makeSession({ participatingClassIds: ["4b"] }, ["alma"]);
    await MS.klassFor("alma", "5a");
    const d = medLogg(MS.deps());
    assert.equal(await MS.code(lage(d, "alma", { sid: ms })), "ok");
    assert.equal(await MS.code(msAvsluta(d, { uid: "alma" }, { sid: ms })), "failed-precondition", "stormen pågår");
    assert.deepEqual(d.lasta, []);

    KG.ctl.clock = KG.T0 + 1000;
    const kg = await KG.makeSession({ kgFas: "gom" }, ["alma"]);
    await KG.klassFor("alma", "5a");
    const k = medLogg(KG.deps());
    assert.equal(await KG.code(tick(k, { uid: "alma" }, { sid: kg })), "ok");
    assert.equal(await KG.code(kgAvsluta(k, { uid: "alma" }, { sid: kg })), "failed-precondition", "matchen pågår");
    assert.deepEqual(k.lasta, []);
  });

  it("en avslutad match läser elevdokumentet en gång per anrop", async () => {
    MS.ctl.clock = MS.END + 60_000;
    const sid = await MS.makeSession(slut(MS), ["alma"]);
    const d = medLogg(MS.deps());
    await msAvsluta(d, { uid: "alma" }, { sid });
    assert.deepEqual(d.lasta, ["students/alma"]);
  });
});
