// ============================================================================
// Lärarsidan (#999): det som inte hann sparas före utloggningen skickas aldrig senare.
// Firestore-klienten behåller kontots kö i minnet. Därför laddas sidan om efter en lärares
// utloggning, och nästa lärare loggar in i en ny klient.
//   * den riktiga klienten (paketet firebase, utan nät): kön kommer tillbaka med kontot,
//     och är borta efter omladdningen
//   * omladdningen: väntar på utloggningen och nätet, stör ingen elev, läraren får veta det
// Ren Node, inget anrop går ut: node --test test/larare-omstart.test.js
// ============================================================================

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installera, klick, lugn } from "./helpers/larare-ui-dom.js";
import { bytKonto } from "./helpers/firebase-stub-loader.js";

const { doc } = await installera();
doc.getElementById = () => null;
const lagring = (m) => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) });
const lokal = new Map(), flik = new Map();
globalThis.localStorage = lagring(lokal);
globalThis.sessionStorage = lagring(flik);
const { signOutCurrent } = await import("../src/auth.js");
await bytKonto(null); // uppstarten är inget byte
await import("../src/teacher-role.js"); // som på lärarsidorna
const omstart = await import("../src/larare-ram/omstart.js");
const { minnsOsparat, sagOsparat } = await import("../src/larare-klassen/missat.js");
const { sparaKlart } = await import("../src/larare-ram/utloggning.js");
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");

const vila = (ms) => new Promise((r) => setTimeout(r, ms));
let omladdningar = 0, svar = async () => ({ ok: true }), vidOmladdning = () => {};
globalThis.location = { hash: "#/", pathname: "/", href: "http://x/#/", reload() { omladdningar++; vidOmladdning(); } };
globalThis.fetch = (...a) => svar(...a);
const handelser = { online: new Set(), beforeunload: new Set() };
globalThis.addEventListener = (t, f) => handelser[t]?.add(f);
globalThis.removeEventListener = (t, f) => handelser[t]?.delete(f);
/** Som loggaUt i ram.js: spegeln först, sedan Firebase. */
const loggaUt = async () => { signOutCurrent(); await vila(5); await bytKonto(null); await vila(80); };

beforeEach(async () => {
  svar = async () => ({ ok: true });
  vidOmladdning = () => {};
  await bytKonto(null);
  await vila(80);
  omladdningar = 0;
  lokal.clear();
  flik.clear();
});

const paket = await Promise.all(["firebase/app", "firebase/firestore", "@firebase/component"].map((p) => import(p))).catch(() => null);
describe("med den riktiga Firestore-klienten", { skip: !paket && "paketet firebase saknas" }, () => {
  let uid = null, nr = 0;
  const lyssnare = new Set();
  const konto = {
    getUid: () => uid, getToken: async () => uid && { accessToken: uid },
    addAuthTokenListener: (f) => { lyssnare.add(f); queueMicrotask(() => f(uid)); }, removeAuthTokenListener: (f) => lyssnare.delete(f),
  };
  const [app, fs, komponent] = paket || [];
  if (paket) app._registerComponent(new komponent.Component("auth-internal", () => konto, "PRIVATE"));
  const nyKlient = async () => {
    lyssnare.clear();
    const db = fs.getFirestore(app.initializeApp({ projectId: "demo-omstart", apiKey: "pahittad" }, `flik-${++nr}`));
    await fs.disableNetwork(db); // inget skickas härifrån
    return db;
  };
  /** Kontot i klienten och i src/auth.js. */
  const byt = async (nytt) => {
    uid = nytt;
    for (const f of lyssnare) f(uid);
    if (nytt) await bytKonto({ uid: nytt });
    else await loggaUt();
    await vila(30);
  };
  const svaret = (db) => fs.doc(db, "provResultat/dante");
  const iKon = (db) => fs.getDocFromCache(svaret(db)).then((s) => s.metadata.hasPendingWrites && s.data(), () => null);

  it("lärare A:s oskickade poäng är borta när A loggar in igen", { timeout: 20_000 }, async () => {
    let db = await nyKlient();
    let laddas;
    vidOmladdning = () => { laddas = nyKlient(); }; // en omladdning = ny sida = ny klient
    await byt("anna");
    fs.setDoc(svaret(db), { poang: 0.5 }).catch(() => {});
    await vila(30);
    assert.deepEqual(await iKon(db), { poang: 0.5 }, "väntar på att skickas");
    await byt(null);
    db = (await laddas) || db;
    await byt("bo");
    await byt("anna");
    assert.equal(await iKon(db), null, "skickas aldrig senare");
  });
  it("orsaken: samma klient skickar kön när kontot är tillbaka, så utloggningen räcker inte", { timeout: 20_000 }, async () => {
    const db = await nyKlient();
    await byt("anna");
    fs.setDoc(svaret(db), { poang: 0.5 }).catch(() => {});
    await vila(30);
    await byt(null);
    assert.equal(await iKon(db), null, "syns inte för nästa");
    await byt("anna");
    assert.deepEqual(await iKon(db), { poang: 0.5 });
  });
});

