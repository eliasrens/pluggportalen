// ============================================================================
// Live på elevens skärm när eleven byter klass (#1011): KLIENTENS riktiga kod mot
// Auth- + Firestore-EMULATORERNA och reglerna. Matchen och formatens spelytor står
// öppna när students.classIds ändras: ett nekat svar ger kärnan besked en gång,
// ingen ny läsning startas och ett resultat som visas ligger kvar.
//
// Körs via:  npm run test:import
// ============================================================================

import assert from "node:assert/strict";
import { test, before, after, beforeEach, afterEach } from "node:test";
import admin from "firebase-admin";
import { installeraFirebaseEmulator } from "./helpers/firebase-emulator-loader.js";
import { installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, "kör mot emulatorn");

const adminApp = admin.initializeApp({ projectId: "pluggportalen-so-2026" }, "egen-klass-live-klient");
const aAuth = admin.auth(adminApp);
const aDb = admin.firestore(adminApp);

installeraFirebaseEmulator();
const data = await import("../src/data.js");
installeraWebbStubbe();
globalThis.cancelAnimationFrame ||= () => {};
const { disableNetwork, enableNetwork } = await import("firebase/firestore");
const { db: klientDb } = await import("../src/firebase-config.js");
const { subscribeLiveSession } = await import("../src/live/live-feed.js");
const { requireGameMode } = await import("../src/live/modes/index.js");
const { skapaStatusvakt } = await import("../src/live/formats/meteorstorm/meteorstorm-data.js");
const SPELYTOR = {
  guldrush: (await import("../src/live/formats/guldrush/guldrush-student.js")).createStage,
  datakuppen: (await import("../src/live/formats/datakuppen/datakuppen-student.js")).createStage,
  snilleblixt: (await import("../src/live/formats/snilleblixt/snilleblixt-student.js")).createStage,
};
const LISTA = { guldrush: "grPlayers", datakuppen: "dkPlayers", snilleblixt: "sbScores" };

const PW = "Hemlis900";
const UID = "ekl-elev";
const ts = (ms) => admin.firestore.Timestamp.fromMillis(ms);
const vila = (ms) => new Promise((r) => setTimeout(r, ms));
const klass = (...classIds) => aDb.doc(`students/${UID}`).update({ classIds });
async function vantaTills(villkor, vad) {
  for (let i = 0; i < 100; i++) {
    if (await villkor()) return;
    await vila(50);
  }
  assert.fail(`${vad} (väntade 5 s)`);
}

async function match(sid, falt = {}) {
  const nu = Date.now();
  const s = {
    name: "Match", gameMode: "multiplication_0_10", answerKind: "free", participatingClassIds: ["ekl-4a"], classNames: { "ekl-4a": "4A" },
    classDivisors: { "ekl-4a": 1 }, counterShards: 1, durationSeconds: 1200, countdownSeconds: 0, questionCount: 5, questionSeconds: 20,
    status: "live", startedAt: ts(nu - 60_000), ...falt,
  };
  const ref = aDb.doc(`liveSessions/${sid}`);
  await ref.set(s);
  await ref.collection("players").doc(UID).set({ uid: UID, classId: "ekl-4a", name: "Elev", correct: 0, incorrect: 0, joinedAt: ts(nu) });
  return { ref, session: { id: sid, ...s } };
}

before(async () => {
  await aAuth.createUser({ uid: UID, email: `${UID}@elev.pluggportalen.local`, password: PW });
  await aDb.doc(`students/${UID}`).set({ namn: UID, username: UID, avatarId: "fox", classIds: ["ekl-4a"] });
  await aDb.doc("classes/ekl-4a").set({ name: "4A", studentIds: [UID] });
  const r = await data.login(UID, PW);
  assert.equal(r.ok, true, r.error);
});

// Varningar och ohanterade fel som koden lämnar efter sig.
const riktigWarn = console.warn;
let varningar = [];
beforeEach(async () => { await klass("ekl-4a"); varningar = []; console.warn = (...a) => varningar.push(a.map((x) => x?.code || x?.message || String(x)).join(" ")); });
afterEach(() => {
  console.warn = riktigWarn;
  assert.deepEqual(varningar.filter((v) => /permission/.test(v)), [], "inga felmeddelanden");
});

after(async () => {
  await data.logout();
  await aDb.doc("classes/ekl-4a").delete();
  await adminApp.delete().catch(() => {});
  // SDK:t lämnar en anslutning öppen efter disableNetwork/enableNetwork i node.
  for (const h of process._getActiveHandles()) if (h.remotePort === Number(process.env.FIRESTORE_EMULATOR_HOST.split(":")[1])) h.unref();
});

