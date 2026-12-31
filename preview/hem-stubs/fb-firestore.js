// ============================================================================
// Firestore-stubben för preview/preview-hem.html (#996): samma minnesdatabas som
// förut, och lyssnarna får ett nytt svar när något har skrivits, som i riktiga
// Firestore. Utan det syntes inte en raderad Live-match eller en ny läxa i listan.
// Så länge inget skrivs läses det lika mycket som förut (15 och 9 på Hem).
// ============================================================================

import * as bas from "../mina-klasser-stubs/fb-firestore.js";
export * from "../mina-klasser-stubs/fb-firestore.js";

const lyssnare = new Set();
let vantar = false;
function meddela() {
  if (vantar) return;
  vantar = true;
  setTimeout(() => { vantar = false; lyssnare.forEach((l) => l.stang()); lyssnare.forEach((l) => l.oppna()); }, 50);
}

export function onSnapshot(ref, ...a) {
  const [cb, onErr] = a.filter((x) => typeof x === "function");
  const l = { slut: () => {}, stang() { l.slut(); }, oppna() { l.slut = bas.onSnapshot(ref, (s) => lyssnare.has(l) && cb(s), onErr) || (() => {}); } };
  lyssnare.add(l);
  l.oppna();
  return () => { lyssnare.delete(l); l.stang(); };
}

const medBesked = (fn) => async (...a) => { const svar = await fn(...a); meddela(); return svar; };
export const setDoc = medBesked(bas.setDoc);
export const updateDoc = medBesked(bas.updateDoc);
export const deleteDoc = medBesked(bas.deleteDoc);
export const addDoc = medBesked(bas.addDoc);
export const runTransaction = medBesked(bas.runTransaction);
export function writeBatch(db) {
  const b = bas.writeBatch(db), commit = b.commit;
  b.commit = medBesked(() => commit.call(b));
  return b;
}
