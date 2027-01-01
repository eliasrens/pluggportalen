// ============================================================================
// Förhandsvisnings-STUB av firebase-auth 10.12.2 för preview/preview-mina-klasser.html
// (#804). Som preview/larare-klasser/fb-auth.js, men ROLLEN väljs i adressen:
//   ?roll=arskurs → årskurslärare (claims teacher + role "arskurs", 4A + 4B)
//   annars        → admin (claims teacher + admin)
// Logga ut och in igen som qaadmin, qaarskurs4 (4A + 4B) eller qaarskurs5 (5A) för att byta konto.
// Kontot (teacherAccounts/<uid>) sås i mina-klasser-stubs/seed.js.
// ============================================================================

const ARSKURS = new URLSearchParams(location.search).get("roll") === "arskurs";
export const STUB_UID = ARSKURS ? "stub-arskurs" : "stub-admin";
/** Användarnamn → konto (#999): två lärare efter varandra i samma flik. Valfritt lösenord. */
const KONTON = { qaadmin: "stub-admin", qaarskurs4: "stub-arskurs", qaarskurs5: "stub-arskurs5" };
const claimsFor = (uid) => uid === "stub-admin" ? { teacher: true, admin: true, role: "admin" } : { teacher: true, role: "arskurs" };
const anv = (uid, larare) => ({
  uid,
  email: `${uid}@larare.pluggportalen.local`,
  getIdTokenResult: async () => ({ claims: larare ? claimsFor(uid) : {} }),
});
const auths = new Map();
// Sidan laddas om efter en lärares utloggning (#999). Då ska ingen vara inloggad: UTE minns det i fliken.
const UTE = "stub:utloggad";
const startKonto = () => (sessionStorage.getItem(UTE) ? null : anv(STUB_UID, true));

export const browserLocalPersistence = { type: "LOCAL" };
export const indexedDBLocalPersistence = { type: "LOCAL" };
export const browserSessionPersistence = { type: "SESSION" };
export function getAuth(app) {
  const namn = app?.name || "[DEFAULT]";
  if (!auths.has(namn)) auths.set(namn, { currentUser: namn === "[DEFAULT]" ? startKonto() : null, lyssnare: new Set() });
  return auths.get(namn);
}
const meddela = (a) => a.lyssnare.forEach((cb) => setTimeout(() => cb(a.currentUser), 0));
export async function setPersistence() {}
export function onAuthStateChanged(a, cb) {
  a.lyssnare.add(cb);
  setTimeout(() => cb(a.currentUser), 0);
  return () => a.lyssnare.delete(cb);
}
export async function signInWithEmailAndPassword(a, epost) {
  a.currentUser = anv(KONTON[String(epost).split("@")[0]] || STUB_UID, true);
  sessionStorage.removeItem(UTE);
  meddela(a);
  return { user: a.currentUser };
}
export async function createUserWithEmailAndPassword(a, email) {
  a.currentUser = anv(`stub-${String(email).split("@")[0]}`, false);
  return { user: a.currentUser };
}
export async function signOut(a) {
  a.currentUser = null;
  if (a === auths.get("[DEFAULT]")) sessionStorage.setItem(UTE, "1");
  meddela(a);
}
