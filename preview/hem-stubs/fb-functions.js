// ============================================================================
// Functions-stubben för preview/preview-hem.html (#997): Lärarkonton går att prova.
// adminCreateTeacher, adminUpdateTeacher, adminSetTeacherActive, adminSetTeacherPassword
// och adminDeleteTeacher skriver i samma minnesdatabas som resten av sidan (inga
// lösenord sparas). Allt annat svarar som i mina-klasser-stubs/fb-functions.js.
// ============================================================================

import * as bas from "../mina-klasser-stubs/fb-functions.js";
import { doc, deleteDoc, getFirestore, setDoc, updateDoc } from "./fb-firestore.js";
export * from "../mina-klasser-stubs/fb-functions.js";

const konto = (uid) => doc(getFirestore(), "teacherAccounts", uid);
const SVAR = {
  adminCreateTeacher: async ({ displayName, username, role, classIds }) => {
    await setDoc(konto(`stub-${username}`), { displayName, username, role, classIds, active: true });
    return { uid: `stub-${username}` };
  },
  adminUpdateTeacher: ({ uid, ...falt }) => updateDoc(konto(uid), falt),
  adminSetTeacherActive: ({ uid, active }) => updateDoc(konto(uid), { active }),
  adminSetTeacherPassword: async () => {},
  adminDeleteTeacher: ({ uid }) => deleteDoc(konto(uid)),
};

export const httpsCallable = (fns, namn, opt) => (SVAR[namn] ? async (d) => ({ data: await SVAR[namn](d) }) : bas.httpsCallable(fns, namn, opt));
