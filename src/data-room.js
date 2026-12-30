// ============================================================================
// Pluggporten – rum & avatar-utseende (data-room.js)
// ----------------------------------------------------------------------------
// Systermodul till data.js (som ligger nära filtaket, samma mönster som
// data-xp.js/data-pet.js): allt Firestore som rör hur eleven SER UT och hur
// rummet är inrett – rummet (placeringar + palettval), burna klädsaker,
// grundavatar. Allt re-exporteras från data.js så att
// `import * as data from "./data.js"` fortsätter fungera överallt.
// Fältbeskrivningar: docs/DATAMODELL.md.
// ============================================================================

import { db } from "./firebase-config.js";
import {
  doc,
  setDoc,
  updateDoc,
  deleteField,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  currentStudentId,
  getStudentData,
  updateStudentProjectionAllClasses,
  invalidateStudentData,
} from "./data.js";
import { mirrorStudentProjection } from "./projection-sync.js";
import { roomUpgradeCount, ROOM_UPGRADE_IDS, getItem } from "./shop-items.js";

// --- Avatar-påklädnad (burna klädsaker) ------------------------------------

/** Id:n på de klädsaker eleven har på sin avatar just nu. */
export async function getAvatarItems(studentId = currentStudentId()) {
  const data = await getStudentData(studentId);
  return data.avatarItems || [];
}

/**
 * Spara vilka klädsaker som bärs på avataren.
 * @param {string[]} items id:n (bör vara en delmängd av ownedItems)
 */
export async function saveAvatarItems(items, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const ref = doc(db, "studentData", studentId);
  const list = Array.isArray(items) ? [...new Set(items)] : [];
  await updateDoc(ref, { avatarItems: list });
  invalidateStudentData(studentId);
  // Spegla in i klass-projektionen (#233, aldrig kastande).
  await mirrorStudentProjection(updateStudentProjectionAllClasses, studentId, {
    avatarItems: list,
  });
  return list;
}

// --- Rum (placering av saker + palettval) ----------------------------------

export async function getRoom(studentId = currentStudentId()) {
  const data = await getStudentData(studentId);
  return data.room || { placements: {} };
}

/**
 * Spara delar av rummet, t.ex. { placements } eller { paletteId }.
 * Varje fält skrivs med dot-path ("room.placements") så att övriga rum-fält
 * lämnas orörda – placeringar och palettval skriver inte över varandra.
 */
export async function saveRoom(room, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const ref = doc(db, "studentData", studentId);
  const updates = {};
  for (const [key, value] of Object.entries(room)) updates[`room.${key}`] = value;
  await updateDoc(ref, updates);
  invalidateStudentData(studentId);
  // Grundrummets paletteId ÄR husets exteriör-palett (projectionEntryFrom läser
  // room.paletteId), så spegla den in i klass-projektionen när den ändras (#233).
  // Övriga rum-fält (placements, window) rör inte by-översikten – hoppa dem.
  if (Object.prototype.hasOwnProperty.call(room, "paletteId")) {
    await mirrorStudentProjection(updateStudentProjectionAllClasses, studentId, {
      paletteId: room.paletteId || null,
    });
  }
  return room;
}

// --- Trädgård (köpbara utomhussaker placerade runt huset i ute-vyn) ---------
// Ett TOP-LEVEL fält (studentData.garden), skilt från room: det rör bara
// ute-scenen (art-hus-ute.js / varld-tradgard.js), aldrig rummet inuti. Samma
// form som ett rum men bara placeringar: { placements: { <key>: {x,y} } } där
// nyckeln är ett sak-id ("trad") eller "<id>#<n>" (extra exemplar), x/y i procent
// av scenen. BAKÅTKOMPATIBELT: saknas fältet är trädgården bara tom (getGarden
// ger { placements: {} }), så gamla elever renderar precis som förr.

/** Elevens trädgård som ren form (ingen Firestore). */
export function getGardenFrom(sd) {
  const g = sd && sd.garden && typeof sd.garden === "object" ? sd.garden : {};
  return { placements: g.placements && typeof g.placements === "object" ? g.placements : {} };
}

/** Elevens trädgård (async läsning). */
export async function getGarden(studentId = currentStudentId()) {
  return getGardenFrom(await getStudentData(studentId));
}

/**
 * Spara delar av trädgården (t.ex. { placements }). Varje fält skrivs med
 * dot-path ("garden.placements") så övriga garden-fält lämnas orörda – samma
 * mönster som saveRoom.
 * @param {object} partial t.ex. { placements }
 */
