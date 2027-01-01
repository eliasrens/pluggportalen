// ============================================================================
// Rummet i 3D (#1009): de riktiga modulerna mot minnes-Firestore, med en inloggning som
// går att byta (delad dator). Anropa skapaRumRigg() före första import() av src-moduler.
//   const rigg = await skapaRumRigg();
//   rigg.sparr = async () => { throw … }   körs före varje updateDoc: servern nekar, dröjer eller svarar inte
//   rigg.sparrTx = async () => { throw … }   samma för runTransaction
//   rigg.sparrLas = async (ref) => { throw … }   samma för getDoc och getDocs: reglerna nekar läsningen
//   rigg.lista = [falt, …]             allt som updateDoc har tagit emot, i ordning (töm själv)
//   await rigg.sattKlass("4a", { … } | null)   klassen ändras, och de som lyssnar på den får veta det. null = eleven får inte läsa den längre
//   await rigg.loggaIn("alva");  rigg.satt("alva", { … });  rigg.las("alva")
// ============================================================================

import { register } from "node:module";
import { installeraMinnesFirestore } from "./minnes-firestore-loader.js";

const AUTH = `const a = globalThis.__rumRigg;
export const getAuth = () => a.auth;
export const onAuthStateChanged = (_, f) => { a.lyssnare.push(f); };
export const setPersistence = async () => {}, signOut = async () => {}, signInWithEmailAndPassword = async () => {}, createUserWithEmailAndPassword = async () => {};
export const indexedDBLocalPersistence = 1, browserSessionPersistence = 2, inMemoryPersistence = 3;`;

// Den gamla koden i rum3d-gammal-kod.test.js använder deleteApp, som src inte importerar längre.
const APP = "export const initializeApp = () => ({}), deleteApp = async () => {};";

const STUBBE = new URL("../../preview/mina-klasser-stubs/fb-firestore.js", import.meta.url).href;
// Dokumentens lyssnare svarar en gång, utan att räknas som en läsning, och sedan bara genom sattKlass(). Stubbens
// egen läser om dokumentet med getDoc efter varje skrivning, och testen räknar appens läsningar.
const BAS = new URL("../../preview/larare-klasser/fb-firestore.js", import.meta.url).href;
// Som SDK:n: getDoc visar också egna skrivningar som servern inte har svarat på (hasPendingWrites).
const FIRESTORE = `export * from ${JSON.stringify(STUBBE)};
import { onSnapshot as lyssnaEnGang } from ${JSON.stringify(BAS)};
import { onSnapshot as lyssna, updateDoc as skriv, getDoc as las, getDocs as fraga, runTransaction as kor, setDoc, doc } from ${JSON.stringify(STUBBE)};
const paVag = new Set();
export const onSnapshot = (ref, cb, fel) => {
  if (ref.type === "collection") return lyssna(ref, cb, fel);
  const rad = { path: ref.path, cb, fel };
  globalThis.__rumRigg.foljer.add(rad);
  lyssnaEnGang(ref, (snap) => { if (globalThis.__rumRigg.foljer.has(rad)) cb(snap); });
  return () => globalThis.__rumRigg.foljer.delete(rad);
};
export const updateDoc = async (ref, falt) => {
  const rad = { ref, falt };
  globalThis.__rumRigg.lista.push(falt);
  paVag.add(rad);
  try {
    await globalThis.__rumRigg.sparr?.(ref, falt);
    return await skriv(ref, falt);
  } finally { paVag.delete(rad); }
};
export const runTransaction = async (...a) => {
  await globalThis.__rumRigg.sparrTx?.();
  return kor(...a);
};
export const getDocs = async (q) => {
  await globalThis.__rumRigg.sparrLas?.(q);
  return fraga(q);
};
export const getDoc = async (ref) => {
  await globalThis.__rumRigg.sparrLas?.(ref);
  const snap = await las(ref), mina = [...paVag].filter((rad) => rad.ref.path === ref.path);
  if (!mina.length || !snap.exists()) return snap;
  const kopia = doc(null, "paVag", ref.id);
  await setDoc(kopia, snap.data());
  for (const { falt } of mina) await skriv(kopia, falt);
  const data = (await las(kopia)).data();
  return { id: ref.id, ref, exists: () => true, data: () => data, metadata: { hasPendingWrites: true } };
};`;

export async function skapaRumRigg() {
  const rigg = globalThis.__rumRigg = { auth: { currentUser: null }, lyssnare: [], lista: [], foljer: new Set() };
  const fs = await installeraMinnesFirestore();
  const krok = `export async function resolve(spec, ctx, next) {
  if (spec.endsWith("/firebase-app.js")) return { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(APP)}`)} };
  if (spec.endsWith("/firebase-auth.js")) return { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(AUTH)}`)} };
  if (spec.endsWith("/firebase-firestore.js")) return { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(FIRESTORE)}`)} };
  return next(spec, ctx);
}`;
  register(`data:text/javascript,${encodeURIComponent(krok)}`);
  const ref = (uid) => fs.doc(fs.db, "studentData", uid);
  return Object.assign(rigg, {
    fs,
    async loggaIn(uid) {
      rigg.auth.currentUser = uid && { uid, getIdTokenResult: async () => ({ claims: {} }) };
      for (const f of rigg.lyssnare) await f(rigg.auth.currentUser);
    },
    async sattKlass(id, klass) {
      const path = `classes/${id}`;
      if (klass) await fs.setDoc(fs.doc(fs.db, path), klass);
      for (const rad of [...rigg.foljer].filter((r) => r.path === path)) {
        if (klass) rad.cb({ id, exists: () => true, data: () => structuredClone(klass) });
        else rad.fel(Object.assign(new Error("nekad"), { code: "permission-denied" }));
      }
    },
    satt: (uid, sd) => fs.setDoc(ref(uid), sd),
    las: (uid) => fs.las(`studentData/${uid}`),
    skrivningar: () => fs.rakna.logg.filter((rad) => rad.startsWith("skriv studentData/")).length,
  });
}
