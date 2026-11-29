// ============================================================================
// Matchdagen: namne-spelare i 4B (#919) – skriptet mot emulatorn och elevens skrivningar mot reglerna.
// ----------------------------------------------------------------------------
// Seed: klassen 4B med elever ur listan (klubbar i matchdagen/{uid}), en med fulla reserver (Elsa),
// en utan klubb (Hiyab), en saknas i klassen (Rivan), två som heter Penny, en Salihom som redan har en
// slumpad "Salihom …", och en David i 4A som inte ska få något. Sedan körs det RIKTIGA skriptet
// admin/md-namne-spelare-4b.mjs: torrt, --skarpt, torrt igen (0 kvar). Därefter elevens skrivningar
// som i appen (md-data.js sparaTrupp/sparaMatch: hela karriären utan klubb, mergeFields) mot reglerna:
//   • spelaren byts in (bytIn) och tränas i ett läger (st/xp upp)
//   • ett köp med fulla reserver släpper en köpt reserv – aldrig namne-spelaren
//   • en GAMMAL lokal karriär (kön i md-lokal.js, från före skriptet) raderar inte spelaren: den
//     nekas, och md-spara.js hamtaKarriar/sparaKon lägger kön ovanpå serverns trupp – matchen sparas
//   • en gammal öppen flik nekas tills karriären läses om – sedan går det
// Projektet är admin/_shared.mjs PROJECT_ID (skriptet initierar Admin SDK med det mot emulatorn).
// Körs av `npm run test:rules` (emulatorn, FIRESTORE_EMULATOR_HOST).
// ============================================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import { createRulesEnv } from "./helpers/rules-env.js";
import { matchKlar, nyKarriar, pokalerFranDok, pokalerTillDok } from "../src/matchdagen/delat/md-sasong.js";
import { bytIn, kop, kopInfo, lagerNyckel, lagerResultat, lagerStart, marknadFranDok, marknadTillDok } from "../src/matchdagen/delat/md-trupp.js";
import { skapaPrng } from "../src/matchdagen/delat/md-prng.js";
import { laggIKo, lasOsparad } from "../src/matchdagen/md-lokal.js";
import { hamtaKarriar } from "../src/matchdagen/md-spara.js";

const PROJEKT = "pluggportalen-so-2026"; // admin/_shared.mjs PROJECT_ID
const ROT = fileURLToPath(new URL("..", import.meta.url));
const NU = Date.UTC(2026, 10, 29, 9);
const STAT = { skott: 5, skottPaMal: 3, pass: 12, passOk: 9, tacklingar: 6, vunnaBollar: 4, raddningar: 2, horner: 1, derasSkott: 3,
  fragor: 28, ratt: 20, perKalla: { "tabell:7": { fragor: 28, ratt: 20 } }, sekunder: 420 };
const res = (oss, dem) => ({ oss, dem, utfall: oss > dem ? "vinst" : oss < dem ? "forlust" : "oavgjort", mal: [], stat: STAT });
const kopia = (v) => JSON.parse(JSON.stringify(v));
const kopt = (i, pos = "FÖR") => ({ id: `kk${i}`, namn: `Köpt Spelare${i}`, pos, nr: 40 + i, st: 2, xp: 0 });

// md-data.js: KARRIAR_FALT utan klubb, marknaden och pokalerna som rader, senast = serverns tid, mergeFields.
const MATCH_FALT = ["version", "div", "sasong", "kassa", "trupp", "reserver", "marknad", "lager", "liga", "kval", "cup", "pokaler", "rekord", "summa", "senaste", "sasonger", "dagar", "mastarcup", "klubbhistorik"];
const TILL_DOK = { marknad: marknadTillDok, pokaler: pokalerTillDok };
function utanKlubb(K) {
  const d = Object.fromEntries(MATCH_FALT.filter((k) => K[k] !== undefined).map((k) => [k, TILL_DOK[k] ? TILL_DOK[k](K[k]) : K[k]]));
  return { ...kopia(d), senast: serverTimestamp() };
}
const franDok = (d) => (d ? { ...d, marknad: marknadFranDok(d.marknad), pokaler: pokalerFranDok(d.pokaler) } : d);
const dok = (K) => ({ ...kopia(K), marknad: marknadTillDok(K.marknad), pokaler: pokalerTillDok(K.pokaler), senast: new Date() });