describe("omladdningen", () => {
  it("kommer efter lärarens utloggning, en gång, och först när kontot är borta", async () => {
    await bytKonto({ uid: "anna" });
    signOutCurrent();
    await vila(30);
    assert.equal(omladdningar, 0, "Firebase har inte loggat ut än");
    await bytKonto(null);
    await vila(120);
    assert.equal(omladdningar, 1);
  });
  it("utan nät: ingen felsida, men nästa lärare släpps inte in förrän sidan är omladdad", async () => {
    svar = async () => { throw new Error("nät"); };
    await bytKonto({ uid: "anna" });
    await loggaUt();
    assert.equal(omladdningar, 0);
    assert.equal(omstart.masteLaddaOm(), true);
    assert.equal(await omstart.laddaOm(), false);
    svar = async () => ({ ok: true });
    for (const f of [...handelser.online]) f();
    await vila(80);
    assert.equal(omladdningar, 1, "när nätet är tillbaka");
    const sparr = src("teacher-gate.js");
    assert.ok(sparr.indexOf("if (masteLaddaOm()) {") > 0 && sparr.indexOf("if (masteLaddaOm()) {") < sparr.indexOf("await signInTeacher("));
  });
  it("en elev som har loggat in under tiden får vara i fred", async () => {
    let slapp;
    svar = () => new Promise((r) => { slapp = () => r({ ok: true }); });
    await bytKonto({ uid: "anna" });
    await loggaUt();
    globalThis.__ppKonto = { uid: "alva", getIdTokenResult: async () => ({ claims: {} }) };
    slapp();
    await vila(80);
    assert.equal(omladdningar, 0);
  });
  it("en elevs utloggning laddar inte om", async () => {
    const elev = { uid: "alva", getIdTokenResult: async () => ({ claims: {} }) };
    globalThis.__ppKonto = elev;
    for (const f of globalThis.__ppAuthLyssnare) await f(elev);
    await loggaUt();
    assert.equal(omladdningar, 0);
    for (const f of ["app.js", "auth.js", "pages-elev.js", "data.js"]) assert.doesNotMatch(src(f), /omstart/, f);
  });
  it("tappad inloggning: beskedet finns kvar efter omladdningen, och visas en gång", async () => {
    await bytKonto({ uid: "anna" });
    await bytKonto(null);
    await vila(80);
    assert.equal(omladdningar, 1);
    assert.deepEqual([omstart.varTappad(), omstart.varTappad()], [true, false]);
  });
});

describe("läraren får veta att allt inte hann sparas", () => {
  const ruta = () => doc.body.querySelector(".kl-missat");
  it("sparaKlart svarar om allt hann fram", async () => {
    assert.equal(await sparaKlart({ spara() {}, vantaPaSkrivningar: async () => {} }), true);
    assert.equal(await sparaKlart({ spara() {}, vantaPaSkrivningar: () => new Promise(() => {}), tak: 30 }), false);
    assert.equal(await sparaKlart({ spara() { throw new Error("nej"); }, vantaPaSkrivningar: async () => {}, tak: 30 }), false);
  });
  it("vid nästa inloggning med samma konto, aldrig för någon annan, tills beskedet är stängt", async () => {
    await bytKonto({ uid: "anna" });
    minnsOsparat("anna", Date.parse("2027-01-01T10:05:00"));
    await loggaUt();
    await bytKonto({ uid: "bo" });
    sagOsparat("bo");
    assert.equal(ruta(), null);
    await loggaUt();
    await bytKonto({ uid: "anna" });
    sagOsparat("anna");
    assert.match(ruta().textContent, /Allt hann inte sparas när du loggade ut\..*1 januari.*10:05.*Kontrollera det du ändrade sist/);
    await loggaUt();
    assert.equal(ruta(), null, "borta med kontot");
    await bytKonto({ uid: "anna" });
    sagOsparat("anna");
    klick(ruta().querySelector("button"));
    await lugn();
    sagOsparat("anna");
    assert.equal(ruta(), null, "läst");
    assert.deepEqual([...lokal.keys()].filter((k) => k.includes("osparat")), []);
  });
  it("menyn minns det före utloggningen", () => {
    const ut = src("larare-ram/ram.js").slice(src("larare-ram/ram.js").indexOf("async loggaUt()"));
    assert.match(ut, /if \(!allt \|\| sparar\(\) \|\| harMissat\(\)\) minnsOsparat\(uid\);[^\n]*\n\s*signOutCurrent\(\);/);
  });
});
