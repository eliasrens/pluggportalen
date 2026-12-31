// ============================================================================
// Pluggporten – Rumstid per klass (#1023): persistens
// ----------------------------------------------------------------------------
// sparaRumstid skriver classes/{id}.rumstid, en bool (docs/DATAMODELL.md). Reglerna släpper
// in admin och årskurskontot med klassen (validRumstid i firestore.rules).
// En transaktion, inte updateDoc: utan nät lägger updateDoc skrivningen i kö och svarar aldrig,
// och då kan läget bytas långt efteråt. Transaktionen ger upp och kastar.
// Svaret kan också komma bort efter att servern har sparat. lasRumstid frågar då vad som gäller.
// Egen fil av samma skäl som data-class-lock.js: laddas bara dynamiskt (#271).
// ============================================================================

import { db } from "./firebase-config.js";
import { doc, getDocFromServer, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { clearClassCache } from "./data-classes.js";

/**
 * Slå på eller av Rumstid för en klass. Kastar när det inte gick att spara.
 * @param {string} classId
 * @param {boolean} pa
 */
export async function sparaRumstid(classId, pa) {
  try {
    await runTransaction(db, async (tx) => {
      tx.update(doc(db, "classes", classId), { rumstid: pa === true });
    });
  } finally {
    clearClassCache(); // också efter ett fel: servern kan ha sparat ändå
  }
}

/**
 * Läget servern har just nu, aldrig ur minnet. Kastar när det inte går att läsa inom tiden.
 * @param {string} classId
 * @returns {Promise<boolean>}
 */
export async function lasRumstid(classId, maxMs = 5000) {
  let klocka;
  const grans = new Promise((_, nej) => { klocka = setTimeout(() => nej(new Error(`inget svar på ${maxMs} ms`)), maxMs); });
  try {
    const snap = await Promise.race([getDocFromServer(doc(db, "classes", classId)), grans]);
    return snap.data()?.rumstid === true;
  } finally {
    clearTimeout(klocka);
  }
}