let env;
const ref = (db, uid) => doc(db, "matchdagen", uid);
const elev = (uid) => env.elev(uid);
const sparaTrupp = (uid, K) => { const d = utanKlubb(K); return setDoc(ref(elev(uid), uid), d, { mergeFields: Object.keys(d) }); };
async function sparaMatch(uid, K, matchId, match) {
  const db = elev(uid);
  const b = writeBatch(db);
  const d = utanKlubb(K);
  b.set(ref(db, uid), d, { mergeFields: Object.keys(d) });
  b.set(doc(db, "matchdagen", uid, "matcher", matchId), { ...match, datum: serverTimestamp() });
  await b.commit();
}
const lasKarriar = async (uid) => franDok((await getDoc(ref(elev(uid), uid))).data());
const lasAdmin = async (uid) => { let d; await env.seed(async (db) => { d = (await getDoc(ref(db, uid))).data(); }); return d; };

/** En klubb efter en spelad omgång (lägret ledigt, marknaden lottad). */
function klubb(fro, over = {}) {
  const r = skapaPrng(`namne-919-${fro}`).tal;
  const K0 = nyKarriar({ namn: `${fro} IF`, farg: "#e8473f", rng: r });
  return { ...matchKlar(K0, { res: res(2, 1), rng: r, nu: NU, matchId: "m0" }).K, ...over };
}

const ELEVER = {
  bahja: "Bahja Ali", cindy: "cindy Berg", david: "David Ek", elsa: "Elsa Lund", hiyab: "Hiyab Tesfaye", idris: "Idris Noor",
  kayden: "Kayden Lee", mayar: "Mayar Saleh", munasar: "Munasar Omar", penny1: "Penny Holm", penny2: "Penny Dahl",
  salihom: "Salihom Abdi", noah: "Noah Karlsson",
};
const UTAN_KLUBB = new Set(["hiyab"]);
const SEED = {};
let GAMMAL_DAVID;

async function kor(...arg) {
  const { stdout } = await promisify(execFile)(process.execPath, ["admin/md-namne-spelare-4b.mjs", ...arg], { cwd: ROT, env: process.env });
  return stdout;
}

before(async () => {
  const rigg = await createRulesEnv(PROJEKT);
  env = { ...rigg, seed: (fn) => rigg.testEnv.withSecurityRulesDisabled((ctx) => fn(ctx.firestore())) };
  await env.testEnv.clearFirestore();
  for (const uid of Object.keys(ELEVER)) if (!UTAN_KLUBB.has(uid)) SEED[uid] = klubb(uid);
  SEED.elsa.reserver = [1, 2, 3, 4, 5].map((i) => kopt(i));
  SEED.cindy = { ...SEED.cindy, kassa: 9000, reserver: [1, 2, 3, 4].map((i) => kopt(i)), marknad: [{ id: "k77", namn: "Ny Mittfaltare", pos: "MIT", nr: 77, st: 3, xp: 0 }] };
  SEED.salihom.trupp[1] = { ...SEED.salihom.trupp[1], namn: "Salihom Berg" };
  SEED.david4a = klubb("david4a");
  GAMMAL_DAVID = kopia(SEED.david);
  await env.seed(async (db) => {
    await setDoc(doc(db, "classes", "c4b"), { name: "4B", studentIds: [...Object.keys(ELEVER)] });
    await setDoc(doc(db, "classes", "c4a"), { name: "4A", studentIds: ["david4a"] });
    for (const [uid, namn] of Object.entries({ ...ELEVER, david4a: "David Strand" })) await setDoc(doc(db, "students", uid), { namn, username: uid });
    for (const [uid, K] of Object.entries(SEED)) await setDoc(ref(db, uid), dok(K));
  });
});
after(async () => {
  if (env) await env.testEnv.cleanup();
});

