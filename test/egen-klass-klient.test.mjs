// ============================================================================
// Elevens läsningar gäller den egna klassen (#1011): KLIENTENS riktiga kod mot
// Auth- + Firestore-EMULATORERNA och reglerna. Varje fråga som listar klasser,
// Live-matcher, Mattematcher och topplistor prövas som:
//   elev (4a) · bada (4a och 5a) · annan (5a) · klasslos (ingen klass) ·
//   gammal (elevdokument med bara namn) · läraren (admin)
// Ingen av dem får en nekad läsning, och en elev utan klass ställer ingen fråga.
//
// Körs via:  npm run test:import
// ============================================================================

import assert from "node:assert/strict";
import { test, before, after, beforeEach, afterEach } from "node:test";
import admin from "firebase-admin";
import { installeraFirebaseEmulator } from "./helpers/firebase-emulator-loader.js";
import { installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, "kör mot emulatorn");

const adminApp = admin.initializeApp({ projectId: "pluggportalen-so-2026" }, "egen-klass-klient");
const aAuth = admin.auth(adminApp);
const aDb = admin.firestore(adminApp);

installeraFirebaseEmulator();
const data = await import("../src/data.js");
const klientAuth = await import("../src/auth.js");
installeraWebbStubbe();
const content = await import("../src/data-content.js");
const { kanLasaKlass } = await import("../src/data-classes.js");
const live = await import("../src/live/live-data.js");
const { subscribeLiveSession } = await import("../src/live/live-feed.js");
const { liveVisibleFor, stopLiveWatch } = await import("../src/live/live-watch.js");
const { createAvatarRoster } = await import("../src/live/design/live-avatars.js");
const mmLarare = await import("../src/tavling/mm-teacher-data.js");
const mmElev = await import("../src/tavling/mm-data.js");
const { mattematchForMe, stopMattematchWatch, onMattematchChange } = await import("../src/tavling/mm-watch.js");
const { laddaHusPokaler, invalideraPokaler } = await import("../src/hitta-ratt/hr-pokal-rum.js");

const PW = "Hemlis900";
const KLASSER = { "ek-4a": ["ek-elev", "ek-kompis", "ek-bada"], "ek-5a": ["ek-annan", "ek-bada"] };
const ELEVER = {
  "ek-elev": { classIds: ["ek-4a"] }, "ek-kompis": { classIds: ["ek-4a"] }, "ek-annan": { classIds: ["ek-5a"] },
  "ek-bada": { classIds: ["ek-4a", "ek-5a"] }, "ek-klasslos": { classIds: [] }, "ek-gammal": null,
};
const MINA = { "ek-elev": ["ek-4a"], "ek-annan": ["ek-5a"], "ek-bada": ["ek-4a", "ek-5a"], "ek-klasslos": [], "ek-gammal": [] };
const MIN = 60_000;
const ts = (ms) => admin.firestore.Timestamp.fromMillis(ms);
const idn = (lista) => lista.map((x) => x.id).sort();

