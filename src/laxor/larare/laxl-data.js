// ============================================================================
// Läxor B (#938, spec §3, §7.1, §9): lärarens läsningar och skrivningar av
// laxor/{laxaId}. Laddas bara DYNAMISKT (lärarfliken Läxor), aldrig i
// bootgrafen (#271).
//
//   listaLaxor(classId)   klassens läxor – EN fråga, where classId == (reglerna:
//                         årskurskonton får inte lista hela samlingen)
//   hamtaLaxa(id)         en läxa eller null
//   sparaLaxa(...)        setDoc: classId/createdBy/skapad behålls vid redigering
//   sattArkiverad(id, b)
//   raderaLaxa(laxa)      bockarna (laxor/{id}/elev/*), filerna i Storage och
//                         sist läxan (§7.1 "klienten raderar även filerna")
//   deps                  allt laxl-spara.js behöver (Firestore + Storage)
// ============================================================================

import { auth, db } from "../../firebase-config.js";
import {
  collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { laxansFiler } from "./laxl-ops.js";

// Storage-SDK:t laddas först när en fil behövs (listan klarar sig utan det).
const lagring = () => import("../laxor-storage.js");

export const SAMLING = "laxor";

export const nyttLaxaId = () => doc(collection(db, SAMLING)).id;

export async function listaLaxor(classId) {
  const snap = await getDocs(query(collection(db, SAMLING), where("classId", "==", classId)));
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
}

export async function hamtaLaxa(id) {
  const snap = await getDoc(doc(db, SAMLING, id));
  return snap.exists() ? { ...snap.data(), id: snap.id } : null;
}

/**
 * @param {string} laxaId
 * @param {string} classId
 * @param {object} value    validateLaxa(...).value (titel, amne, beskrivning, bilagor, synligFran, klarTill, arkiverad, myntPa)
 * @param {object|null} original den sparade läxan (redigering) – classId/createdBy/skapad behålls
 */
export async function sparaLaxa(laxaId, classId, value, original = null) {
  await setDoc(doc(db, SAMLING, laxaId), {
    ...value,
    classId: original?.classId ?? classId,
    createdBy: original?.createdBy ?? auth.currentUser?.uid ?? "",
    skapad: original?.skapad ?? serverTimestamp(),
    andrad: serverTimestamp(),
  });
}

export async function sattArkiverad(id, arkiverad) {
  await updateDoc(doc(db, SAMLING, id), { arkiverad, andrad: serverTimestamp() });
}

/** Radera läxan med bockar och filer. Filerna först efter bockarna, läxan sist. */
export async function raderaLaxa(laxa) {
  const bockar = await getDocs(collection(db, SAMLING, laxa.id, "elev"));
  for (let i = 0; i < bockar.docs.length; i += 400) {
    const batch = writeBatch(db);
    for (const d of bockar.docs.slice(i, i + 400)) batch.delete(d.ref);
    await batch.commit();
  }
  const { raderaFil, raderaMapp } = await lagring();
  await Promise.all(laxansFiler(laxa).map((s) => raderaFil(s)));
  await raderaMapp(laxa.classId, laxa.id).catch(() => {}); // rester från en avbruten sparning
  await deleteDoc(doc(db, SAMLING, laxa.id));
}

/** En fil i en annan läxa som Blob (Kopiera till annan klass). Kräver CORS på bucketen (docs/ADMIN.md §9). */
export async function hamtaBlob(sokvag) {
  const { filUrl } = await lagring();
  const svar = await fetch(await filUrl(sokvag));
  if (!svar.ok) throw new Error(`HTTP ${svar.status}`);
  return svar.blob();
}

/** Beroendena till sparaUtkast (laxl-spara.js). */
export const deps = {
  nyttLaxaId, hamtaBlob, sparaLaxa,
  laddaUpp: async (...a) => (await lagring()).laddaUpp(...a),
  raderaFil: async (s) => (await lagring()).raderaFil(s),
};

/**
 * Vänlig text för ett Firestore-fel (aldrig en teknisk kod).
 * @param {string} [vadHande] hela meningen om vad som inte gick: "Läxan kunde inte raderas"
 */
export function felText(err, vadHande = "Läxan kunde inte sparas") {
  const code = String(err?.code || "").replace(/^firestore\//, "");
  if (code === "permission-denied") return `${vadHande} – du har inte den klassen. Kontakta admin om det är fel.`;
  if (code === "unavailable") return `${vadHande} – ingen kontakt med servern. Kontrollera nätet och försök igen.`;
  return `${vadHande} – något gick fel (${err?.message || err}). Försök igen.`;
}