export async function saveGarden(partial, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const ref = doc(db, "studentData", studentId);
  const updates = {};
  for (const [key, value] of Object.entries(partial)) updates[`garden.${key}`] = value;
  await updateDoc(ref, updates);
  invalidateStudentData(studentId);
  return partial;
}

// --- Fler rum (husuppgradering: dörrar inne + rumslista) -------------------
// Rums-begreppet är BAKÅTKOMPATIBELT ovanpå det gamla enskilda rummet:
//
//   * GRUNDRUMMET (rum 0) ligger kvar OFÖRÄNDRAT i studentData.room
//     ({ placements, paletteId, window }). Dess paletteId är även husets
//     EXTERIÖR-palett (paletteIdFromStudentData/getStudentsWithLooks läser den),
//     så gamla enrums-hus och by-vyn fungerar precis som förr utan migrering.
//
//   * EXTRA RUM (rum 1, 2 …) ligger i studentData.extraRooms – en MAP keyad på
//     "0","1",… (inte en array: Firestore kan då punkt-skriva ett enskilt rum,
//     extraRooms.0.placements, utan att röra de andra). extraRooms."0" = rum #2.
//
// getRooms(sd) presenterar detta som en enda 0-indexerad logisk lista
// [rum0, rum1, …] (rum -> rooms[0]) vars längd = getRoomCount(sd). Antalet
// upplåsta rum härleds ur ägda rums-uppgraderingar (roomUpgradeCount), samma
// mönster som husskalen härleds ur ownedItems – inget separat räknar-fält.
//
// RUMSSTORLEK (#926): rooms[i].storlek = "normal" | "litet". Härleds på samma
// sätt – ur VILKET köp som låste upp rummet: extra rum i (≥1) hör till den i:te
// rums-uppgraderingen i ownedItems-ordning (köpordningen; butikKop lägger alltid
// till sist). Små rum (Litet rum/Kammare/Pentry, `litet: true` i katalogen) har
// halva golvet (rumRam i rum-promenad-golv.js). Grundrummet och alla rum som
// låsts upp av rum-2..rum-4 är "normal" – gamla elever påverkas inte.


/** Tomt rum (nytt/oinrett extra rum). */
function emptyRoom() {
  return { placements: {}, paletteId: null, window: null, doors: null };
}

/** Normalisera ett (ev. saknat) rum-objekt till fast form. */
function normalizeRoom(r) {
  const room = r && typeof r === "object" ? r : {};
  return {
    placements: room.placements && typeof room.placements === "object" ? room.placements : {},
    paletteId: room.paletteId || null,
    window: room.window || null,
    // Rums-dörrarnas (växlarens) sparade lägen per sida: { prev:{x,y}, next:{x,y} }.
    // Saknas → dörrarna hamnar på sin snygga default-plats på väggen (issue #59).
    doors: room.doors && typeof room.doors === "object" ? room.doors : null,
    // 3D-rummets egna uppgifter (#1009, src/rum3d/): följer med orörda när de finns.
    ...(room.tre && typeof room.tre === "object" ? { tre: room.tre } : {}),
  };
}

/**
 * Hur många rum eleven har totalt (grundrummet + upplåsta extra rum).
 * Ren hjälpare över en redan inläst studentData (ingen Firestore).
 * @param {object|null|undefined} sd studentData
 * @returns {number} ≥ 1
 */
export function getRoomCount(sd) {
  return 1 + roomUpgradeCount(sd && sd.ownedItems);
}

/**
 * De ägda rums-uppgraderingarna i upplåsningsordning (köpordningen i ownedItems):
 * [0] låste upp rum 2, [1] rum 3 … Längden = roomUpgradeCount(ownedItems).
 * @param {string[]|undefined} ownedItems
 * @returns {string[]}
 */
export function roomUpgradeOrder(ownedItems) {
  if (!Array.isArray(ownedItems)) return [];
  return [...new Set(ownedItems.filter((id) => ROOM_UPGRADE_IDS.includes(id)))];
}

/**
 * Rummets storlek (#926): "litet" om köpet som låste upp rum `index` var ett
 * litet rum, annars "normal" (grundrummet, rum-2..rum-4, okänt index).
 * @param {object|null|undefined} sd studentData
 * @param {number} index rum-index (0 = grundrummet)
 * @returns {"normal"|"litet"}
 */
export function getRoomSize(sd, index) {
  const id = index >= 1 ? roomUpgradeOrder(sd && sd.ownedItems)[index - 1] : null;
  return id && getItem(id)?.litet ? "litet" : "normal";
}

/**
 * Butikskortets rad för en rums-uppgradering (#926): vilket rum köpet blir/är,
 * så upplåsningsordningen syns i shoppen. "Blir rum 3 · litet rum" / "Rum 2".
 * @param {string[]|undefined} ownedItems
 * @param {string} id rums-uppgraderingens id
 */
