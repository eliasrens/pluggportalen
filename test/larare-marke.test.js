// ============================================================================
// Märket "att rätta" i lärarsidans meny (#999), med minnes-Firestore och en påhittad inloggning:
//   * rättningen ändrar märket på sidan man står på, utan en enda läsning till
//   * ett prov som var färdigt och får något att rätta igen: en fråga
//   * ett svar som var på väg när rättningen sparades skriver inte tillbaka det gamla antalet
// Körs med: node --test
// ============================================================================

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";
import { installeraHtml } from "./helpers/larare-html-dom.js";
import { El, Handelse } from "./helpers/prov-mini-dom.js";

const fs = await installeraMinnesFirestore();
const stubbe = globalThis.__ppStub;
const konto = globalThis.__konto = { auth: { currentUser: null }, byt: null, hall: null }; // hall = håll nästa svar om proven
const js = (kod) => `data:text/javascript,${encodeURIComponent(kod)}`;
const AUTH = js(`const k = globalThis.__konto;
export const getAuth = () => k.auth, onAuthStateChanged = (_, fn) => { k.byt = fn; }, signOut = async () => { k.auth.currentUser = null; await k.byt(null); };
export const signInWithEmailAndPassword = async () => {}, setPersistence = async () => {}, indexedDBLocalPersistence = {}, browserSessionPersistence = {};`);
const STUBBE = JSON.stringify(new URL("../preview/mina-klasser-stubs/fb-firestore.js", import.meta.url).href);
const LAGER = js(`import * as fs from ${STUBBE};
export * from ${STUBBE};
export const getDocs = async (q) => { const svar = await fs.getDocs(q), k = globalThis.__konto, hall = q.path === "provTillfallen" && k.hall; if (hall) { k.hall = null; await hall; } return svar; };`);
register(js(`export async function resolve(spec, ctx, next) {
  if (spec.endsWith("/firebase-auth.js")) return { shortCircuit: true, url: ${JSON.stringify(AUTH)} };
  if (spec.endsWith("/firebase-firestore.js")) return { shortCircuit: true, url: ${JSON.stringify(LAGER)} };
  return next(spec, ctx);
}`));

