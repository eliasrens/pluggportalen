// ============================================================================
// Live – lyssnare på en lista där elevskärmen behöver veta om svaret är serverns.
//   lyssnaLista(ref, cb, onErr, onServer?) → unsub
//     cb(snap)     när innehållet ändras (som onSnapshot utan metadata)
//     onServer()   varje gång svaret kommer från servern (fromCache är falskt),
//                  även när innehållet är detsamma som ur webbläsarens minne
// Utan nät ger Firestore först en tom lista ur minnet: den säger inget om
// huruvida eleven får läsa. Laddas bara med formatens datalager (latt).
// ============================================================================

import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function lyssnaLista(ref, cb, onErr, onServer) {
  if (!onServer) return onSnapshot(ref, cb, onErr);
  let forst = true;
  return onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
    if (!snap.metadata.fromCache) onServer();
    if (!forst && !snap.docChanges().length) return; // bara metadata
    forst = false;
    cb(snap);
  }, onErr);
}
