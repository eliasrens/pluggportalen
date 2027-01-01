// ============================================================================
// Rigg (#982): kör HELA appen (src/app.js med riktiga auth.js, routern, porten
// och läxsidan) i en egen node-process – en process = en sidladdning. Firebase
// Auth är en styrbar fejk, Firestore minnesstubben och läxorna svarar via fetch
// (REST, som i appen) med samma nej som reglerna: bara elevens klasser, inte
// före synligFran. Körs av test/laxor-lank-982.test.js:
//   node test/helpers/laxlank-rig.mjs '{"hash":…,"inne":…,"lager":…,"steg":[…]}'
//     hash   adressen sidan laddas på
//     inne   uid som Firebase Auth återställer (null = utloggad/utgången)
//     lager  { local, session } – webblagringen från förra sidladdningen
//     steg   ["login", namn] | ["larare"] | ["avatar"] | ["loggaUt"] |
//            ["tappa"] (sessionen går ut) | ["ga", hash]
// Skriver JSON: { bilder: [{ hash, vy }] (en per steg, första = efter laddningen),
//   spar: [vy …] (allt som ritats i #app, i ordning), lager, besked (texten under
//   inloggningen, "" när porten inte visas) }
// Den som inte står i ELEVER kan logga in men har inget elevdokument.
// ============================================================================

import { register } from "node:module";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./firebase-stub-loader.js";

const { hash = "#/", inne = null, lager = {}, steg = [] } = JSON.parse(process.argv[2] || "{}");
const ELEVER = {
  alva: { namn: "Alva", klass: "4a", avatarChosen: true },
  bo: { namn: "Bo", klass: "4a", avatarChosen: true },
  cleo: { namn: "Cleo", klass: "4b", avatarChosen: true },
  ny: { namn: "Ny", klass: "4a", avatarChosen: false },
};
const LAXOR = {
  "laxa-a": { titel: "Läs om havet", classId: "4a", synligFran: "2026-01-01T00:00:00Z" },
  "laxa-dold": { titel: "Hemlig ännu", classId: "4a", synligFran: "2999-01-01T00:00:00Z" },
};

// --- DOM: varje väljare ger ett eget, återanvänt element; HTML:en sparas som text ---
const spar = [];
const vyAv = (html) => /id="remember"/.test(html) ? "inloggning"
  : /gate-panel/.test(html) ? "lararinloggning"
  : /Läxan finns inte/.test(html) ? "finns inte"
  : /lxe-rot-detalj/.test(html) ? `läxa: ${/<h1>(.*?)<\/h1>/.exec(html)?.[1]}`
  : /id="lxe-vecka-rubrik"/.test(html) ? "läxlistan"
  : /Välj din figur/.test(html) ? "avatarval"
  : /spinner/.test(html) ? "laddar" : "annat";
