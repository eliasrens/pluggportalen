// ============================================================================
// Functions-stubben för preview/preview-hem.html (#997): Lärarkonton går att prova.
// adminCreateTeacher, adminUpdateTeacher, adminSetTeacherActive, adminSetTeacherPassword
// och adminDeleteTeacher skriver i samma minnesdatabas som resten av sidan (inga
// lösenord sparas). Samma sak för egna kartor i Hitta rätt! (hittaRattSparaPack,
// hittaRattRaderaPack och hittaRattSattTopplista) och nya elevkonton i Skapa klass
// (adminCreateStudent, påhittade elever med påhittade lösenord i minnet). Allt annat
// svarar som i mina-klasser-stubs/fb-functions.js.
// ============================================================================

import { getAuth } from "../mina-klasser-stubs/fb-auth.js";
import * as bas from "../mina-klasser-stubs/fb-functions.js";
import { doc, deleteDoc, getDoc, getFirestore, setDoc, updateDoc } from "./fb-firestore.js";
export * from "../mina-klasser-stubs/fb-functions.js";

const konto = (uid) => doc(getFirestore(), "teacherAccounts", uid);
const karta = (id) => doc(getFirestore(), "hittaRattPacks", id);
/** Som servern: kartans rad i katalogen som listan läser. */
async function katalog(andra) {
  const ref = doc(getFirestore(), "hittaRattMeta", "egnaPack");
  const packs = { ...((await getDoc(ref)).data()?.packs || {}) };
  andra(packs);
  await setDoc(ref, { packs });
}
const SVAR = {
  hittaRattSparaPack: async ({ pack }) => {
    const ownerUid = getAuth().currentUser?.uid, leaderboard = (await getDoc(karta(pack.id))).data()?.leaderboard === true;
    await setDoc(karta(pack.id), { ...pack, ownerUid, leaderboard, version: 1 });
    await katalog((packs) => {
      const { items, ...rad } = pack;
      packs[pack.id] = { ...rad, ownerUid, ownerNamn: "Elias", leaderboard, antal: items.length };
    });
    return { id: pack.id, version: 1, nollstalld: false };
  },
  hittaRattRaderaPack: async ({ packId }) => {
    await deleteDoc(karta(packId));
    await katalog((packs) => delete packs[packId]);
  },
  hittaRattSattTopplista: async ({ packId, pa }) => {
    await updateDoc(karta(packId), { leaderboard: pa });
    await katalog((packs) => Object.assign(packs[packId], { leaderboard: pa }));
  },
  adminCreateTeacher: async ({ displayName, username, role, classIds }) => {
    await setDoc(konto(`stub-${username}`), { displayName, username, role, classIds, active: true });
    return { uid: `stub-${username}` };
  },
  adminCreateStudent: async ({ namn, username, password, avatarId }) => {
    const uid = `stub-${username}`;
    await setDoc(doc(getFirestore(), "students", uid), { namn, username, avatarId });
    await setDoc(doc(getFirestore(), "studentData", uid), { coins: 0 });
    await setDoc(doc(getFirestore(), "studentCredentials", uid), { username, password });
    return { uid };
  },
  adminUpdateTeacher: ({ uid, ...falt }) => updateDoc(konto(uid), falt),
  adminSetTeacherActive: ({ uid, active }) => updateDoc(konto(uid), { active }),
  adminSetTeacherPassword: async () => {},
  adminDeleteTeacher: ({ uid }) => deleteDoc(konto(uid)),
};

export const httpsCallable = (fns, namn, opt) => (SVAR[namn] ? async (d) => ({ data: await SVAR[namn](d) }) : bas.httpsCallable(fns, namn, opt));
