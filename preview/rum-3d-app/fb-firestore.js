// ============================================================================
// Preview-stub för firebase-firestore.js (#1011, kopia av preview/sma-rum-926/): en Firestore
// i MINNET, sparad i localStorage ("pv1011.fs"). ?reset i adressen börjar om från seed.js.
// Nytt här: servern går att stänga av (window.__fakeFs.server = "svarar" | "nekar" | "tyst"),
// och en elev får bara skriva i sitt eget studentData, som i firestore.rules. Som i SDK:n visar
// getDoc också egna updateDoc som servern inte har svarat på.
// ============================================================================
import { getAuth } from "./fb-auth.js";
import { SEED } from "./seed.js";

const LS = "pv1011.fs";
let start = SEED;
try {
  if (/[?&]reset\b/.test(location.search)) for (const nyckel of [LS, ...Object.keys(localStorage).filter((n) => n.startsWith("pp:rum3d:tid:"))]) localStorage.removeItem(nyckel);
  const sparat = localStorage.getItem(LS);
  if (sparat) start = JSON.parse(sparat);
} catch { /* ingen localStorage */ }
const store = new Map(Object.entries(structuredClone(start)));
const persistera = () => { try { localStorage.setItem(LS, JSON.stringify(Object.fromEntries(store))); } catch { /* ignore */ } };
for (const m of ["set", "delete"]) { // sparat när vi svarar: en omladdning direkt efteråt tappar inget
  const andra = store[m].bind(store);
  store[m] = (...a) => {
    const ut = andra(...a);
    persistera();
    for (const { ref, cb } of [...foljer]) if (ref.path === a[0]) cb(snap(ref, store.get(ref.path)));
    return ut;
  };
}
const paVag = new Set(); // { ref, falt }: updateDoc utan svar
const stat = { reads: 0, writes: 0, logg: [] };
const foljer = new Set(); // { ref, cb }: onSnapshot på ett dokument
/** Lärarens reglage för Fridas klass (#1022) → är läget på nu? */
function bytRumstid() {
  const klass = store.get("classes/4b"), rumstid = klass.rumstid !== true;
  store.set("classes/4b", { ...klass, rumstid });
  return rumstid;
}
try { window.__fakeFs = { stat, store, bytRumstid, server: "svarar" }; } catch { /* ingen window */ }

const klon = (v) => (v === undefined ? undefined : structuredClone(v));
const SENT = Symbol("sentinel");

export function getFirestore() { return { typ: "db" }; }

const sokvag = (bas, seg) => [bas?.path, ...seg].filter(Boolean).join("/");
export function doc(bas, ...seg) {
  const path = sokvag(bas?.typ === "db" ? null : bas, seg);
  return { typ: "doc", path, id: path.split("/").pop() };
}
export function collection(bas, ...seg) {
  const path = sokvag(bas?.typ === "db" ? null : bas, seg);
  return { typ: "coll", path, id: path.split("/").pop() };
}
export function query(coll, ...villkor) { return { typ: "query", coll, villkor }; }
export const where = (falt, op, varde) => ({ k: "where", falt, op, varde });
export const orderBy = (falt, rikt = "asc") => ({ k: "orderBy", falt, rikt });

export const arrayUnion = (...v) => ({ [SENT]: "union", v });
export const arrayRemove = (...v) => ({ [SENT]: "remove", v });
export const serverTimestamp = () => ({ [SENT]: "ts" });
export const increment = (n) => ({ [SENT]: "inc", n });
export const deleteField = () => ({ [SENT]: "del" });
export const limit = (n) => ({ k: "limit", n });
export const documentId = () => "__name__";
export function collectionGroup(_db, id) { return { typ: "coll", path: `__grupp__/${id}`, id }; }
export class Timestamp {
  constructor(ms) { this.ms = ms; }
  static now() { return new Timestamp(Date.now()); }
  static fromMillis(ms) { return new Timestamp(ms); }
  static fromDate(d) { return new Timestamp(d.getTime()); }
  toMillis() { return this.ms; }
  toDate() { return new Date(this.ms); }
}
export const Bytes = { fromBase64String: (s) => s, fromUint8Array: (u) => u };

