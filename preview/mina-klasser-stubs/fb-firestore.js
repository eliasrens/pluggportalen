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
 * av sig självt går att prova (#995). Svaren kommer alltid från "servern" (metadata), och docChanges()
 * säger vad som är nytt, ändrat och borta, som Live behöver (#999).
 * __ppStub.lyssnare = de öppna lyssnarnas sökvägar.
 */
const lyssnare = new Set();
if (globalThis.__ppStub) Object.defineProperty(globalThis.__ppStub, "lyssnare", { get: () => [...lyssnare].map((l) => l.path) });
const antalSkrivningar = () => globalThis.__ppStub?.rakna?.skriv ?? 0;
const metadata = { fromCache: false, hasPendingWrites: false };
function andringar(fore, docs) {
  const nu = new Map(docs.map((d) => [d.id, d]));
  return [
    ...[...fore].filter(([id]) => !nu.has(id)).map(([, { d }]) => ({ type: "removed", doc: d })),
    ...docs.filter((d) => fore.get(d.id)?.text !== JSON.stringify(d.data())).map((d) => ({ type: fore.has(d.id) ? "modified" : "added", doc: d })),
  ];
}
export function onSnapshot(ref, ...rest) {
  const [cb, onErr] = typeof rest[0] === "function" ? rest : rest.slice(1); // valen (includeMetadataChanges) hoppas över
  const jag = { path: ref.path }, lista = ref.type === "collection";
  let sedda = -1, forra = null, fore = new Map();
  const las = async () => {
    if (sedda === antalSkrivningar()) return;
    sedda = antalSkrivningar();
    try {
      const s = lista ? await _getDocs(ref) : await _getDoc(ref);
      const nu = JSON.stringify(lista ? s.docs.map((d) => [d.id, d.data()]) : s.data() ?? null);
      if (!lyssnare.has(jag) || nu === forra) return;
      forra = nu;
      if (!lista) return cb({ ...s, metadata });
      const docs = s.docs.map((d) => ({ ...d, metadata })), nytt = andringar(fore, docs);
      fore = new Map(docs.map((d) => [d.id, { d, text: JSON.stringify(d.data()) }]));
      cb({ ...s, docs, forEach: (fn) => docs.forEach(fn), metadata, docChanges: () => nytt });
    } catch (e) { onErr?.(e); }
  };
  lyssnare.add(jag);
  las();
  const klocka = setInterval(las, 300);
  klocka.unref?.(); // i testerna ska en glömd lyssnare inte hålla processen igång
  return () => { clearInterval(klocka); lyssnare.delete(jag); };
}
