// ============================================================================
// En lärarsida som laddas klart sent (#999) får inte lägga sig över sidan läraren gått vidare
// till. Hela appen (src/app.js med routern) körs i mini-DOM:en med minnes-Firestore och en
// påhittad inloggning. En modul i `hallna` laddas inte klart förrän testet släpper den.
//   * Hem och sedan Ny läxa: formuläret och det som skrivits står kvar
//   * samma sak för rättningen, adminbeskedet, projektorvyerna och när laddningen misslyckas
//   * en sida som öppnas igen på samma adress ritas
// Och rättningen och översikten utan ?t= i adressen: ett besked på svenska, utan läsning.
// Körs med: node --test
// ============================================================================

import { before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";
import { installeraHtml } from "./helpers/larare-html-dom.js";
import { El, Handelse } from "./helpers/prov-mini-dom.js";

const fs = await installeraMinnesFirestore();
const konto = globalThis.__konto = { auth: { currentUser: null }, byt: [] };
const js = (kod) => `data:text/javascript,${encodeURIComponent(kod)}`;
const AUTH = js(`const k = globalThis.__konto;
export const getAuth = () => k.auth, onAuthStateChanged = (_, fn) => { k.byt.push(fn); }, signOut = async () => {};
export const signInWithEmailAndPassword = async () => {}, createUserWithEmailAndPassword = async () => {}, setPersistence = async () => {}, indexedDBLocalPersistence = {}, browserSessionPersistence = {};`);

// De hållna modulerna får en väntan först: import() svarar när testet har släppt dem.
const HALLNA = ["teacher-hem.js", "prov-ratta-sida.js", "teacher-gate.js", "laxl-visa.js", "projector.js", "fkp-projektor.js", "teacher-hjalp.js", "page-larare-prov.js", "teacher-mina-klasser.js"];
const hallna = globalThis.__hallna = {};
for (const namn of HALLNA) hallna[namn] = Promise.withResolvers();
register(js(`const HALLNA = ${JSON.stringify(HALLNA)};
export async function resolve(spec, ctx, next) {
  if (spec.endsWith("/firebase-auth.js")) return { shortCircuit: true, url: ${JSON.stringify(AUTH)} };
  return next(spec, ctx);
}
export async function load(url, ctx, next) {
  const r = await next(url, ctx), namn = HALLNA.find((n) => url.startsWith("file:") && url.endsWith("/" + n));
  return namn ? { ...r, source: "await globalThis.__hallna[" + JSON.stringify(namn) + "].promise;\\n" + r.source } : r;
}`));

const { doc } = await installeraHtml();
// --- Sidan runt om: index.html:s fasta element, adressen och händelserna ------------
const ladda = El.prototype.appendChild;
doc.head = new El(doc, "head");
doc.head.appendChild = function (n) { queueMicrotask(() => n.dispatchEvent(new Handelse("load"))); return ladda.call(this, n); };
doc.documentElement = new El(doc, "html");
doc.readyState = "complete";
doc.visibilityState = "visible";
for (const id of ["app", "hamburger", "sidebar", "sidebar-overlay", "sidebar-body", "brand"]) {
  const e = new El(doc, "div");
  e.setAttribute("id", id);
  doc.body.append(e);
}
const fasta = [...doc.body.children];
const app = fasta[0];
doc.getElementById = (id) => fasta.find((e) => e.getAttribute("id") === id) || doc.body.querySelector(`[id="${id}"]`);
doc.querySelector = (s) => doc.body.querySelector(s) || doc.head.querySelector(s);
doc.querySelectorAll = (s) => doc.body.querySelectorAll(s);

const lyssnar = {};
const fonster = {
  addEventListener: (t, f) => (lyssnar[t] ||= new Set()).add(f),
  removeEventListener: (t, f) => lyssnar[t]?.delete(f),
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  scrollTo() {}, __ppStub: globalThis.__ppStub, localStorage: globalThis.localStorage,
};
let nu = "#/larare/hjalp";
const byt = (till) => {
  const hash = till.startsWith("#") ? till : `#${till}`, oldURL = adress.href;
  if (hash === nu) return;
  nu = hash;
  setTimeout(() => [...(lyssnar.hashchange || [])].forEach((f) => f({ oldURL, newURL: adress.href })), 0);
};
const adress = { origin: "http://localhost", pathname: "/", search: "", get hash() { return nu; }, set hash(h) { byt(h); }, replace: byt, get href() { return `http://localhost/${nu}`; } };
const historik = { state: null, replaceState(_s, _t, url) { nu = url.slice(url.indexOf("#")); }, pushState(_s, _t, url) { nu = url.slice(url.indexOf("#")); } };
Object.assign(globalThis.window, fonster, { location: adress, history: historik });
Object.assign(globalThis, { location: adress, history: historik, addEventListener: fonster.addEventListener, removeEventListener: fonster.removeEventListener });
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
const forst = globalThis.setInterval;
globalThis.setInterval = (...a) => { const t = forst(...a); t.unref?.(); return t; };

const vila = (ms = 30) => new Promise((r) => setTimeout(r, ms));
async function vanta(vad, villkor) {
  for (let i = 0; i < 300; i++) { if (villkor()) return; await vila(10); }
  assert.fail(`${vad} kom aldrig: ${app.textContent.slice(0, 200)}`);
}
async function loggaIn(role) {
  konto.auth.currentUser = { uid: role, getIdTokenResult: async () => ({ claims: { teacher: true, role } }) };
  for (const fn of konto.byt) await fn(konto.auth.currentUser);
}
const ga = async (hash) => { byt(hash); await vila(); };
const titel = () => app.querySelector('[data-k="titel"]');
/** Öppna `sen`, gå vidare till Ny läxa innan den har laddats och skriv en titel. */
async function skrivEfter(sen) {
  await ga(sen);
  await ga("#/larare/laxor?vy=ny");
  await vanta("formuläret", titel);
  titel().value = "Läs kapitel 3";
}
async function star(vad) {
  await vila(150);
  assert.equal(titel()?.value, "Läs kapitel 3", `${vad} lade sig över formuläret: ${app.textContent.slice(0, 120)}`);
}

before(async () => {
  for (const uid of ["admin", "arskurs"]) await fs.setDoc(fs.doc(fs.db, `teacherAccounts/${uid}`), { displayName: uid, active: true, role: uid, classIds: ["4a"] });
  await fs.setDoc(fs.doc(fs.db, "classes/4a"), { name: "4A", studentIds: [] });
  await import("../src/app.js");
  await loggaIn("admin");
});
beforeEach(async () => { doc.body.append(...fasta); await loggaIn("admin"); await ga("#/larare/laxor"); });

describe("en lärarsida som laddas klart sent", () => {
  for (const [vad, hash, modul] of [
    ["Hem", "#/larare/hem", "teacher-hem.js"],
    ["rättningen", "#/larare/prov/ratta?t=t1", "prov-ratta-sida.js"],
    ["läxan på tavlan", "#/larare/laxor/visa?id=l1", "laxl-visa.js"],
    ["Live på tavlan", "#/larare/live?id=s1", "projector.js"],
    ["frågan på tavlan", "#/larare/fraga/projektor?id=f1", "fkp-projektor.js"],
    ["klassvyn", "#/larare/klassen/hur", "teacher-mina-klasser.js"],
  ]) {
    it(`${vad} och sedan Ny läxa: formuläret och texten står kvar`, async () => {
      await skrivEfter(hash);
      hallna[modul].resolve();
      await star(vad);
    });
  }
  it("adminbeskedet och sedan Ny läxa: texten står kvar", async () => {
    await loggaIn("arskurs");
    await skrivEfter("#/larare/konton");
    hallna["teacher-gate.js"].resolve();
    await star("adminbeskedet");
    await ga("#/larare/konton");
    await vanta("adminbeskedet", () => app.textContent.includes("Det här kan bara admin göra."));
  });
  it("en laddning som misslyckas sent: felet visas inte över formuläret", async () => {
    await skrivEfter("#/larare/prov");
    hallna["page-larare-prov.js"].reject(new Error("bröts"));
    await star("felet");
    await ga("#/larare/prov");
    await vanta("felet på sidans egen adress", () => app.textContent.includes("Kunde inte ladda lärarsidan"));
  });
  it("samma adress igen innan sidan har laddats: den ritas", async () => {
    await ga("#/larare/hjalp");
    await skrivEfter("#/larare/hjalp");
    await ga("#/larare/hjalp");
    hallna["teacher-hjalp.js"].resolve();
    await vanta("guiden", () => !titel() && app.textContent.includes("Hjälp"));
  });
});

describe("ett provtillfälle utan ?t= i adressen", () => {
  for (const hash of ["#/larare/prov/ratta", "#/larare/prov/tillfalle", "#/larare/prov/ratta?t="]) {
    it(`${hash}: "Provtillfället finns inte"`, async () => {
      fs.nollstall();
      await ga(hash);
      await vanta("beskedet", () => app.textContent.includes("Provtillfället finns inte"));
      assert.deepEqual(fs.rakna.logg.filter((l) => l.includes("provTillfallen/")), [], "inget läses: ett tomt id ger ett engelskt fel från Firestore");
    });
  }
});
