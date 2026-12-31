// ============================================================================
// Pluggporten – Hitta rätt! elevens Kartmästare-pokaler (functions/hitta-ratt-pokaler.js, #1011)
// ----------------------------------------------------------------------------
// hittaRattPokaler/{uid} = { packs: { [packId]: { titel, typ, scope? } }, updatedAt }
// Kartorna där eleven leder skoltopplistan. Eleven och klasskamraterna läser
// dokumentet (firestore.rules); hittaRattMeta/ledare bär uid ur alla klasser och
// läses bara av lärare.
//
//   pokalerFor(packs, uid)   elevens hela packs ur ledare.packs
//   skrivPokaler(tx, deps, packId, packsFore, postEfter)
//     packsFore = ledare.packs som det lästes i transaktionen (tx.get)
//     postEfter = kartans HELA nya post { uids, titel, typ, scope? }, null = borttagen
//     Skriver varje berörd elevs dokument: de som tillkommer eller lämnar, och alla
//     ledare när titel, typ eller scope ändras. Dokumentet är alltid fullständigt
//     (utan merge), så klienten kan lita på att en karta som saknas är tappad.
//     Anropas efter transaktionens alla läsningar, vid VARJE skrivning av ledare.
// ============================================================================

const uids = (post) => (Array.isArray(post?.uids) ? post.uids : []);

export function pokalerFor(packs, uid) {
  const ut = {};
  for (const [packId, p] of Object.entries(packs || {})) {
    if (!uids(p).includes(uid)) continue;
    ut[packId] = {
      titel: p.titel || packId, typ: p.typ === "area" ? "area" : "point",
      ...(typeof p.scope === "string" ? { scope: p.scope } : {}),
    };
  }
  return ut;
}

export function skrivPokaler(tx, { db, FieldValue }, packId, packsFore, postEfter) {
  const fore = packsFore || {};
  const efter = { ...fore };
  if (postEfter) efter[packId] = postEfter;
  else delete efter[packId];
  const a = fore[packId];
  const b = efter[packId];
  const sammaPost = ["titel", "typ", "scope"].every((falt) => a?.[falt] === b?.[falt]);
  const berorda = [...new Set([...uids(a), ...uids(b)])]
    .filter((uid) => !sammaPost || uids(a).includes(uid) !== uids(b).includes(uid));
  for (const uid of berorda) {
    tx.set(db.collection("hittaRattPokaler").doc(uid), {
      packs: pokalerFor(efter, uid), updatedAt: FieldValue.serverTimestamp(),
    });
  }
}