export function roomUpgradeLabel(ownedItems, id) {
  const i = roomUpgradeOrder(ownedItems).indexOf(id);
  const litet = getItem(id)?.litet ? " · litet rum" : "";
  return i >= 0 ? `Ditt rum ${i + 2}${litet}` : `Blir rum ${getRoomCount({ ownedItems }) + 1}${litet}`;
}

/**
 * Elevens rum som en 0-indexerad logisk lista [rum0, rum1, …] med längd
 * getRoomCount(sd). Ren hjälpare (ingen Firestore). rum0 = det gamla
 * studentData.room (bakåtkompatibelt); extra rum fylls ur studentData.extraRooms
 * och saknade/oinredda extra rum blir tomma rum (så de kan inredas).
 * @param {object|null|undefined} sd studentData
 * @returns {Array<{placements:object, paletteId:string|null, window:object|null, doors:object|null, tre?:object, storlek:"normal"|"litet"}>}
 */
export function getRooms(sd) {
  const count = getRoomCount(sd);
  const extra = (sd && sd.extraRooms && typeof sd.extraRooms === "object") ? sd.extraRooms : {};
  const rooms = [{ ...normalizeRoom(sd && sd.room), storlek: "normal" }];
  for (let i = 1; i < count; i++) {
    rooms.push({ ...normalizeRoom(extra[String(i - 1)]), storlek: getRoomSize(sd, i) });
  }
  return rooms;
}

/**
 * Spara delar av ETT visst rum (per index). Rum 0 skrivs till det gamla
 * studentData.room (via saveRoom, dot-paths room.<fält>); extra rum skrivs till
 * studentData.extraRooms.<index-1>.<fält>. Andra rum lämnas alltid orörda.
 * @param {number} index rum-index (0 = grundrummet)
 * @param {object} partial t.ex. { placements } / { paletteId } / { window }
 */
export async function saveRoomAt(index, partial, studentId = currentStudentId()) {
  if (index === 0) return saveRoom(partial, studentId);
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const ref = doc(db, "studentData", studentId);
  const key = String(index - 1);
  const updates = {};
  for (const [field, value] of Object.entries(partial)) {
    updates[`extraRooms.${key}.${field}`] = value;
  }
  await updateDoc(ref, updates);
  invalidateStudentData(studentId);
  return partial;
}

// --- Dekormat (#925): tuggsteget per rätt ------------------------------------
// Dekormaten (mat-katalog.js, `mat: true`) köps EN gång, så rättens id ÄR dess
// placering (nyckeln i placements). Steget bor därför i ETT top-level fält,
// studentData.matTugg = { <id>: 1|2|3 } (saknas = hel), och skrivs som en
// enda fältväg per tugga – inga placements skrivs om för en tugga, och
// firestore.rules (matTuggOk) kan pröva just den ändrade nyckeln: bara +1,
// bara ägda rätter, och bort ur kartan först efter steg 3. Den fjärde tuggan
// tar bort nyckeln OCH placeringen i SAMMA skrivning → rätten ligger hel i
// lådan. Läggs en halväten rätt i lådan med 🗑️ behåller den sitt steg (man
// kan inte o-äta); den räknas aldrig som djurmat (appleCount/data-pet.js orörda).

/** Rättens tuggsteg 0–3 (0 = hel) ur en redan inläst studentData. */
export function matSteg(sd, id) {
  const v = sd && sd.matTugg && typeof sd.matTugg === "object" ? sd.matTugg[id] : 0;
  return Number.isInteger(v) && v >= 1 && v <= 3 ? v : 0;
}

/**
 * Spara en tugga. steg 1–3 → matTugg.<id> = steg. steg 4 = uppäten → nyckeln
 * bort och rummets placeringar (där rätten redan är borttagen) i samma skrivning.
 * @param {string} id rättens id
 * @param {number} steg nytt steg 1–4
 * @param {{ rum: number, placements: object }} [uppAten] rummet rätten stod i (steg 4)
 */
export async function sparaMatTugga(id, steg, uppAten, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const updates = {};
  if (steg >= 4) {
    updates[`matTugg.${id}`] = deleteField();
    const rum = uppAten.rum === 0 ? "room" : `extraRooms.${uppAten.rum - 1}`;
    updates[`${rum}.placements`] = uppAten.placements;
  } else {
    updates[`matTugg.${id}`] = steg;
  }
  await updateDoc(doc(db, "studentData", studentId), updates);
  invalidateStudentData(studentId);
}

