// ============================================================================
// Lärarsidans sökning (#998) i den riktiga menyn, med minnes-Firestore och en påhittad inloggning:
//   * två lärare i samma flik: inget från den första finns kvar för den andra
//   * en del som läraren har fällt ihop öppnas igen av en sökning
// Körs med: node --test
// ============================================================================

import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";
import { installeraHtml } from "./helpers/larare-html-dom.js";
import { klick, lugn } from "./helpers/larare-ui-dom.js";
import { El, Handelse } from "./helpers/prov-mini-dom.js";

const fs = await installeraMinnesFirestore();
const stubbe = globalThis.__ppStub;

// Inloggningen byts med loggaIn(), och klasslistan kan fås att inte gå att läsa.
const konto = globalThis.__konto = { auth: { currentUser: null }, byt: null, trasig: false };
const js = (kod) => `data:text/javascript,${encodeURIComponent(kod)}`;
const AUTH = js(`const k = globalThis.__konto;
export const getAuth = () => k.auth, onAuthStateChanged = (_, fn) => { k.byt = fn; }, signOut = async () => { k.auth.currentUser = null; await k.byt(null); };
export const signInWithEmailAndPassword = async () => {}, setPersistence = async () => {}, indexedDBLocalPersistence = {}, browserSessionPersistence = {};`);
const LAGER = js(`import * as fs from ${JSON.stringify(new URL("../preview/mina-klasser-stubs/fb-firestore.js", import.meta.url).href)};
export * from ${JSON.stringify(new URL("../preview/mina-klasser-stubs/fb-firestore.js", import.meta.url).href)};
export const getDocs = async (q) => { if (globalThis.__konto.trasig && q.path === "classes") throw new Error("nätet är borta"); return fs.getDocs(q); };`);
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
Object.assign(globalThis.window, { __ppStub: stubbe, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
const adress = globalThis.location = globalThis.window.location = {
  origin: "http://localhost", pathname: "/", hash: "", get href() { return `http://localhost/${this.hash}`; },
};
globalThis.history = globalThis.window.history = { state: null, replaceState(_s, _t, url) { adress.hash = url; } };
const forst = globalThis.setInterval;
globalThis.setInterval = (...a) => { const t = forst(...a); t.unref?.(); return t; };

const { signOutCurrent } = await import("../src/auth.js");
const { clearClassCache } = await import("../src/data-classes.js");
const { visaRam } = await import("../src/larare-ram/ram.js");

const vanta = async (klart, vad) => {
  for (let i = 0; i < 400; i++) { if (klart()) return; await new Promise((r) => setTimeout(r, 5)); }
  assert.fail(`väntade förgäves på: ${vad}`);
};
const lararen = (uid, claims = { teacher: true, role: "arskurs" }) => ({ uid, getIdTokenResult: async () => ({ claims }) });
const loggaIn = async (uid, claims) => { konto.auth.currentUser = lararen(uid, claims); await konto.byt(konto.auth.currentUser); };

const falt = () => doc.body.querySelector(".lm-sokfalt");
const traffar = () => doc.body.querySelectorAll(".lm-traff").map((e) => e.textContent);
const klasserna = () => doc.body.querySelectorAll(".lm-klassknapp").map((e) => e.getAttribute("data-klass"));
/** Sökningen är klar: träffar, eller beskedet att inget hittades. */
const klarsokt = () => { const b = doc.body.querySelector(".lm-sokbesked").textContent; return !/Läser|Söker/.test(b) && (traffar().length > 0 || !!b); };
const skriv = async (text) => { falt().value = text; falt().dispatchEvent(new Handelse("input")); await vanta(klarsokt, `sökningen på ${text}`); };
const ctx = (app) => ({ app, renderTopbar() {}, go(hash) { adress.hash = hash; } });

beforeEach(async () => {
  konto.trasig = false;
  clearClassCache();
  adress.hash = "#/larare/hem";
  for (const [id, elever] of [["4a", ["alva"]], ["4b", ["cleo"]], ["5a", ["dante"]]]) {
    await fs.setDoc(fs.doc(fs.db, `classes/${id}`), { name: id.toUpperCase(), studentIds: elever });
    for (const e of elever) await fs.setDoc(fs.doc(fs.db, `students/${e}`), { namn: e[0].toUpperCase() + e.slice(1), username: e });
  }
  await fs.setDoc(fs.doc(fs.db, "teacherAccounts/ett"), { displayName: "Lärare ett", active: true, classIds: ["4a", "4b"] });
  await fs.setDoc(fs.doc(fs.db, "teacherAccounts/tva"), { displayName: "Lärare två", active: true, classIds: ["5a"] });
});
afterEach(async () => { signOutCurrent(); await lugn(); });

describe("två årskurskonton i samma flik", () => {
  /** Lärare ett söker Cleo i 4B och väljer ingen träff. */
  async function forsta() {
    await loggaIn("ett");
    await visaRam(ctx(), "hem");
    await vanta(() => klasserna().length === 2, "klasserna till lärare ett");
    await skriv("cleo");
    klick(doc.body.querySelectorAll(".lm-traff").find((e) => /eleverna i 4B/.test(e.textContent)));
    await vanta(() => traffar().some((t) => /^Cleo/.test(t)), "Cleo i 4B");
  }
  it("menyn och det sökta försvinner redan när lärare ett loggar ut", async () => {
    await forsta();
    await signOutCurrent();
    assert.equal(!!falt(), false); // aldrig själva elementet: faller testet skrivs hela mini-DOM:en ut
  });
  it("lärare två ser bara sin egen klass, och inget av det som söktes", async () => {
    await forsta();
    await signOutCurrent();
    await loggaIn("tva");
    await visaRam(ctx(), "hem");
    await vanta(() => klasserna().length, "klasserna till lärare två");
    assert.deepEqual(klasserna(), ["5a"]);
    assert.equal(falt().value, "");
    await skriv("cle");
    assert.match(doc.body.querySelector(".lm-sokbesked").textContent, /^Inget hittades/);
    assert.ok(!traffar().some((t) => /Cleo|4A|4B/.test(t)), traffar().join(" | "));
  });
  it("kontot byts utan utloggning emellan: samma sak", async () => {
    await forsta();
    await loggaIn("tva");
    await visaRam(ctx(), "hem");
    await vanta(() => klasserna().length, "klasserna till lärare två");
    assert.deepEqual([klasserna(), falt().value], [["5a"], ""]);
  });
  it("lärare tvås klasser går inte att läsa: då syns inga, inte lärare etts", async (t) => {
    await forsta();
    await signOutCurrent();
    clearClassCache();
    konto.trasig = true;
    const varnat = t.mock.method(console, "warn", () => {});
    await loggaIn("tva");
    await visaRam(ctx(), "hem");
    await vanta(() => varnat.mock.calls.some((c) => /klasserna kunde inte läsas/.test(c.arguments[0])), "läsningen gick fel");
    assert.deepEqual(klasserna(), []);
    await skriv("cleo");
    assert.ok(!traffar().some((x) => /Cleo|4A|4B/.test(x)), traffar().join(" | "));
  });
});

describe("en ihopfälld del öppnas igen av samma sökning", () => {
  const ALLT = { teacher: true, admin: true };
  const app = () => { const a = new El(doc, "div"); a.setAttribute("id", "app"); doc.body.append(a); return a; };
  const knappen = () => doc.body.querySelectorAll(".lu-fallknapp").at(-1);
  const oppen = () => knappen()?.getAttribute("aria-expanded");
  async function prova({ sida, till, utan, ord }) {
    await loggaIn("admin", ALLT);
    const c = ctx(app());
    adress.hash = till;
    await sida(c);
    await vanta(() => oppen() === "true" && falt() && klasserna().length > 0, "sidan med delen öppen");
    klick(knappen());
    assert.equal(oppen(), "false");
    assert.equal(adress.hash, utan, "adressen säger som det är");
    await skriv(ord);
    falt().dispatchEvent(new Handelse("keydown", { key: "Enter" }));
    assert.equal(adress.hash, till, "adressen ändras, så sidan ritas om");
    await sida(c);
    await vanta(() => oppen() === "true", "delen öppen igen");
    // För hand åt andra hållet: den som fäller ut delen har den kvar i adressen.
    klick(knappen());
    klick(knappen());
    assert.equal(adress.hash, till);
  }
  it("Avslutade prov", async () => {
    await fs.setDoc(fs.doc(fs.db, "provTillfallen/t1"), { provId: "p", provTitel: "Rom", classId: "4a", className: "4A", status: "stangt", skapad: 1, titel: "Rom" });
    const { pageProvTillfallen } = await import("../src/prov/prov-tillfallen-sida.js");
    await prova({ sida: pageProvTillfallen, till: "#/larare/prov/tillfallen?oppen=avslutade", utan: "#/larare/prov/tillfallen", ord: "avslutade prov" });
  });
  it("Tidigare frågor", async () => {
    await fs.setDoc(fs.doc(fs.db, "fragestunder/f1"), { titel: "Rösta", classId: "4a", status: "stangd", skapad: 1, fragor: [] });
    const { pageLarareFraga } = await import("../src/fraga/larare/page-larare-fraga.js");
    await prova({ sida: pageLarareFraga, till: "#/larare/fraga?oppen=tidigare", utan: "#/larare/fraga", ord: "tidigare frågor" });
  });
});