describe("admin/md-namne-spelare-4b.mjs mot emulatorn (#919)", () => {
  it("torrkörningen listar varje elev och skriver inget", async () => {
    const ut = await kor();
    assert.match(ut, /EMULATOR/);
    assert.match(ut, /TORRKÖRNING/);
    assert.match(ut, /Klass: c4b \(4B\)/);
    for (const n of ["Bahja", "Cindy", "David", "Idris", "Kayden", "Mayar", "Munasar", "Salihom"]) assert.match(ut, new RegExp(`\\+ ${n}\\s.*läggs till`), n);
    assert.match(ut, /Elsa\s.*reserverna fulla/);
    assert.match(ut, /Hiyab\s.*ingen Matchdagen-klubb/);
    assert.match(ut, /Rivan\s.*ingen elev i 4B/);
    assert.match(ut, /Penny\s.*2 elever – hoppas över: penny1 \(Penny Holm\), penny2 \(Penny Dahl\)/);
    assert.match(ut, /Att lägga till: 8 · har redan: 0 · fulla reserver: 1 · ingen klubb: 1 · ingen elev: 1 · flera elever: 1/);
    assert.deepEqual((await lasAdmin("bahja")).reserver, []);
  });
  it("--skarpt lägger till spelaren sist i reserverna – bara för de åtta", async () => {
    const ut = await kor("--skarpt");
    assert.match(ut, /Klart: 8 spelare tillagda/);
    for (const uid of ["bahja", "cindy", "david", "idris", "kayden", "mayar", "munasar", "salihom"]) {
      const d = await lasAdmin(uid);
      const fornamn = ELEVER[uid].split(" ")[0].replace(/^./, (c) => c.toUpperCase());
      const p = d.reserver.at(-1);
      assert.deepEqual({ ...p, id: "", nr: 0 }, { id: "", namn: fornamn, pos: "ANF", nr: 0, st: 1, xp: 0, grundpelare: true, kapten: false }, uid);
      assert.equal(d.reserver.length, (SEED[uid].reserver || []).length + 1);
      assert.ok(![...d.trupp, ...d.reserver.slice(0, -1)].some((x) => x.nr === p.nr || x.id === p.id), `${uid}: unikt nr och id`);
      assert.deepEqual(d.trupp, kopia(SEED[uid].trupp), `${uid}: truppen orörd`);
      assert.equal(d.kassa, SEED[uid].kassa);
    }
    assert.equal((await lasAdmin("cindy")).reserver[0].namn, "Köpt Spelare1");
    for (const uid of ["elsa", "penny1", "penny2", "noah", "david4a"]) {
      assert.deepEqual((await lasAdmin(uid)).reserver, kopia(SEED[uid].reserver), uid);
    }
    assert.equal(await lasAdmin("hiyab"), undefined);
  });
  it("en ny torrkörning visar 0 att lägga till (idempotent)", async () => {
    const ut = await kor();
    assert.match(ut, /Att lägga till: 0 · har redan: 8 · fulla reserver: 1/);
    assert.match(ut, /= Bahja\s.*har redan spelaren/);
    const igen = await kor("--skarpt");
    assert.match(igen, /Klart: 0 spelare tillagda/);
    assert.equal((await lasAdmin("bahja")).reserver.length, 1);
  });
});

