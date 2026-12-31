// ============================================================================
// Pluggporten – kontokravet för elevfunktionerna (functions/elev-konto.js)
// ----------------------------------------------------------------------------
// En elevfunktion anropas av ett riktigt elevkonto: inloggad, inte lärare och
// med ett eget dokument i students. Samma villkor som riktigElev() i
// firestore.rules. EN läsning per anrop. Inga importer – Firestore och funktionens
// felklass (code, message) skickas in, som i teacher-role.js.
//
// Används av hittaRattSubmit, brakresa*, schack* (elevens), butikKop och md*.
// Matcherna (guldrush*, datakupp*, ms*, kg*) kräver i stället players/{uid}, som
// bara ett riktigt elevkonto kan skapa (reglernas liveJoin).
// ============================================================================

/**
 * Elevens dokument, eller ett fel: "unauthenticated" utan inloggning,
 * "permission-denied" för lärare och för konton utan elevdokument.
 * @param {FirebaseFirestore.Firestore} db
 * @param {{uid:string, token?:object}|undefined} auth request.auth
 * @param {new (code:string, message:string) => Error} Fel
 * @param {{larare?:string}} [text] beskedet till ett lärarkonto
 * @returns {Promise<object>} students/{uid}
 */
export async function kravElev(db, auth, Fel, { larare = "Det här gör bara elever." } = {}) {
  if (!auth?.uid) throw new Fel("unauthenticated", "Logga in först.");
  if (auth.token?.teacher === true) throw new Fel("permission-denied", larare);
  const snap = await db.collection("students").doc(auth.uid).get();
  if (!snap.exists) throw new Fel("permission-denied", "Kontot är inte klart. Säg till din lärare.");
  return snap.data();
}