const hamta = (o, falt) => falt.split(".").reduce((a, k) => (a == null ? a : a[k]), o);

function snap(ref, data) {
  return {
    id: ref.id, ref,
    exists: () => data !== undefined,
    data: () => klon(data),
    get: (f) => klon(hamta(data, f)),
  };
}

export async function getDoc(ref) {
  stat.reads++;
  stat.logg.push(`get ${ref.path}`);
  if (window.__fakeFs.server === "utan-kvitto" && ref.path.includes("/myntDag/")) throw Object.assign(new Error("unavailable"), { code: "unavailable" });
  let data = store.get(ref.path);
  for (const rad of paVag) if (data && rad.ref.path === ref.path) data = medFalt(data, rad.falt);
  return snap(ref, data);
}

export async function getDocs(q) {
  const coll = q.typ === "query" ? q.coll : q;
  const villkor = q.typ === "query" ? q.villkor : [];
  let rader = [...store.entries()]
    .filter(([p]) => p.startsWith(`${coll.path}/`) && !p.slice(coll.path.length + 1).includes("/"))
    .map(([p, d]) => ({ ref: doc(null, p), d }));
  for (const v of villkor) {
    if (v.k !== "where") continue;
    rader = rader.filter(({ d }) => {
      const x = hamta(d, v.falt);
      switch (v.op) {
        case "==": return x === v.varde;
        case "!=": return x !== v.varde;
        case "in": return v.varde.includes(x);
        case "array-contains": return Array.isArray(x) && x.includes(v.varde);
        case "array-contains-any": return Array.isArray(x) && x.some((e) => v.varde.includes(e));
        case "<": return x < v.varde;
        case "<=": return x <= v.varde;
        case ">": return x > v.varde;
        case ">=": return x >= v.varde;
        default: return true;
      }
    });
  }
  for (const v of villkor.filter((c) => c.k === "orderBy").reverse()) {
    rader.sort((a, b) => {
      const x = hamta(a.d, v.falt), y = hamta(b.d, v.falt);
      return (x > y ? 1 : x < y ? -1 : 0) * (v.rikt === "desc" ? -1 : 1);
    });
  }
  const lim = villkor.find((c) => c.k === "limit");
  if (lim) rader = rader.slice(0, lim.n);
  stat.reads += Math.max(1, rader.length);
  stat.logg.push(`list ${coll.path} (${rader.length})`);
  const docs = rader.map(({ ref, d }) => snap(ref, d));
  return { docs, size: docs.length, empty: !docs.length, forEach: (cb) => docs.forEach(cb) };
}

/** Lös sentinel-värden mot det gamla värdet. */
function los(nytt, gammalt) {
  if (nytt && typeof nytt === "object" && nytt[SENT]) {
    const s = nytt[SENT];
    if (s === "ts") return Date.now();
    if (s === "inc") return (Number(gammalt) || 0) + nytt.n;
    const lista = Array.isArray(gammalt) ? [...gammalt] : [];
    if (s === "union") { for (const e of nytt.v) if (!lista.includes(e)) lista.push(e); return lista; }
    if (s === "remove") return lista.filter((e) => !nytt.v.includes(e));
  }
  if (nytt && typeof nytt === "object" && !Array.isArray(nytt)) {
    const ut = {};
    for (const k of Object.keys(nytt)) ut[k] = los(nytt[k], gammalt?.[k]);
    return ut;
  }
  return klon(nytt);
}

function djupMerge(mal, kalla) {
  for (const [k, v] of Object.entries(kalla)) {
    if (v && typeof v === "object" && !Array.isArray(v) && mal[k] && typeof mal[k] === "object" && !Array.isArray(mal[k])) djupMerge(mal[k], v);
    else mal[k] = v;
  }
  return mal;
}