class El {
  constructor() {
    Object.assign(this, { html: "", barn: [], valda: new Map(), ls: {}, dataset: {}, value: "", checked: false, isConnected: true, attr: {} });
    this.style = { setProperty() {}, removeProperty() {} };
    const k = new Set();
    this.classList = { add: (...c) => c.forEach((x) => k.add(x)), remove: (...c) => c.forEach((x) => k.delete(x)), contains: (c) => k.has(c), toggle: (c, on = !k.has(c)) => (on ? k.add(c) : k.delete(c), on) };
  }
  get allt() { return this.html + this.barn.map((b) => b.allt ?? "").join("") + [...this.valda.values()].map((b) => b.barn.map((x) => x.allt ?? "").join("")).join(""); }
  get innerHTML() { return this.html; }
  set innerHTML(v) { this.html = String(v); this.barn = []; this.valda.clear(); this.ritad?.(); }
  get content() { const e = new El(); e.html = this.html; return { firstElementChild: e, childNodes: [e] }; }
  querySelector(s) { if (!this.valda.has(s)) this.valda.set(s, new El()); return this.valda.get(s); }
  querySelectorAll() { return []; }
  closest() { return null; }
  append(...n) { this.barn.push(...n); }
  appendChild(n) { this.barn.push(n); return n; }
  prepend(...n) { this.barn.unshift(...n); }
  replaceChildren(...n) { this.html = ""; this.valda.clear(); this.barn = n; this.ritad?.(); }
  replaceWith() {} remove() {} insertBefore(n) { return n; } insertAdjacentHTML() {} focus() {}
  getAttribute(k) { return this.attr[k] ?? null; }
  setAttribute(k, v) { this.attr[k] = v; }
  removeAttribute(k) { delete this.attr[k]; }
  addEventListener(t, f) { (this.ls[t] ||= []).push(f); }
  removeEventListener(t, f) { this.ls[t] = (this.ls[t] || []).filter((x) => x !== f); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
  async skicka(t) { for (const f of this.ls[t] || []) await f({ preventDefault() {}, currentTarget: this, target: this }); }
}
const idn = new Map();
const byId = (id) => { if (!idn.has(id)) idn.set(id, new El()); return idn.get(id); };
const app = byId("app");
app.ritad = () => spar.push(vyAv(app.allt));

const lagring = (start = {}) => {
  const m = new Map(Object.entries(start));
  return {
    getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k),
    clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; }, ut: () => Object.fromEntries(m),
  };
};
const satt = (namn, value) => Object.defineProperty(globalThis, namn, { value, configurable: true, writable: true });
satt("window", globalThis);
satt("localStorage", lagring(lager.local));
satt("sessionStorage", lagring(lager.session));
const fonster = {};
satt("addEventListener", (t, f) => (fonster[t] ||= new Set()).add(f));
satt("removeEventListener", (t, f) => fonster[t]?.delete(f));
let nu = hash;
const byt = (h) => {
  const ny = h.startsWith("#") ? h : `#${h}`;
  if (ny === nu) return;
  const oldURL = location.href;
  nu = ny;
  setTimeout(() => [...(fonster.hashchange || [])].forEach((f) => f({ oldURL, newURL: location.href })), 0);
};
satt("location", { get hash() { return nu; }, set hash(h) { byt(h); }, replace: byt, reload() {}, search: "", pathname: "/", get href() { return `http://app.test/${nu}`; } });
satt("document", {
  readyState: "complete", visibilityState: "visible", body: new El(), documentElement: new El(), head: new El(),
  getElementById: byId, createElement: () => new El(), createElementNS: () => new El(),
  querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {},
});
document.head.append = (...n) => n.forEach((e) => setTimeout(() => e.skicka?.("load"), 0)); // stilmallarna är framme direkt
satt("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
satt("requestAnimationFrame", () => 0);

// --- Firebase -------------------------------------------------------------------
const lyssnare = new Set();
const anvandare = (uid) => uid && {
  uid, getIdToken: async () => uid, getIdTokenResult: async () => ({ claims: uid === "larare" ? { teacher: true, admin: true } : {} }),
};
const auth = { currentUser: null };
const bytAuth = async (uid) => { auth.currentUser = anvandare(uid); await Promise.all([...lyssnare].map((f) => f(auth.currentUser))); };
globalThis.__auth = {
  auth, lyssna: (f) => { lyssnare.add(f); setTimeout(() => { auth.currentUser = anvandare(inne); f(auth.currentUser); }, 20); },
  loggaIn: async (epost) => { const uid = epost.split("@")[0]; await bytAuth(uid); return { user: auth.currentUser }; },
  loggaUt: () => bytAuth(null),
};
installeraFirebaseStubbe();
installeraWebbStubbe();
const AUTH = `const a = globalThis.__auth;
export const getAuth = () => a.auth, onAuthStateChanged = (_, f) => a.lyssna(f), setPersistence = async () => {};
export const signInWithEmailAndPassword = (_, e) => a.loggaIn(e), signOut = () => a.loggaUt(), createUserWithEmailAndPassword = async () => {};
export const indexedDBLocalPersistence = {}, browserSessionPersistence = {};`;
const MINNE = new URL("../../preview/mina-klasser-stubs/fb-firestore.js", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (spec.endsWith("/firebase-auth.js")) return { shortCircuit: true, url: "data:text/javascript,${encodeURIComponent(AUTH)}" };
  if (spec.endsWith("/firebase-firestore.js")) return { shortCircuit: true, url: ${JSON.stringify(MINNE)} };
  return next(spec, ctx);
}`)}`);
const fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
const db = fs.getFirestore();
for (const [id, e] of Object.entries(ELEVER)) {
  await fs.setDoc(fs.doc(db, "students", id), { namn: e.namn, username: id });
  await fs.setDoc(fs.doc(db, "studentData", id), { coins: 0, avatarId: "fox", avatarChosen: e.avatarChosen, ownedItems: [], progress: {} });
}
for (const id of ["4a", "4b"]) {
  await fs.setDoc(fs.doc(db, "classes", id), { name: id, studentIds: Object.keys(ELEVER).filter((e) => ELEVER[e].klass === id) });
}
satt("fetch", async (url, init) => {
  const svar = (status, kropp) => ({ ok: status === 200, status, headers: { get: () => new Date().toUTCString() }, json: async () => kropp, text: async () => "" });
  const id = /\/documents\/laxor\/([^/?]+)$/.exec(String(url))?.[1];
  if (!id) return svar(200, []);
  const uid = init.headers.Authorization.split(" ")[1];
  const l = LAXOR[id];
  if (!l) return svar(404, { error: { status: "NOT_FOUND" } });
  if (uid !== "larare" && (ELEVER[uid]?.klass !== l.classId || Date.parse(l.synligFran) > Date.now())) return svar(403, { error: { status: "PERMISSION_DENIED" } });
  return svar(200, { name: `x/laxor/${id}`, fields: {
    titel: { stringValue: l.titel }, classId: { stringValue: l.classId }, arkiverad: { booleanValue: false },
    synligFran: { timestampValue: l.synligFran }, klarTill: { timestampValue: "2026-12-31T00:00:00Z" }, bilagor: { arrayValue: {} },
  } });
});

