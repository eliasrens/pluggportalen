// ============================================================================
// Läxor E/E2 (#942, #943): skrivningen av övningsresultat i elevens bock
// laxor/{laxaId}/elev/{uid} – delas av gångertabellen (lxe-tabell.js) och
// glosorna (lxe-glosor.js).
//
//   skrivBock(laxa, meId, falt) → Promise   falt = { tabell: {…} } | { glosor: {…} }
//
// setDoc med merge: classId + fälten + uppdaterad, klar rörs inte. Saknas bocken
// kräver reglerna klar – då nekas skrivningen och görs om med klar: false.
// (Bevakningens null betyder "fanns inte" ELLER "gick inte att läsa" – därför
// aldrig klar: false på chans, det kunde ta bort en Klar!-bock från en annan flik.)
// meId skickas med av vyn (den inloggade eleven när vyn ritades) – en utloggning
// laddar inte om sidan på en delad dator, så inget här läser "nuvarande elev".
// ============================================================================

import { db } from "../../firebase-config.js";
import { doc, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { laxorForMe } from "./laxor-watch.js";

// Bockar ({uid}/{laxaId}) som vi vet finns – då behövs aldrig klar i skrivningen.
const bockFinns = new Set();

export async function skrivBock(laxa, meId, falt) {
  const ref = doc(db, "laxor", laxa.id, "elev", meId);
  const data = { classId: laxa.classId, ...falt, uppdaterad: serverTimestamp() };
  const nyckel = `${meId}/${laxa.id}`;
  try {
    await setDoc(ref, data, { merge: true });
  } catch (err) {
    const { bock } = await laxorForMe(meId);
    if (err?.code !== "permission-denied" || bockFinns.has(nyckel) || bock(laxa.id)) throw err;
    await setDoc(ref, { ...data, klar: false }, { merge: true });
  }
  bockFinns.add(nyckel);
}