function skrivSet(ref, data, opt) {
  const gammal = store.get(ref.path);
  const losta = los(data, opt?.merge ? gammal : undefined);
  store.set(ref.path, opt?.merge && gammal ? djupMerge(klon(gammal), losta) : losta);
}
function skrivUpdate(ref, falt) {
  const gammal = store.get(ref.path);
  if (gammal === undefined) throw Object.assign(new Error(`No document to update: ${ref.path}`), { code: "not-found" });
  store.set(ref.path, medFalt(gammal, falt));
}
function medFalt(gammal, falt) {
  const d = klon(gammal);
  for (const [nyckel, varde] of Object.entries(falt)) {
    const delar = nyckel.split(".");
    let o = d;
    for (const del of delar.slice(0, -1)) o = o[del] && typeof o[del] === "object" ? o[del] : (o[del] = {});
    const sist = delar[delar.length - 1];
    if (varde && typeof varde === "object" && varde[SENT] === "del") delete o[sist];
    else o[sist] = los(varde, o[sist]);
  }
  return d;
}
const parFalt = (a) => (typeof a[0] === "string" ? Object.fromEntries(a.reduce((acc, x, i) => (i % 2 ? acc : [...acc, [x, a[i + 1]]]), [])) : a[0]);

/** Som servern: nekar, eller svarar inte förrän den går att nå igen. */
async function grind(ref) {
  while (window.__fakeFs.server === "tyst") await new Promise((klar) => setTimeout(klar, 200));
  const uid = getAuth().currentUser?.uid, [samling, id] = ref.path.split("/");
  if (window.__fakeFs.server === "nekar" || !uid || (samling === "studentData" && id !== uid)) {
    throw Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" });
  }
}
const skriv = (typ, ref) => { stat.writes++; stat.logg.push(`${typ} ${ref.path}`); };
export async function setDoc(ref, data, opt) { await grind(ref); skriv("set", ref); skrivSet(ref, data, opt); }
export async function updateDoc(ref, ...a) {
  const rad = { ref, falt: parFalt(a) };
  paVag.add(rad);
  try {
    await grind(ref);
    skriv("update", ref);
    skrivUpdate(ref, rad.falt);
  } finally { paVag.delete(rad); }
}
export async function deleteDoc(ref) { skriv("delete", ref); store.delete(ref.path); }

function skrivKo() {
  const ko = [];
  const api = {
    set(ref, data, opt) { ko.push(() => { skriv("set", ref); skrivSet(ref, data, opt); }); return api; },
    update(ref, ...a) { ko.push(() => { skriv("update", ref); skrivUpdate(ref, parFalt(a)); }); return api; },
    delete(ref) { ko.push(() => { skriv("delete", ref); store.delete(ref.path); }); return api; },
  };
  return { api, kor: () => ko.forEach((f) => f()) };
}

export function writeBatch() {
  const k = skrivKo();
  return { ...k.api, commit: async () => k.kor() };
}

export async function runTransaction(_db, fn) {
  const k = skrivKo();
  const tx = { ...k.api, get: (ref) => getDoc(ref) };
  for (const m of ["set", "update", "delete"]) { const f = tx[m]; tx[m] = (...a) => { f(...a); return tx; }; }
  const res = await fn(tx);
  k.kor();
  return res;
}

export async function addDoc(coll, data) {
  const ref = doc(null, `${coll.path}/${Math.random().toString(36).slice(2, 12)}`);
  await setDoc(ref, data);
  return ref;
}
export const getDocFromServer = getDoc;
export async function getCountFromServer(q) {
  const r = await getDocs(q);
  return { data: () => ({ count: r.size }) };
}
export function onSnapshot(ref, ...a) {
  const cb = a.find((x) => typeof x === "function");
  (ref.typ === "doc" ? getDoc(ref) : getDocs(ref)).then((s) => cb && cb(s)).catch(() => {});
  const rad = { ref, cb };
  if (ref.typ === "doc" && cb) foljer.add(rad);
  return () => foljer.delete(rad);
}