const { doc } = await installeraHtml();
const ladda = El.prototype.append;
doc.head = new El(doc, "head");
doc.head.append = function (...ns) { ladda.apply(this, ns); for (const n of ns) queueMicrotask(() => n.dispatchEvent(new Handelse("load"))); };
doc.getElementById = (id) => doc.body.querySelectorAll("div").find((e) => e.getAttribute("id") === id) || null;
doc.querySelector = (s) => doc.body.querySelector(s);
doc.querySelectorAll = () => []; // inga rutor ovanpå sidan (kontobyte.js)
Object.assign(globalThis.window, { __ppStub: stubbe, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
const adress = globalThis.location = globalThis.window.location = {
  origin: "http://localhost", pathname: "/", hash: "#/larare/prov/ratta", get href() { return `http://localhost/${this.hash}`; },
};
globalThis.history = globalThis.window.history = { state: null, replaceState(_s, _t, url) { adress.hash = url; } };
const forst = globalThis.setInterval;
globalThis.setInterval = (...a) => { const t = forst(...a); t.unref?.(); return t; };

const { signOutCurrent } = await import("../src/auth.js");
const { clearClassCache } = await import("../src/data-classes.js");
const { visaRam } = await import("../src/larare-ram/ram.js");
const { attRattaCache, glomAttRatta, raderEfter } = await import("../src/prov/prov-raknare.js");
const { sparaRattningar, lamnaTillbaka, angraTillbaka } = await import("../src/prov/prov-rattning-data.js");

const marken = () => doc.body.querySelectorAll(".lm-antal").map((m) => (m.hidden ? "" : m.textContent));
const vila = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const vanta = async (text) => {
  for (let i = 0; i < 200; i++) { if (marken().length && marken().every((m) => m === text)) return; await vila(5); }
  assert.fail(`märket blev inte "${text}": ${marken().join(" | ")}`);
};
const lasningar = () => stubbe.rakna.logg.filter((l) => l.startsWith("las "));
const ctx = { renderTopbar() {}, go(hash) { adress.hash = hash; } };
const status = (antal, rattade) => ({ antal, rattade, tillbaka: 0 });
const tillfalle = (id, antal, rattade, classId = "4a") => fs.setDoc(fs.doc(fs.db, `provTillfallen/${id}`),
  { classId, provNamn: id, status: "stangt", rattStatus: status(antal, rattade), attRatta: antal > rattade });

beforeEach(async () => {
  signOutCurrent();
  await vila();
  clearClassCache();
  for (const id of ["4a", "4b"]) await fs.setDoc(fs.doc(fs.db, `classes/${id}`), { name: id.toUpperCase(), studentIds: [] });
  await fs.setDoc(fs.doc(fs.db, "teacherAccounts/ett"), { displayName: "Lärare ett", active: true, classIds: ["4a", "4b"] });
  await tillfalle("vikingar", 5, 2);
  await tillfalle("brak", 4, 0, "4b");
  await tillfalle("klart", 3, 3);
  konto.auth.currentUser = { uid: "ett", getIdTokenResult: async () => ({ claims: { teacher: true, role: "arskurs" } }) };
  await konto.byt(konto.auth.currentUser);
  await visaRam(ctx, "prov");
  await vanta("7 att rätta");
  stubbe.rakna.logg.length = 0;
});

describe("märket medan läraren står kvar på rättningen", () => {
  it("minskar när en rättning sparas och när provet är klart, utan läsningar", async () => {
    await sparaRattningar("vikingar", { e1: { poang: 1 } }, status(5, 3));
    await vanta("6 att rätta");
    await sparaRattningar("vikingar", { e2: { poang: 1 } }, status(5, 5));
    await vanta("4 att rätta");
    await sparaRattningar("brak", {}, status(4, 4));
    await vanta("");
    assert.deepEqual(lasningar(), []);
  });
  it("följer med när proven lämnas tillbaka och ångras, utan läsningar", async () => {
    await lamnaTillbaka("vikingar", { e1: { poang: 1 } }, status(5, 4));
    await vanta("5 att rätta");
    await angraTillbaka("vikingar", "e1", status(5, 3));
    await vanta("6 att rätta");
    assert.deepEqual(lasningar(), []);
  });
  it("en sparning som inte ändrar räknarna rör inte märket", async () => {
    await sparaRattningar("vikingar", { e1: { poang: 1 } });
    await vila();
    assert.deepEqual([...new Set(marken())], ["7 att rätta"]);
    assert.deepEqual(lasningar(), []);
  });
  it("ett färdigt prov som får något att rätta igen: en fråga, och sedan ingen mer", async () => {
    await sparaRattningar("klart", { e1: { poang: null } }, status(3, 2));
    await vanta("8 att rätta");
    const efter = lasningar().length;
    assert.equal(efter > 0 && lasningar().every((l) => l.includes("provTillfallen")), true, lasningar().join(" | "));
    await sparaRattningar("klart", { e1: { poang: 1 } }, status(3, 3));
    await vanta("7 att rätta");
    assert.equal(lasningar().length, efter);
  });
  it("nästa sida läser om, som förut", async () => {
    await sparaRattningar("vikingar", {}, status(5, 5));
    await vanta("4 att rätta");
    await tillfalle("brak", 4, 1, "4b"); // en kollega rättade
    await visaRam(ctx, "hem");
    await vanta("3 att rätta");
  });
  it("ett svar som var på väg när rättningen sparades skriver inte över", async () => {
    glomAttRatta();
    let slapp;
    konto.hall = new Promise((ok) => { slapp = ok; });
    await visaRam(ctx, "prov");
    for (let i = 0; i < 200 && konto.hall; i++) await vila(5);
    assert.equal(konto.hall, null, "svaret är läst men hålls");
    await sparaRattningar("vikingar", {}, status(5, 5));
    await vanta("4 att rätta");
    slapp();
    await vila();
    assert.deepEqual([...new Set(marken())], ["4 att rätta"]);
    await sparaRattningar("brak", {}, status(4, 1)); // räknas ur det nya svaret, inte det gamla
    await vanta("3 att rätta");
  });
  it("efter utloggningen finns inga rader kvar, och ingen meny som lyssnar", async () => {
    assert.ok(attRattaCache.rader.length);
    signOutCurrent();
    assert.equal(attRattaCache.rader, null);
    glomAttRatta({ id: "vikingar", rattStatus: status(5, 1) });
    await vila();
    assert.deepEqual(lasningar(), []);
  });
});

it("raderEfter: när frågan slog i taket läses inget om för ett prov utanför", () => {
  const rader = Object.assign([{ id: "a", antal: 2 }], { fler: true });
  assert.equal(raderEfter(rader, { id: "b", rattStatus: status(3, 1) }), rader);
  assert.equal(raderEfter(rader, { id: "a", rattStatus: status(3, 2) }).fler, true);
});
