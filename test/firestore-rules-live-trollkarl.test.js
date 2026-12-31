// ============================================================================
// Regel-tester: Trollkarlsduellen (#536) – liveSessions/{sid}.wizards
//   • valfritt; bara i tvåklassmatcher, exakt de två klasserna, två olika
//     trollkarlar ur registret (#818: "rasmus"/"elias"/"emre"), aldrig samma på båda,
//   • läraren kan byta i lobbyn – men inte när matchen startat/är slut,
//   • elever kan aldrig ändra valet.
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, setDoc, updateDoc, serverTimestamp, Timestamp, deleteField } from "firebase/firestore";
import { createRulesEnv, seedElever } from "./helpers/rules-env.js";
import { buildSessionDoc } from "../src/live/live-core.js";

let testEnv, elev, teacher;
const H = 3600 * 1000;
const ts = (ms) => Timestamp.fromMillis(Date.now() + ms);
const input = (over = {}) => ({
  name: "4B mot 5E", gameMode: "multiplication_0_10", classIds: ["4b", "5e"],
  classNames: { "4b": "4B", "5e": "5E" }, durationMin: 20, divisors: { "4b": 17, "5e": 22 }, ...over,
});
const sessionDoc = (over = {}, inp = {}) => ({ ...buildSessionDoc(input(inp), { uid: "larare1" }), createdAt: ts(-2 * H), ...over });
const EN = { classIds: ["4b"], divisors: { "4b": 17 } };
const TRE = { classIds: ["4b", "5e", "3a"], divisors: { "4b": 1, "5e": 1, "3a": 1 } };
const create = (data) => setDoc(doc(teacher(), "liveSessions", "ny"), { ...data, createdAt: serverTimestamp() });

before(async () => {
  ({ testEnv, elev, teacher } = await createRulesEnv("pluggportalen-rules-test-live-trollkarl"));
});
after(async () => { if (testEnv) await testEnv.cleanup(); });

beforeEach(async () => {
  await testEnv.clearFirestore();
  await seedElever({ testEnv }, { alma: ["4b"] });
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "liveSessions", "lobby"), sessionDoc());
    await setDoc(doc(db, "liveSessions", "pagar"), sessionDoc({ status: "live", startedAt: ts(-60 * 1000) }));
    await setDoc(doc(db, "liveSessions", "slut"), sessionDoc({ status: "finished", startedAt: ts(-2 * H), finishedAt: ts(-H) }));
  });
});

// En match mellan klasser som redan finns.
const seedLobby = (data) => testEnv.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "liveSessions", "x"), data));

describe("Trollkarlsduellen: wizards i liveSessions", () => {
  it("en ny match har en klass och inga trollkarlar", async () => {
    assert(buildSessionDoc(input(), { uid: "x" }).wizards);
    const en = sessionDoc({ createdBy: "larare1" }, EN);
    assert(!("wizards" in en));
    await assertFails(create({ ...en, wizards: { "4b": "rasmus" } }));
    await assertFails(create(sessionDoc({ createdBy: "larare1" })));
    await assertSucceeds(create(en));
  });

  it("en lobby utan wizards (äldre klienter, 3 klasser) kan ändras och startas", async () => {
    const { wizards, ...utan } = sessionDoc();
    assert(wizards);
    for (const data of [utan, sessionDoc({}, TRE)]) {
      await seedLobby(data);
      await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "x"), { name: "Nytt namn" }));
      await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "x"), { status: "live", startedAt: serverTimestamp() }));
    }
  });

  it("ogiltiga val nekas: samma på båda, okänd trollkarl, fel klass, tre klasser", async () => {
    const valj = (wizards) => updateDoc(doc(teacher(), "liveSessions", "x"), { wizards });
    await seedLobby(sessionDoc());
    for (const wizards of [
      { "4b": "rasmus", "5e": "rasmus" }, { "4b": "merlin", "5e": "elias" }, { "4b": "rasmus", "3a": "elias" },
      { "4b": "rasmus" }, { "4b": "rasmus", "5e": "elias", "3a": "rasmus" }, "rasmus",
    ]) await assertFails(valj(wizards));
    await assertSucceeds(valj({ "4b": "elias", "5e": "rasmus" }));
    await seedLobby(sessionDoc({}, TRE));
    await assertFails(valj({ "4b": "rasmus", "5e": "elias" }));
  });

  it("läraren byter i lobbyn; elev kan inte", async () => {
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "lobby"), { wizards: { "4b": "elias", "5e": "rasmus" } }));
    await assertFails(updateDoc(doc(teacher(), "liveSessions", "lobby"), { wizards: { "4b": "elias", "5e": "elias" } }));
    await assertFails(updateDoc(doc(elev("alma"), "liveSessions", "lobby"), { wizards: { "4b": "rasmus", "5e": "elias" } }));
  });

  it("efter start (live/slut) är valet låst – men nämnaren går fortfarande att ändra", async () => {
    await assertFails(updateDoc(doc(teacher(), "liveSessions", "pagar"), { wizards: { "4b": "elias", "5e": "rasmus" } }));
    await assertFails(updateDoc(doc(teacher(), "liveSessions", "pagar"), { wizards: deleteField() }));
    await assertFails(updateDoc(doc(teacher(), "liveSessions", "slut"), { wizards: { "4b": "elias", "5e": "rasmus" } }));
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "pagar"), { "classDivisors.4b": 16 }));
  });

  it("#818 Emre: byta i lobbyn med Emre på endera sidan; aldrig Emre på båda", async () => {
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "lobby"), { wizards: { "4b": "rasmus", "5e": "emre" } }));
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "lobby"), { wizards: { "4b": "emre", "5e": "elias" } }));
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "lobby"), { wizards: { "4b": "emre", "5e": "rasmus" } }));
    await assertFails(updateDoc(doc(teacher(), "liveSessions", "lobby"), { wizards: { "4b": "emre", "5e": "emre" } }));
    await assertFails(updateDoc(doc(elev("alma"), "liveSessions", "lobby"), { wizards: { "4b": "emre", "5e": "elias" } }));
    await assertFails(updateDoc(doc(teacher(), "liveSessions", "pagar"), { wizards: { "4b": "emre", "5e": "elias" } }));
  });

  it("#818 en Emre-match startar och kan ändra nämnaren efter start", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "liveSessions", "emre"), sessionDoc({}, { wizards: { "4b": "elias", "5e": "emre" } }));
    });
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "emre"), { status: "live", startedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "emre"), { "classDivisors.5e": 21 }));
  });

  it("STARTA med wizards i dokumentet fungerar som förut", async () => {
    await assertSucceeds(updateDoc(doc(teacher(), "liveSessions", "lobby"), { status: "live", startedAt: serverTimestamp() }));
  });
});

function assert(v) {
  if (!v) throw new Error("förväntade ett värde");
}
