// ============================================================================
// Kontokontrollen (admin/kontokontroll.mjs) mot Auth- + Firestore-EMULATORERNA.
//   * listar konton utan dokument med skapad och senast inloggad
//   * räknar elever i klass utan dokument och dokument utan username
//   * ändrar ingenting, och skriver aldrig ut lösenord
//   * avbryter utan emulator om --projekt saknas
// Körs via:  npm run test:import
// ============================================================================

import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import admin from "firebase-admin";
import { hamta, sammanstall } from "../admin/kontokontroll-core.mjs";

assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST, "kör mot emulatorn");

const SKRIPT = fileURLToPath(new URL("../admin/kontokontroll.mjs", import.meta.url));
const app = admin.initializeApp({ projectId: "pluggportalen-so-2026" }, "kontokontroll");
const auth = admin.auth(app);
const db = admin.firestore(app);

/** Kör CLI:t; `env` läggs ovanpå (undefined tar bort). */
function cli(args = [], env = {}) {
  const e = { ...process.env, ...env };
  for (const k of Object.keys(e)) if (e[k] === undefined) delete e[k];
  const r = spawnSync(process.execPath, [SKRIPT, ...args], { env: e, encoding: "utf8", timeout: 60_000 });
  return { kod: r.status, ut: r.stdout, fel: r.stderr };
}
// Utan emulator pekas nyckeln ut till en fil som inte finns – inget kan anslutas på riktigt.
const UTAN_EMULATOR = { GOOGLE_APPLICATION_CREDENTIALS: "/finns/inte.json", CLOUDSDK_CONFIG: "/finns/inte", FIRESTORE_EMULATOR_HOST: undefined, FIREBASE_AUTH_EMULATOR_HOST: undefined };

async function bild() {
  const dok = {};
  for (const c of await db.listCollections()) for (const d of (await c.get()).docs) dok[d.ref.path] = d.updateTime.toMillis();
  const konton = (await auth.listUsers(1000)).users.map((u) => [u.uid, u.email, u.disabled, u.tokensValidAfterTime]).sort();
  return { dok, konton };
}

before(async () => {
  const konto = (uid, extra = {}) => auth.createUser({ uid, email: `${uid}@elev.pluggportalen.local`, password: "Hemlis-kk", ...extra });
  await Promise.all([konto("kk-elev"), konto("kk-gammal"), konto("kk-utan"), konto("kk-iklass", { disabled: true }), konto("kk-larare"), konto("kk-claim")]);
  await auth.setCustomUserClaims("kk-claim", { teacher: true });
  await db.doc("students/kk-elev").set({ namn: "Elev", username: "kk-elev" });
  await db.doc("students/kk-gammal").set({ classIds: [] });
  await db.doc("students/kk-ingeninlogg").set({ namn: "X", username: "kk-ingeninlogg" });
  await db.doc("teacherAccounts/kk-larare").set({ role: "arskurs", active: true });
  await db.doc("classes/kk1").set({ name: "KK1", studentIds: ["kk-elev", "kk-iklass", "kk-borta"] });
  // En riktig inloggning, så att "senast inloggad" får ett värde.
  const url = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`;
  const r = await fetch(url, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "kk-utan@elev.pluggportalen.local", password: "Hemlis-kk", returnSecureToken: true }),
  });
  assert.equal(r.status, 200);
});
after(() => app.delete().catch(() => {}));

test("sammanställningen: konton utan dokument, klass utan dokument, dokument utan username", async () => {
  const r = sammanstall(await hamta({ auth, db }));
  const kk = (lista) => lista.filter((x) => x.uid.startsWith("kk-")).sort((a, b) => a.uid.localeCompare(b.uid));
  const utan = kk(r.utanDokument);
  assert.deepEqual(utan.map((k) => k.uid), ["kk-claim", "kk-iklass", "kk-utan"]);
  const [claim, iklass, u] = utan;
  assert.equal(claim.lararclaim, true);
  assert.deepEqual([iklass.avstangt, iklass.klasser], [true, ["KK1"]]);
  assert.match(u.skapad, /^\d{4}-\d\d-\d\d \d\d:\d\d$/);
  assert.match(u.senast, /^\d{4}-\d\d-\d\d \d\d:\d\d$/);
  assert.deepEqual(kk(r.klassUtanDokument), [
    { uid: "kk-borta", klasser: ["KK1"], harInloggning: false }, { uid: "kk-iklass", klasser: ["KK1"], harInloggning: true },
  ]);
  assert.deepEqual(kk(r.dokumentUtanUsername).map((x) => x.uid), ["kk-gammal"]);
  assert.deepEqual(kk(r.dokumentUtanInloggning).map((x) => x.uid), ["kk-ingeninlogg"]);
});

test("ett konto som aldrig loggat in visas som aldrig", () => {
  const metadata = { creationTime: "Sun, 06 Sep 2026 08:15:00 GMT", lastSignInTime: null };
  const r = sammanstall({ konton: [{ uid: "a", metadata }], elever: [], larare: [], klasser: [] });
  assert.deepEqual([r.utanDokument[0].skapad, r.utanDokument[0].senast], ["2026-09-06 08:15", "aldrig"]);
});

test("skriptet skriver rapporten, ändrar ingenting och visar inga lösenord", async () => {
  const fore = await bild();
  const r = cli();
  assert.equal(r.kod, 0, r.fel);
  assert.match(r.ut, /Mål: EMULATOR .* läser bara/);
  assert.match(r.ut, /kk-utan@elev\.pluggportalen\.local {2}uid kk-utan {2}skapad \d{4}-.* senast inloggad \d{4}-/);
  assert.match(r.ut, /kk-claim@.*LÄRARBEHÖRIGHET/);
  assert.match(r.ut, /Elever i en klass utan dokument i students: \d+/);
  assert.match(r.ut, /Dokument i students utan username: \d+/);
  assert.ok(!r.ut.includes("Hemlis-kk"));
  assert.deepEqual(await bild(), fore);
});

test("utan emulator krävs --projekt, och halv emulatormiljö avbryts", () => {
  const utan = cli([], UTAN_EMULATOR);
  assert.equal(utan.kod, 1);
  assert.match(utan.fel, /bara med --projekt=<projekt-id>/);
  assert.equal(utan.ut, "");
  const halv = cli([], { FIREBASE_AUTH_EMULATOR_HOST: undefined });
  assert.equal(halv.kod, 1);
  assert.match(halv.fel, /Sätt BÅDA/);
  const bada = cli(["--projekt=pluggportalen-so-2026"]);
  assert.equal(bada.kod, 1);
  assert.match(bada.fel, /emulatorn är vald/);
  // Med flaggan men utan nyckel: _shared.mjs avbryter, inget läses.
  const nyckel = cli(["--projekt=pluggportalen-so-2026"], UTAN_EMULATOR);
  assert.equal(nyckel.kod, 1);
  assert.equal(nyckel.ut, "");
});
