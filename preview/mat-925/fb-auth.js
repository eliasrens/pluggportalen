// Preview-stub för firebase-auth.js (från #422, återbrukad i #698): eleven i sessionen
// (elev1, eller elev2 med ?som=elev2 – #925:s kamratbesök) är inloggad direkt.
// Utloggning/inloggning fungerar i minnet (vilket lösen som helst).
const lyssnare = new Set();
const anvandare = (uid) => ({ uid, email: `${uid}@elev.pluggportalen.local`, getIdTokenResult: async () => ({ claims: {} }) });
let start = "elev1";
try { start = JSON.parse(localStorage.getItem("pluggportalen.session") || "{}").studentId || "elev1"; } catch { /* ingen localStorage */ }
const auth = { currentUser: anvandare(start) };
const meddela = () => setTimeout(() => lyssnare.forEach((cb) => cb(auth.currentUser)), 0);

export const browserLocalPersistence = "local";
export const indexedDBLocalPersistence = "idb";
export const browserSessionPersistence = "session";
export function getAuth() { return auth; }
export async function setPersistence() {}
export function onAuthStateChanged(_a, cb) {
  lyssnare.add(cb);
  setTimeout(() => cb(auth.currentUser), 0);
  return () => lyssnare.delete(cb);
}
export async function signInWithEmailAndPassword(_a, email) {
  auth.currentUser = anvandare(String(email).split("@")[0]);
  meddela();
  return { user: auth.currentUser };
}
export const createUserWithEmailAndPassword = signInWithEmailAndPassword;
export async function signOut() {
  auth.currentUser = null;
  meddela();
}
