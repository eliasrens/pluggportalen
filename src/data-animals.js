// ============================================================================
// Pluggporten – vanliga djur (köpbara, promenerande djur med FAST storlek)
// ----------------------------------------------------------------------------
// Additiv systermodul till data.js (samma mönster som data-pet.js): allt som
// rör studentData.roomAnimals – de VANLIGA djuren från shoppen (hund, katt,
// kanin …). De är LEVANDE och går omkring i rummet (rum3d/djur-gang.js)
// men till skillnad från mystery-djuren (studentData.pets, data-pet.js):
//   * FAST storlek – ingen tillväxt, inga steg, ingen feedCount.
//   * INGEN mat – de blir aldrig hungriga och ignorerar Mysterymat helt
//     (isHungry i data-pet.js är false för dem: de är inga mystery-arter).
//
// Datamodell (studentData.roomAnimals: array):
//   { uid, id, pos: { x, y }, name, stowed }
//                                id  = shop-sakens id ("hund", "katt" …) = ARTEN.
//                                uid = unik INSTANS-identitet – man får äga flera
//                                exemplar av samma art (20 hundar går bra), så
//                                arten räcker inte längre som identitet. Allt som
//                                pekar ut ett enskilt djur (position/namn/stow,
//                                DOM-nodens data-pet-id) använder uid.
//                                pos i procent av rumsscenen.
//                                name = elevens eget namn (sträng) eller null –
//                                saneras med cleanPetName (samma som mystery-djur).
//                                stowed = true → undanstuvat i 2D-rummet. pos och
//                                stowed skrivs inte längre, men ligger kvar så att
//                                det går att gå tillbaka (docs/RUM-3D.md).
//
// Bakåtkompatibilitet (uid): äldre poster saknar uid – de hade ett djur per art,
// så artens id är unikt & stabilt och används då som uid (a.uid || a.id). Nya
// exemplar får ett genererat uid ("<art>#<slump>"). Positioner/namn som sparats
// per art fortsätter alltså peka rätt.
//
// Hålls medvetet HELT åtskild från pets[]: matnings-/evolutionslogiken i
// data-pet.js rör aldrig roomAnimals, och den här modulen rör aldrig pets.
//
// Bakåtkompatibilitet: djur som köptes när de var statiska möbler ligger i
// studentData.ownedItems (+ ev. room.placements). De läses in som roomAnimals
// vid rendering (legacy-merge i animalsFromData) och skrivs ner till
// roomAnimals första gången ett djur döps – ownedItems lämnas orörd.
// ============================================================================

import { db } from "./firebase-config.js";
import {
  doc,
  runTransaction,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { currentStudentId, invalidateStudentData } from "./data.js";
import { isAnimalItem } from "./shop-items.js";
import { cleanPetName } from "./data-pet.js";

/** Slumpad startposition nere på golvet (samma spridning som nya ägg). */
function randomFloorPos() {
  return { x: 30 + Math.round(Math.random() * 40), y: 70 + Math.round(Math.random() * 15) };
}

/** Nytt unikt instans-id för ett djur ("<art>#<slump>"). */
function newAnimalUid(artId) {
  return artId + "#" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * roomAnimals[] ur ett studentData-objekt, inkl. legacy-merge: djur som bara
 * finns i ownedItems (köpta som statiska möbler förr) blir djur med en
 * startposition på golvet. Returnerar NYA objekt (fritt att mutera pos), var och
 * ett med ett unikt `uid` – flera exemplar av samma art tillåts.
 */
export function animalsFromData(data) {
  const saved = Array.isArray(data.roomAnimals) ? data.roomAnimals : [];
  const out = [];
  const seenUids = new Set(); // unika instans-id (flera per art tillåts)
  const seenArts = new Set(); // arter som redan finns → hoppa över ownedItems-legacy
  for (const a of saved) {
    if (!a || !isAnimalItem(a.id)) continue;
    // Äldre poster saknar uid: arten var unik då, så art-id:t blir ett stabilt uid.
    let uid = a.uid || a.id;
    while (seenUids.has(uid)) uid = newAnimalUid(a.id);
    seenUids.add(uid);
    seenArts.add(a.id);
    const pos = a.pos && Number.isFinite(a.pos.x) && Number.isFinite(a.pos.y)
      ? { x: a.pos.x, y: a.pos.y }
      : randomFloorPos();
    out.push({ uid, id: a.id, pos, name: cleanPetName(a.name), stowed: !!a.stowed });
  }
  // Legacy: djur köpta som statiska möbler ligger (ett per art) i ownedItems.
  for (const id of data.ownedItems || []) {
    if (!isAnimalItem(id) || seenArts.has(id)) continue;
    seenArts.add(id);
    let uid = seenUids.has(id) ? newAnimalUid(id) : id;
    seenUids.add(uid);
    out.push({ uid, id, pos: randomFloorPos(), name: null, stowed: false });
  }
  return out;
}

// Köpet av ett vanligt djur går via butikKop på servern (#854, butik-core.js),
// som också skriver ägarbeviset agdaDjur.<uid> = art-id.

/**
 * Döp (eller döp om) ett vanligt djur (per instans-uid). Namnet saneras precis
 * som mystery-djurens (cleanPetName: trimmat, maxlängd, utan HTML-tecken).
 * Skriver ner hela listan (inkl. ev. legacy-merge från ownedItems) i EN
 * transaktion – samma mönster som setPetName i data-pet.js.
 * @returns {Promise<{ok: boolean, animal: object|null, animals: object[]}>}
 */
export async function saveAnimalName(animalUid, name, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const clean = cleanPetName(name);
  const ref = doc(db, "studentData", studentId);
  const result = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return { ok: false, animal: null, animals: [] };
    const animals = animalsFromData(snap.data());
    const i = animals.findIndex((a) => a.uid === animalUid);
    if (i === -1) return { ok: false, animal: null, animals };
    const next = animals.map((a) => (a.uid === animalUid ? { ...a, name: clean } : a));
    tx.update(ref, { roomAnimals: next });
    return { ok: true, animal: next[i], animals: next };
  });
  if (result.ok) invalidateStudentData(studentId); // roomAnimals ändrat (#274)
  return result;
}