describe("elevens skrivningar mot reglerna efter skriptet (#919)", () => {
  it("Bahja byter in spelaren och tränar hen i ett läger (st/xp upp)", async () => {
    let K = await lasKarriar("bahja");
    const namne = K.reserver.find((p) => p.namn === "Bahja");
    const anf = K.trupp.find((p) => p.pos === "ANF");
    K = bytIn(K, namne.id, anf.id);
    await assertSucceeds(sparaTrupp("bahja", K));
    K = lagerStart(K);
    await assertSucceeds(sparaTrupp("bahja", K));
    const svar = [true, true, true, true, true, false, true, true].map((ratt) => ({ ratt }));
    const ut = lagerResultat(K, { nyckel: lagerNyckel(K), spelareId: namne.id, svar, nu: NU });
    await assertSucceeds(sparaTrupp("bahja", ut.K));
    const d = await lasKarriar("bahja");
    const p = d.trupp.find((x) => x.id === namne.id);
    assert.deepEqual([p.namn, p.st, p.xp], ["Bahja", 2, 34]); // 7 × 12 = 84: 50 till 2★, 34 kvar
    assert.ok(d.reserver.some((x) => x.id === anf.id), "anfallaren sitter bland reserverna");
    // och tillbaka – en reserv kan bytas in igen
    await assertSucceeds(sparaTrupp("bahja", bytIn(d, anf.id, namne.id)));
  });
  it("Cindy (fulla reserver efter skriptet) köper – en köpt reserv släpps, aldrig namne-spelaren", async () => {
    const K = await lasKarriar("cindy");
    assert.equal(K.reserver.length, 5);
    const namne = K.reserver.find((p) => p.namn === "Cindy");
    const info = kopInfo(K, "k77");
    assert.equal(info.kan, true);
    assert.equal(info.masteSlappa, true);
    assert.ok(!info.slappbara.some((p) => p.id === namne.id));
    // Förbi appen: släpp namne-spelaren i köpet → nekas (en grundpelare lämnar aldrig klubben).
    // Samma köp, men kk1 står kvar och namne-spelaren är borta – kassan utan någon återbetalning alls.
    const ratt = kop(K, "k77", { slapp: "kk1" }).K;
    const fusk = { ...ratt, kassa: K.kassa - info.kostnad, reserver: ratt.reserver.map((p) => (p.id === namne.id ? K.reserver[0] : p)) };
    assert.equal(fusk.reserver[0].id, "kk2");
    assert.ok(fusk.reserver.some((p) => p.id === "kk1") && !fusk.reserver.some((p) => p.id === namne.id));
    await assertFails(sparaTrupp("cindy", fusk));
    await assertSucceeds(sparaTrupp("cindy", ratt));
    const d = await lasKarriar("cindy");
    assert.ok(d.reserver.some((p) => p.id === namne.id && p.grundpelare === true));
    assert.equal(d.reserver.length, 5);
    assert.ok(!d.reserver.some((p) => p.id === "kk1"));
    assert.equal(d.trupp[info.index].id, "k77");
  });
  it("Kayden kan inte ta bort spelaren ur reserverna (förbi appen)", async () => {
    const K = await lasKarriar("kayden");
    await assertFails(sparaTrupp("kayden", { ...K, reserver: K.reserver.filter((p) => p.namn !== "Kayden") }));
  });
  it("Davids gamla lokala kö (från före skriptet) raderar inte spelaren och fastnar inte", async () => {
    // Datorn spelade en match offline FÖRE skriptet: kön i md-lokal.js har den gamla karriären.
    const r = skapaPrng("namne-919-kö").tal;
    const m = matchKlar(GAMMAL_DAVID, { res: res(3, 0), rng: r, nu: NU + 3600e3, matchId: "m1" });
    const lagring = new Map();
    const S = { uid: "david", lagring: { getItem: (k) => lagring.get(k) ?? null, setItem: (k, v) => lagring.set(k, v), removeItem: (k) => lagring.delete(k) },
      data: { sparaMatch, lasKarriar } };
    laggIKo(S.lagring, "david", { K: m.K, matchId: "m1", match: m.match });
    // Som den är nekas den gamla karriären (spelaren skulle lämna klubben).
    await assertFails(sparaMatch("david", m.K, "m1x", m.match));
    // Appen öppnas: hamtaKarriar väljer den lokala (fler matcher), sparaKon nekas, läser servern och lägger kön ovanpå.
    const K = await hamtaKarriar(S);
    assert.equal(lasOsparad(S.lagring, "david"), null, "kön är tom");
    assert.ok(K.reserver.some((p) => p.namn === "David"), "spelaren finns i appens karriär");
    const d = await lasKarriar("david");
    assert.equal(d.summa.matcher, GAMMAL_DAVID.summa.matcher + 1, "matchen sparades");
    assert.ok(d.reserver.some((p) => p.namn === "David" && p.grundpelare === true), "spelaren finns kvar på servern");
    assert.ok((await getDoc(doc(elev("david"), "matchdagen", "david", "matcher", "m1"))).exists());
    // Och nästa byte går fram med den karriär appen nu har.
    await assertSucceeds(sparaTrupp("david", bytIn(K, K.reserver.find((p) => p.namn === "David").id, K.trupp.find((p) => p.pos === "ANF").id)));
  });
  it("en gammal öppen flik (Idris) nekas – efter omläsning går bytet och lägret", async () => {
    const gammal = kopia(SEED.idris);
    await assertFails(sparaTrupp("idris", lagerStart(gammal)));
    const K = await lasKarriar("idris");
    const namne = K.reserver.find((p) => p.namn === "Idris");
    const inne = bytIn(K, namne.id, K.trupp[6].id);
    await assertSucceeds(sparaTrupp("idris", inne));
    await assertSucceeds(sparaTrupp("idris", lagerStart(inne)));
  });
});