// --- Husskal (byter husets exteriör – "Köp nytt hus") -----------------------
// Aktivt skal ligger i ett TOP-LEVEL fält (studentData.husSkalId), inte i room:
// det påverkar bara husets utsida (ute-scenen + minihuset i byn), aldrig rummet.
// Läses redan av pages-varld.js, varld-by-scen.js, varld-kompis.js och
// data-content.js. Okänt/saknat id faller alltid tillbaka på default-stugan.

/** Elevens aktiva husskal-id (null = default-stugan). */
export async function getHusSkal(studentId = currentStudentId()) {
  const data = await getStudentData(studentId);
  return data.husSkalId || null;
}

/**
 * Spara elevens aktiva husskal. Drar INGA coins (köpet sker separat via
 * buyItem, som lägger skal-id:t i ownedItems). Byter bara vilket ägt skal som
 * ritas – rummet/interiören lämnas orört.
 * @param {string} skalId husskal-id (bör vara "stuga" eller ett ägt skal)
 */
export async function saveHusSkal(skalId, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const ref = doc(db, "studentData", studentId);
  await updateDoc(ref, { husSkalId: skalId });
  invalidateStudentData(studentId);
  // Spegla in i klass-projektionen (#233, aldrig kastande).
  await mirrorStudentProjection(updateStudentProjectionAllClasses, studentId, {
    husSkalId: skalId || null,
  });
  return skalId;
}

// --- Huslås ("Lås ditt hus" – hindra andra elever från att titta in) --------
// Ett TOP-LEVEL fält (studentData.husLast, bool). När det är true ska en
// klasskamrats LÄS-vy (pages-klasskamrat.js) visa ett "🔒 Låst"-tillstånd i
// stället för rummets innehåll – husets exteriör i byn syns fortfarande.
//
// isHouseLocked() är en REN hjälpare (ingen Firestore) så alla läs-vyer kan
// avgöra låset ur en redan inläst studentData utan en extra runda. Den är
// generisk med flit: sub-issue #34 (fler rum) ska respektera EXAKT samma lås.
//
// Server-sida: klasskamratläsning av studentData är i dagsläget HELT spärrad i
// firestore.rules (read: isTeacher() || isSelf) – ingen kan alltså läsa en
// annans rum, låst eller ej. Öppnas kamratläsning senare (Epic C:s by-fix)
// MÅSTE den regeln även kräva `resource.data.husLast != true`, annars kan låset
// kringgås klient-sida. Se kommentaren i firestore.rules.

/**
 * Är elevens hus låst? Ren hjälpare över ett redan inläst studentData-objekt.
 * @param {object|null|undefined} studentData
 * @returns {boolean}
 */
export function isHouseLocked(studentData) {
  return !!(studentData && studentData.husLast === true);
}

/** Elevens huslås-status (async läsning). */
export async function getHusLast(studentId = currentStudentId()) {
  return isHouseLocked(await getStudentData(studentId));
}

/**
 * Lås eller lås upp elevens hus. Rör bara husLast-fältet.
 * @param {boolean} locked true = lås, false = lås upp
 */
export async function setHusLast(locked, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const ref = doc(db, "studentData", studentId);
  const val = !!locked;
  await updateDoc(ref, { husLast: val });
  invalidateStudentData(studentId);
  // Spegla in i klass-projektionen (#233): det är detta som gör att låsta hus
  // ritas låsta i by-översikten UTAN en per-elev-läsning. Aldrig kastande.
  await mirrorStudentProjection(updateStudentProjectionAllClasses, studentId, {
    husLast: val,
  });
  return val;
}

// --- Avatar -----------------------------------------------------------------

export async function getAvatar(studentId = currentStudentId()) {
  const data = await getStudentData(studentId);
  return data.avatarId || "fox";
}

export async function setAvatar(avatarId, studentId = currentStudentId()) {
  if (!studentId) throw new Error("Ingen elev inloggad.");
  const ref = doc(db, "studentData", studentId);
  // avatarChosen markeras true så vi vet att eleven själv gjort ett val.
  await setDoc(ref, { avatarId, avatarChosen: true }, { merge: true });
  invalidateStudentData(studentId);
  // Håll students-dokumentet i synk också (avatarId finns på båda ställena).
  await updateDoc(doc(db, "students", studentId), { avatarId }).catch(() => {});
  // Spegla grundavataren in i klass-projektionen (#233, aldrig kastande).
  await mirrorStudentProjection(updateStudentProjectionAllClasses, studentId, {
    avatarId,
  });
  return avatarId;
}

/** Har eleven valt en grundavatar själv (annars: visa avatarvalet först)? */
export async function hasChosenAvatar(studentId = currentStudentId()) {
  const data = await getStudentData(studentId);
  return !!data.avatarChosen;
}