// Husvärlden m.m. ritas inte på riktigt här – bara adressen räknas för de sidorna.
process.on("unhandledRejection", (e) => { if (process.env.RIGG_FEL) process.stderr.write(`${e?.stack || e}\n`); });
for (const k of ["log", "warn", "error"]) console[k] = (...a) => { if (process.env.RIGG_FEL) process.stderr.write(`${a.map((x) => x?.stack || x).join(" ")}\n`); };

/**
 * Vänta tills adress och vy stått stilla i 150 ms (högst 5 s). På en belastad dator kan
 * nästa vy dröja längre än så. Därför är det inte klart så länge inget är ritat, eller en
 * läxsida ännu visar "laddar" eller, för en inloggad elev, samma vy som före steget (`fore`).
 * Fastnar den där blir det bilden efter 5 s och testet rött. (Huset ritas aldrig här.)
 */
const vantar = (fore) => {
  const vy = vyAv(app.allt);
  return !app.allt || (nu.startsWith("#/elev/laxor") && (vy === "laddar" || (Boolean(auth.currentUser) && vy === fore)));
};
async function lugnt(fore) {
  let forra = "", sedan = Date.now();
  for (const slut = Date.now() + 5000; Date.now() < slut;) {
    await new Promise((r) => setTimeout(r, 15));
    const n = `${nu}|${spar.length}`;
    if (n !== forra) { forra = n; sedan = Date.now(); }
    else if (Date.now() - sedan > 150 && !vantar(fore)) return;
  }
}
const bilder = [];
const bild = async (fore) => { await lugnt(fore); bilder.push({ hash: nu, vy: vyAv(app.allt) }); };
/** Elementet i den ritade vyn där `sok` har fått en lyssnare (kortet med formuläret, avatarvalet). */
const hitta = (rot, sok) => {
  if (Object.keys(rot.valda.get(sok)?.ls || {}).length) return rot;
  for (const b of [...rot.barn, ...rot.valda.values()]) { const t = b instanceof El && hitta(b, sok); if (t) return t; }
  return null;
};
/** Sidomenyn och formulären ritas efter sidan: på en belastad dator är de inte alltid framme. Högst 5 s. */
async function vantaPa(rot, sok) {
  for (const slut = Date.now() + 5000; ;) {
    const e = hitta(rot, sok);
    if (e) return e;
    if (Date.now() > slut) throw new Error(`${sok} kom aldrig fram`);
    await new Promise((r) => setTimeout(r, 15));
  }
}

await import("../../src/app.js");
await bild();
for (const [vad, arg] of steg) {
  const fore = vyAv(app.allt);
  if (vad === "login" || vad === "larare") {
    const kort = await vantaPa(app, "#form");
    kort.querySelector(vad === "login" ? "#u" : "#username").value = arg || "larare";
    kort.querySelector("#p").value = "lilla123";
    await kort.querySelector("#form").skicka("submit");
  } else if (vad === "avatar") await (await vantaPa(app, "#save")).querySelector("#save").skicka("click");
  else if (vad === "loggaUt") await (await vantaPa(byId("sidebar-body"), "#logout-btn")).querySelector("#logout-btn").skicka("click"); // sidomenyn
  else if (vad === "tappa") await bytAuth(null);
  else if (vad === "ga") byt(arg);
  await bild(fore);
}
const besked = hitta(app, "#form")?.querySelector("#msg").innerHTML.replace(/<[^>]*>/g, "") ?? "";
process.stdout.write(JSON.stringify({ bilder, spar, besked, lager: { local: localStorage.ut(), session: sessionStorage.ut() } }), () => process.exit(0));
