// ============================================================================
// Fråga klassen (#930, spec §3–§4, §8): alla Firestore-anrop för lärarens
// sidor (B, D, E) och elevens (C). Inga Cloud Functions – klientskrivningar
// som reglerna (firestore.rules "FRÅGA KLASSEN", testnyckel FK) släpper in.
// Formen och valideringen: fraga-modell.js. API-översikten: docs/DATAMODELL.md
// "Fråga klassen".
//
// Kvot (§8): eleven har EN lyssnare (öppna frågestunder i klassen) + en läsning
// av sitt eget svar; läraren/projektorn EN lyssnare på svar för en frågestund.
// ============================================================================

import { db } from "../firebase-config.js";
import {
  collection, deleteDoc, deleteField, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  SAMLING, STATUS, SVAR, kanAndraFragor, kopiaAv, rensaSvar, sammanstallFragestund, validateFragestund,
} from "./fraga-modell.js";

const fsRef = (id) => doc(db, SAMLING, id);
const svarRef = (fsId, uid) => doc(db, SAMLING, fsId, SVAR, uid);
const medId = (snap) => ({ id: snap.id, ...snap.data() });

/** Ogiltigt formulär: felet bär fälten (`err.fel`, som validateFragestund). */
function ogiltig(fel) {
  const err = new Error("Frågestunden är inte ifylld rätt.");
  err.fel = fel;
  return err;
}

/** `where classId in …` i bitar om 30 (Firestores gräns). */
function iBitar(classIds) {
  const ids = [...new Set(classIds || [])];
  const delar = [];
  for (let i = 0; i < ids.length; i += 30) delar.push(ids.slice(i, i + 30));
  return delar;
}

// ---------------------------------------------------------------- läraren

/**
 * Skapa (§5.3): validerar, sparar som förberedd – eller öppen direkt ("Öppna nu").
 * @param {object} input formulärets värden (validateFragestund)
 * @param {string} uid lärarens uid (createdBy)
 * @param {{ oppna?: boolean }} [o]
 * @returns {Promise<string>} frågestundens id. Kastar `err.fel` vid valideringsfel.
 */
export async function skapaFragestund(input, uid, { oppna = false } = {}) {
  const r = validateFragestund(input);
  if (!r.ok) throw ogiltig(r.fel);
  const ref = doc(collection(db, SAMLING));
  await setDoc(ref, {
    ...r.value, createdBy: uid, status: oppna ? STATUS.OPPEN : STATUS.FORBEREDD, skapad: serverTimestamp(),
    ...(oppna ? { oppnad: serverTimestamp() } : {}),
  });
  return ref.id;
}

/**
 * Spara ändringar i en förberedd frågestund (frågorna låses när den öppnas).
 * Klassen byts aldrig. Kastar `err.fel` vid valideringsfel.
 */
export async function sparaFragestund(fs, input) {
  if (!kanAndraFragor(fs)) throw new Error("Frågorna kan bara ändras innan frågestunden har öppnats.");
  const r = validateFragestund({ ...input, classId: fs.classId });
  if (!r.ok) throw ogiltig(r.fel);
  const { classId, ...falt } = r.value;
  await updateDoc(fsRef(fs.id), falt);
}

/** Frågestunderna i lärarens klasser (en läsning per frågestund). */
export async function listaFragestunder(classIds) {
  const snaps = await Promise.all(iBitar(classIds).map((d) => getDocs(query(collection(db, SAMLING), where("classId", "in", d)))));
  return snaps.flatMap((s) => s.docs.map(medId));
}

export async function hamtaFragestund(id) {
  const snap = await getDoc(fsRef(id));
  return snap.exists() ? medId(snap) : null;
}

/** En frågestund live (resultat-/projektorvyn). cb(fs | null). @returns avsluta */
export function lyssnaFragestund(id, cb, onError) {
  return onSnapshot(fsRef(id), (s) => cb(s.exists() ? medId(s) : null), onError);
}

/** Öppna (förberedd → öppen) eller öppna igen (stängd → öppen; elevernas resultat tas bort). */
export function oppnaFragestund(fs) {
  return updateDoc(fsRef(fs.id), {
    status: STATUS.OPPEN, oppnad: serverTimestamp(), stangd: deleteField(), resultat: deleteField(),
  });
}

/**
 * Stäng: först status (då kan eleverna inte svara mer), sedan – om eleverna
 * ska se resultatet – sammanställningen ur svaren som nu inte kan ändras.
 */
