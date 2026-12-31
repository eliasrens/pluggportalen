// ============================================================================
// Rummet i 3D (#1009): de riktiga modulerna mot minnes-Firestore, med en inloggning som
// går att byta (delad dator). Anropa skapaRumRigg() före första import() av src-moduler.
//   const rigg = await skapaRumRigg();
//   rigg.sparr = async () => { throw … }   körs före varje updateDoc: servern nekar, dröjer eller svarar inte
//   await rigg.loggaIn("alva");  rigg.satt("alva", { … });  rigg.las("alva")
// ============================================================================

import { register } from "node:module";
import { installeraMinnesFirestore } from "./minnes-firestore-loader.js";

const AUTH = `const a = globalThis.__rumRigg;
export const getAuth = () => a.auth;
export const onAuthStateChanged = (_, f) => { a.lyssnare.push(f); };
export const setPersistence = async () => {}, signOut = async () => {}, signInWithEmailAndPassword = async () => {}, createUserWithEmailAndPassword = async () => {};
export const indexedDBLocalPersistence = 1, browserSessionPersistence = 2, inMemoryPersistence = 3;`;

const STUBBE = new URL("../../preview/mina-klasser-stubs/fb-firestore.js", import.meta.url).href;
const FIRESTORE = `export * from ${JSON.stringify(STUBBE)};
import { updateDoc as skriv } from ${JSON.stringify(STUBBE)};
export const updateDoc = async (ref, falt) => { await globalThis.__rumRigg.sparr?.(ref, falt); return skriv(ref, falt); };`;

export async function skapaRumRigg() {
  const rigg = globalThis.__rumRigg = { auth: { currentUser: null }, lyssnare: [] };
  const fs = await installeraMinnesFirestore();
  const krok = `export async function resolve(spec, ctx, next) {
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
    satt: (uid, sd) => fs.setDoc(ref(uid), sd),
    las: (uid) => fs.las(`studentData/${uid}`),
    skrivningar: () => fs.rakna.logg.filter((rad) => rad.startsWith("skriv studentData/")).length,
  });
}