const somElev = async (uid) => {
  const r = await data.login(uid, PW);
  assert.equal(r.ok, true, r.error);
};
const somLarare = async () => {
  const r = await klientAuth.signInTeacher("larare1011", "larare123");
  assert.equal(r.ok, true, r.error);
  data.clearClassCache?.();
};
async function vantaTills(villkor, vad) {
  for (let i = 0; i < 100; i++) {
    if (await villkor()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  assert.fail(`${vad} (väntade 5 s)`);
}
/** Lyssnaren ger till slut exakt dessa id (ett första svar kan komma ur SDK:ts minne). */
async function lyssnarenGer(starta, vantade) {
  let senast = null;
  let fel = null;
  const av = starta((lista) => { senast = idn(lista).filter((id) => id.startsWith("ek-")); }, (e) => { fel = e; });
  try {
    await vantaTills(() => fel || JSON.stringify(senast) === JSON.stringify(vantade), `väntade ${vantade}, fick ${senast}`);
    assert.equal(fel, null);
  } finally {
    av();
  }
}

before(async () => {
  const u = await aAuth.createUser({ email: "larare1011@larare.pluggportalen.local", password: "larare123" });
  await aAuth.setCustomUserClaims(u.uid, { teacher: true, admin: true });
  for (const [uid, falt] of Object.entries(ELEVER)) {
    await aAuth.createUser({ uid, email: `${uid}@elev.pluggportalen.local`, password: PW });
    await aDb.doc(`students/${uid}`).set(falt ? { namn: uid, username: uid, avatarId: "fox", ...falt } : { namn: uid });
  }
  for (const [id, studentIds] of Object.entries(KLASSER)) await aDb.doc(`classes/${id}`).set({ name: id.toUpperCase(), studentIds });
  const match = (participatingClassIds, status) => ({
    name: "Match", gameMode: "multiplication_0_10", participatingClassIds, status, counterShards: 1, durationMin: 20,
    classNames: {}, createdBy: "x", createdAt: ts(Date.now()),
  });
  await aDb.doc("liveSessions/ek-live4a").set(match(["ek-4a"], "lobby"));
  await aDb.doc("liveSessions/ek-live5a").set(match(["ek-5a"], "lobby"));
  await aDb.doc("liveSessions/ek-livebada").set(match(["ek-4a", "ek-5a"], "lobby"));
  await aDb.doc("liveSessions/ek-klar5a").set(match(["ek-5a"], "finished"));
});

// Fångar nekade läsningar som koden själv sväljer med en varning.
const riktigWarn = console.warn;
let varningar = [];
beforeEach(() => { varningar = []; console.warn = (...a) => varningar.push(a.map((x) => x?.code || x?.message || String(x)).join(" ")); });
afterEach(() => {
  console.warn = riktigWarn;
  assert.deepEqual(varningar.filter((v) => /permission|invalid-argument/.test(v)), [], "inga nekade läsningar");
});

after(async () => {
  stopMattematchWatch();
  stopLiveWatch();
  await klientAuth.signOutCurrent();
  // Emulatorn delas med de andra filerna i test:import.
  for (const id of Object.keys(KLASSER)) await aDb.doc(`classes/${id}`).delete();
  await adminApp.delete().catch(() => {});
});

for (const [uid, mina] of Object.entries(MINA)) {
  test(`${uid}: klasslistan, Live och menyn ger bara de egna klasserna`, async () => {
    await somElev(uid);
    assert.deepEqual(idn(await data.getClasses()), mina);
    assert.deepEqual([await kanLasaKlass("ek-4a"), await kanLasaKlass("ek-5a")], [mina.includes("ek-4a"), mina.includes("ek-5a")]);

    const vantade = { "ek-4a": "ek-live4a", "ek-5a": "ek-live5a" };
    await lyssnarenGer((ok, fel) => live.watchMyActiveSessions(mina, ok, fel),
      [...mina.map((k) => vantade[k]), ...(mina.length ? ["ek-livebada"] : [])].sort());
    assert.equal(await liveVisibleFor(uid), mina.length > 0);
    stopLiveWatch();

    assert.equal(await mattematchForMe(uid), null, "ingen tävling än");
    stopMattematchWatch();

    // Utseende och framsteg sparas i dessa klassers projektioner.
    assert.deepEqual((await data.classIdsForStudent(uid)).sort(), mina);
    assert.equal(await data.addCoins(5), 5);
    await data.logout();
  });
}

test("Live-flödet: en match som inte längre visas stängs tyst för eleven", async () => {
  await somElev("ek-elev");
  for (const [sid, status, result] of [["ek-slut", "finished", { winner: "ek-4a" }], ["ek-fran", "live", null]]) {
    const ref = aDb.doc(`liveSessions/${sid}`);
    const nu = Date.now();
    await ref.set({
      name: "Match", gameMode: "multiplication_0_10", participatingClassIds: ["ek-4a", "ek-5a"], status, result, counterShards: 1,
      classNames: {}, classDivisors: { "ek-4a": 1, "ek-5a": 1 }, durationSeconds: 60, countdownSeconds: 4,
      startedAt: ts(nu - 30 * MIN), ...(status === "finished" ? { finishedAt: ts(nu - 29 * MIN) } : {}),
    });
    let st = null;
    const fel = [];
    const av = subscribeLiveSession(sid, (ny) => { st = ny; }, { teacher: false, uid: "ek-elev", onError: (e) => fel.push(e) });
    await vantaTills(() => st?.session, "matchen läses");
    assert.equal(st.stangd, false);
    await ref.update({ status: "finished", finishedAt: ts(nu - 90 * MIN) });
    await vantaTills(() => st.stangd, "läsningen är stängd");
    assert.deepEqual(st.result, result, "det som lästs finns kvar");
    assert.deepEqual(fel, []);
    av();
    await ref.delete();
  }
  await data.logout();
});

test("läraren: alla klasser och alla pågående matcher", async () => {
  await somLarare();
  assert.deepEqual(idn((await data.getClasses()).filter((c) => c.id.startsWith("ek-"))), ["ek-4a", "ek-5a"]);
  await lyssnarenGer((ok, fel) => live.watchActiveSessions(ok, fel), ["ek-live4a", "ek-live5a", "ek-livebada"]);
  assert.equal(await kanLasaKlass("ek-5a"), true);
});

test("Live-avatarerna läses bara för de egna klasserna", async () => {
  await somElev("ek-elev");
  const roster = createAvatarRoster();
  await roster.prefetch(["ek-4a", "ek-5a"]);
  assert.equal(roster.info("ek-annan").resolved, false);
  roster.destroy();
  assert.ok((await content.getClassProjection("ek-4a")).members);
});

test("Mattematchen: läraren ändrar tävlingen, klassernas kopior följer med", async () => {
  await somLarare();
  const nu = Date.now();
  const grund = { name: "Mattematchen maj", startMs: nu - MIN, endMs: nu + 60 * MIN };
  const cid = await mmLarare.createCompetition({ ...grund, participatingClassIds: ["ek-4a"] });
  const kopia = async (klass) => (await aDb.doc(`mattematchKlass/${cid}_${klass}`).get()).data();
  const lika = async (klasser) => {
    const comp = (await aDb.doc(`mathCompetitions/${cid}`).get()).data();
    for (const k of ["ek-4a", "ek-5a"]) {
      const vantat = klasser.includes(k)
        ? { tavlingId: cid, classId: k, name: comp.name, startAt: comp.startAt, endAt: comp.endAt, status: comp.status, counterShards: comp.counterShards }
        : undefined;
      assert.deepEqual(await kopia(k), vantat, k);
    }
    return comp;
  };
  assert.equal((await lika(["ek-4a"])).status, "active");
  await mmLarare.stopCompetition(cid);
  assert.equal((await lika(["ek-4a"])).status, "stopped");
  await mmLarare.updateCompetition(cid, { ...grund, name: "Nytt namn", participatingClassIds: ["ek-4a", "ek-5a"] });
  assert.equal((await lika(["ek-4a", "ek-5a"])).status, "stopped", "en ny klass får tävlingens läge");
  await mmLarare.resumeCompetition(cid);
  assert.equal((await lika(["ek-4a", "ek-5a"])).status, "active");
  await mmLarare.updateCompetition(cid, { ...grund, participatingClassIds: ["ek-5a"] });
  await lika(["ek-5a"]);
  await mmLarare.startNow(cid);
  await lika(["ek-5a"]);
  await aDb.doc(`mattematchKlass/${cid}_ek-5a`).delete();
  await mmLarare.finishCompetition(await mmLarare.getCompetition(cid));
  const slut = await lika(["ek-5a"]);
  assert.equal(slut.status, "finished");
  assert.ok(slut.result, "resultatet ligger bara i tävlingen");
  await assert.rejects(mmLarare.stopCompetition("ek-finns-inte"), /finns inte längre/);
});

test("Mattematchen: eleven ser sin klass, svarar, och listan har bara den egna klassen", async () => {
  await somLarare();
  const nu = Date.now();
  const cid = await mmLarare.createCompetition({
    name: "Mattematchen juni", startMs: nu - MIN, endMs: nu + 60 * MIN, participatingClassIds: ["ek-4a", "ek-5a"],
  });
  const poang = { "ek-kompis": ["ek-4a", 7], "ek-annan": ["ek-5a", 9] };
  for (const [uid, [classId, correct]] of Object.entries(poang)) {
    await aDb.doc(`mathCompetitions/${cid}/scores/${uid}`).set({ uid, classId, name: uid, correct });
  }

  await somElev("ek-elev");
  const mm = await mattematchForMe("ek-elev");
  assert.deepEqual([mm.competition.id, mm.classId, mm.competition.participatingClassIds], [cid, "ek-4a", ["ek-4a"]]);
  assert.equal("result" in mm.competition, false);
  const { default: MULT } = await import("../src/live/modes/multiplication-0-10.js");
  const { newAttemptId } = await import("../src/mult/attempt-id.js");
  const question = MULT.createSource().next();
  const attempt = { attemptId: newAttemptId(), question, result: MULT.checkAnswer(question, String(question.a * question.b)) };
  assert.equal(attempt.result.correct, true);
  await mmElev.submitAnswer({ competition: mm.competition, classId: mm.classId, uid: "ek-elev", name: "ek-elev", attempt });
  assert.equal((await mmElev.loadMyStats(cid, "ek-elev")).correct, 1);
  const topp = await mmElev.loadKlassTopp(cid, mm.competition.participatingClassIds);
  assert.deepEqual(topp.map((r) => [r.uid, r.rank]), [["ek-kompis", 1], ["ek-elev", 2]]);

  // Läraren avslutar medan eleven är inne: tävlingen försvinner och sidan får veta det.
  const byten = [];
  const av = onMattematchChange((ny) => byten.push(ny));
  await aDb.doc(`mattematchKlass/${cid}_ek-4a`).update({ status: "finished" });
  await vantaTills(() => byten.length > 0, "bytet når sidan");
  assert.deepEqual(byten, [null]);
  assert.equal(await mattematchForMe("ek-elev"), null);
  av();
  stopMattematchWatch();
  await aDb.doc(`mattematchKlass/${cid}_ek-4a`).update({ status: "active" });
  await data.logout();

  await somElev("ek-bada");
  let bada = null;
  await vantaTills(async () => {
    bada = await mattematchForMe("ek-bada");
    return bada?.competition.participatingClassIds.length === 2;
  }, "båda klassernas kopior blir en tävling");
  assert.deepEqual((await mmElev.loadKlassTopp(cid, bada.competition.participatingClassIds)).map((r) => r.uid), ["ek-annan", "ek-kompis", "ek-elev"]);
  stopMattematchWatch();
  await data.logout();

  for (const uid of ["ek-klasslos", "ek-gammal"]) {
    await somElev(uid);
    assert.equal(await mattematchForMe(uid), null);
    assert.deepEqual(await mmElev.loadKlassTopp(cid, []), []);
    stopMattematchWatch();
    await data.logout();
  }
});

test("pokalerna: egna och klasskamraters, inget läsfel utan dokument", async () => {
  await aDb.doc("hittaRattPokaler/ek-kompis").set({ packs: { "sverige-stader": { titel: "Städer", typ: "point" } } });
  await somElev("ek-elev");
  invalideraPokaler();
  assert.equal((await laddaHusPokaler({ uid: "ek-kompis" })).pokaler.size, 1);
  assert.equal((await laddaHusPokaler({ uid: "ek-elev" })).pokaler.size, 0);
  await data.logout();
  for (const uid of ["ek-klasslos", "ek-gammal"]) {
    await somElev(uid);
    assert.equal((await laddaHusPokaler({ uid })).pokaler.size, 0);
    await data.logout();
  }
});