for (const [format, createStage] of Object.entries(SPELYTOR)) {
  test(`${format}: spelytan ger besked en gång när eleven byter klass, och läser inte igen`, async () => {
    const { ref, session } = await match(`ekl-${format}`, { format });
    const lista = ref.collection(LISTA[format]);
    await lista.doc("a").set({ uid: "a", index: 0, name: "A", classId: "ekl-4a", gold: 5, scores: {} });
    let nekade = 0;
    const stage = createStage({
      view: document.body, host: document.body, uid: UID, classId: "ekl-4a", session, mode: requireGameMode(session.gameMode), answerKind: "free",
      nekad: () => { nekade++; },
    });
    try {
      const st = { session, phase: "live", status: "live", result: null, players: [], now: Date.now() };
      stage.update(st, { uid: UID, classId: "ekl-4a", name: "Elev" });
      await vila(1000);
      assert.equal(nekade, 0, "läsbar i den egna klassen");
      await klass("ekl-5a");
      await lista.doc("b").set({ uid: "b", index: 1, name: "B", classId: "ekl-4a", gold: 7, scores: {} });
      await vantaTills(() => nekade > 0, "beskedet kommer");
      stage.update(st, { uid: UID, classId: "ekl-4a", name: "Elev" });
      await vila(3500); // längre än väntan före ett nytt försök
      assert.equal(nekade, 1);
    } finally {
      stage.destroy();
      await aDb.recursiveDelete(ref);
    }
  });
}

// Nätet är borta när eleven går med: Firestore ger först en tom lista ur minnet.
for (const [format, createStage] of Object.entries(SPELYTOR)) {
  test(`${format}: ett tomt svar ur minnet räknas inte som läst`, async () => {
    for (const [fall, spelareFinns] of [["nekas-forst", false], ["samma-innehall", true]]) {
      await klass("ekl-4a");
      const { ref, session } = await match(`ekl-nat-${format}-${fall}`, { format });
      const spelare = ref.collection("players").doc(UID);
      const mitt = (await spelare.get()).data();
      if (!spelareFinns) await spelare.delete();
      const lista = ref.collection(LISTA[format]);
      let nekade = 0;
      await disableNetwork(klientDb);
      const stage = createStage({
        view: document.body, host: document.body, uid: UID, classId: "ekl-4a", session, mode: requireGameMode(session.gameMode), answerKind: "free",
        nekad: () => { nekade++; },
      });
      try {
        stage.update({ session, phase: "live", status: "live", result: null, players: [], now: Date.now() }, { uid: UID, classId: "ekl-4a", name: "Elev" });
        await vila(500);
        await enableNetwork(klientDb);
        await vila(1000);
        if (!spelareFinns) await spelare.set(mitt); // spelardokumentet kommer fram efter läsningen
        await vila(3500); // ett nytt försök hinner göras
        assert.equal(nekade, 0, `${fall}: inget besked`);
        // Listan är läst från servern: nästa nekade svar ger beskedet, en gång.
        await klass("ekl-5a");
        await lista.doc("a").set({ uid: "a", index: 0, name: "A", classId: "ekl-4a", gold: 5, scores: {} });
        await vantaTills(() => nekade > 0, `${fall}: beskedet kommer`);
        await vila(3500);
        assert.equal(nekade, 1);
      } finally {
        await enableNetwork(klientDb);
        stage.destroy();
        await aDb.recursiveDelete(ref);
      }
    }
  });
}

test("Meteorstormen: statusen slutar hämtas när eleven byter klass", async () => {
  const { ref } = await match("ekl-ms", { format: "meteorstorm" });
  await ref.collection("msPublic").doc("status").set({ stationer: [] });
  const statusar = [];
  let nekade = 0;
  const vakt = skapaStatusvakt("ekl-ms", (s) => statusar.push(s), { intervallMs: 500, nekad: () => { nekade++; } });
  try {
    await vantaTills(() => statusar.length > 0, "statusen läses");
    assert.equal(nekade, 0);
    await klass("ekl-5a");
    await vantaTills(() => nekade > 0, "beskedet kommer");
    const antal = statusar.length;
    await vila(2500);
    assert.deepEqual([nekade, statusar.length], [1, antal]);
  } finally {
    vakt.stop();
    await aDb.recursiveDelete(ref);
  }
});

test("matchen: ett resultat ligger kvar, en öppen match stängs utan felmeddelande", async () => {
  for (const [sid, falt] of [
    ["ekl-slut", { status: "finished", finishedAt: ts(Date.now()), result: { winner: "ekl-4a" } }],
    ["ekl-pagar", {}],
  ]) {
    await klass("ekl-4a");
    const { ref } = await match(sid, falt);
    let st = null;
    const fel = [];
    const av = subscribeLiveSession(sid, (ny) => { st = ny; }, { teacher: false, uid: UID, onError: (e) => fel.push(e) });
    await vantaTills(() => st?.session, "matchen läses");
    await klass("ekl-5a");
    await ref.update({ name: "Matchen ändras" });
    await vantaTills(() => st.stangd, "läsningen är stängd");
    assert.deepEqual(st.result, falt.result || null);
    assert.deepEqual(fel, []);
    av();
    await aDb.recursiveDelete(ref);
  }
});