export async function stangFragestund(fs) {
  await updateDoc(fsRef(fs.id), { status: STATUS.STANGD, stangd: serverTimestamp() });
  if (fs.visaForElever === true) await publiceraResultat({ ...fs, status: STATUS.STANGD });
}

/**
 * "Visa resultatet för eleverna": eleverna får aldrig läsa varandras svar, så
 * läraren skriver sammanställningen (utan namn) i frågestundens `resultat`.
 * Reglerna godtar `resultat` bara när frågestunden är stängd och
 * `visaForElever == true`.
 */
export async function publiceraResultat(fs) {
  const svar = await hamtaSvar(fs.id);
  await updateDoc(fsRef(fs.id), { resultat: sammanstallFragestund(fs.fragor, svar) });
}

/**
 * Slå på/av "Visa resultatet för eleverna". Av tar bort `resultat` i samma
 * skrivning; på för en redan stängd frågestund publicerar resultatet direkt.
 */
export async function sattVisaForElever(fs, pa) {
  await updateDoc(fsRef(fs.id), pa ? { visaForElever: true } : { visaForElever: false, resultat: deleteField() });
  if (pa && fs.status === STATUS.STANGD) await publiceraResultat({ ...fs, visaForElever: true });
}

/** Anonym på/av och Live/Tyst går att ändra när som helst. */
export function sattVal(fs, { anonym, visning } = {}) {
  return updateDoc(fsRef(fs.id), {
    ...(typeof anonym === "boolean" ? { anonym } : {}), ...(visning ? { visning } : {}),
  });
}

/** Kopiera (§5.2): en ny förberedd frågestund, t.ex. till en annan klass. @returns nya id:t */
export function kopieraFragestund(fs, classId, uid) {
  return skapaFragestund(kopiaAv(fs, classId), uid);
}

/**
 * Radera (§3): klientbatch som Prov – alla svar först (reglerna slår upp
 * klassen på frågestunden), frågestunden sist.
 */
export async function raderaFragestund(fs) {
  const svar = await getDocs(collection(db, SAMLING, fs.id, SVAR));
  const refs = svar.docs.map((d) => d.ref);
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach((r) => batch.delete(r));
    await batch.commit();
  }
  await deleteDoc(fsRef(fs.id));
}

/** Alla svar i en frågestund: [{ id: elevUid, classId, svar, uppdaterad }]. */
export async function hamtaSvar(fsId) {
  const snap = await getDocs(collection(db, SAMLING, fsId, SVAR));
  return snap.docs.map(medId);
}

/** Svaren live (resultat-/projektorvyn, EN lyssnare). cb([{ id, … }]). @returns avsluta */
export function lyssnaSvar(fsId, cb, onError) {
  return onSnapshot(collection(db, SAMLING, fsId, SVAR), (s) => cb(s.docs.map(medId)), onError);
}

// ---------------------------------------------------------------- eleven

/**
 * Elevens EN lyssnare (menyn, §6.1): öppna frågestunder i klasserna.
 * cb([fs]) – sorterade nyast öppnad först. @returns avsluta
 */
export function lyssnaOppnaFragestunder(classIds, cb, onError) {
  const delar = iBitar(classIds);
  if (!delar.length) {
    cb([]);
    return () => {};
  }
  const per = delar.map(() => []);
  const tid = (fs) => fs.oppnad?.toMillis?.() ?? 0;
  const avsluta = delar.map((d, i) => onSnapshot(
    query(collection(db, SAMLING), where("classId", "in", d), where("status", "==", STATUS.OPPEN)),
    (s) => {
      per[i] = s.docs.map(medId);
      cb(per.flat().sort((a, b) => tid(b) - tid(a)));
    },
    onError,
  ));
  return () => avsluta.forEach((f) => f());
}

/** Elevens eget svarsdokument, eller null (en läsning per besök). */
export async function hamtaMittSvar(fsId, uid) {
  const snap = await getDoc(svarRef(fsId, uid));
  return snap.exists() ? snap.data() : null;
}

/**
 * Spara elevens svar (hela mapen, rensad mot frågorna). Samma skrivning skapar
 * och uppdaterar – reglerna kräver en öppen frågestund i elevens klass.
 * Använd via autosparare (fraga-modell.js) – högst en skrivning per ~600 ms.
 */
export function sparaSvar(fs, uid, svar) {
  return setDoc(svarRef(fs.id, uid), {
    classId: fs.classId, svar: rensaSvar(svar, fs.fragor), uppdaterad: serverTimestamp(),
  });
}
