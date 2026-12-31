// Förhandsvisnings-STUB av firebase-firestore för preview/preview-mina-klasser.html (#804):
// minnes-Firestore ur preview/larare-klasser/fb-firestore.js (importmappen byter dess
// seed.js mot mina-klasser-stubs/seed.js) + de namn Prov/Hitta rätt importerar.
export * from "../larare-klasser/fb-firestore.js";
/** Collection group-frågor (Prov-statistiken) – inga dokument i previewn. */
export const collectionGroup = (_db, id) => ({ type: "collection", path: `__grupp/${id}`, id, villkor: [] });
export class Bytes {
  static fromUint8Array(u) { return Object.assign(new Bytes(), { u }); }
  toUint8Array() { return this.u || new Uint8Array(); }
}

// Resten av namnen som src/ importerar (Klasscentret, Bråkresan, Hitta rätt! …).
import { doc as _doc, getDoc as _getDoc, getDocs as _getDocs, setDoc as _setDoc } from "../larare-klasser/fb-firestore.js";
export const getDocFromServer = (ref) => _getDoc(ref);
export async function addDoc(coll, data) {
  const ref = _doc(coll);
  await _setDoc(ref, data);
  return ref;
}
export class FieldPath { constructor(...f) { this.f = f.join("."); } toString() { return this.f; } }
export const documentId = () => "__name__";
export async function getCountFromServer(q) {
  const s = await _getDocs(q);
  return { data: () => ({ count: s.size }) };
}
/**
 * onSnapshot på dokument och frågor. Svarar igen när något har skrivits, så att det som ska uppdateras
 * av sig självt går att prova (#995). __ppStub.lyssnare = de öppna lyssnarnas sökvägar.
 */
const lyssnare = new Set();
if (globalThis.__ppStub) Object.defineProperty(globalThis.__ppStub, "lyssnare", { get: () => [...lyssnare].map((l) => l.path) });
const antalSkrivningar = () => globalThis.__ppStub?.rakna?.skriv ?? 0;
export function onSnapshot(ref, cb, onErr) {
  const jag = { path: ref.path };
  let sedda = -1, forra = null;
  const las = async () => {
    if (sedda === antalSkrivningar()) return;
    sedda = antalSkrivningar();
    try {
      const s = ref.type === "collection" ? await _getDocs(ref) : await _getDoc(ref);
      const nu = JSON.stringify(ref.type === "collection" ? s.docs.map((d) => [d.id, d.data()]) : s.data() ?? null);
      if (!lyssnare.has(jag) || nu === forra) return;
      forra = nu;
      cb(s);
    } catch (e) { onErr?.(e); }
  };
  lyssnare.add(jag);
  las();
  const klocka = setInterval(las, 300);
  return () => { clearInterval(klocka); lyssnare.delete(jag); };
}
