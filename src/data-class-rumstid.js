// ============================================================================
// Pluggporten – Rumstid per klass (#1023): persistens
// ----------------------------------------------------------------------------
// sparaRumstid skriver classes/{id}.rumstid, en bool (docs/DATAMODELL.md). Reglerna släpper
// in admin och årskurskontot med klassen (validRumstid i firestore.rules).
// En transaktion, inte updateDoc: utan nät lägger updateDoc skrivningen i kö och svarar aldrig,
// och då kan läget bytas långt efteråt. Transaktionen ger upp och kastar.
// Egen fil av samma skäl som data-class-lock.js: laddas bara dynamiskt (#271).
// ============================================================================

import { db } from "./firebase-config.js";
import { doc, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { clearClassCache } from "./data-classes.js";

/**
 * Slå på eller av Rumstid för en klass. Kastar när det inte gick att spara.
 * @param {string} classId
 * @param {boolean} pa
 */
export async function sparaRumstid(classId, pa) {
  await runTransaction(db, async (tx) => {
    tx.update(doc(db, "classes", classId), { rumstid: pa === true });
  });
  clearClassCache();
}
