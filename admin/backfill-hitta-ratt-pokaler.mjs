// ============================================================================
// Backfill: elevernas pokaldokument i Hitta rätt! (hittaRattPokaler/{uid}, #1011)
// ----------------------------------------------------------------------------
// Sätter varje ledares dokument till exakt det hittaRattMeta/ledare säger. Ett
// befintligt dokument för en elev som inte leder något får packs: {}. Elever som
// aldrig lett får inget dokument. Framåt skriver servern dokumenten
// (functions/hitta-ratt-pokaler.js) – kör därför skriptet EFTER functions.
//
// TORRKÖRNING ÄR DEFAULT. Går att köra flera gånger: andra gången visas 0.
//
//   node admin/backfill-hitta-ratt-pokaler.mjs            # visar planen
//   node admin/backfill-hitta-ratt-pokaler.mjs --commit   # skriver
//
// Mot emulatorn: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 framför. Se docs/ADMIN.md.
// ============================================================================

import { isDeepStrictEqual } from "node:util";
import { fileURLToPath } from "node:url";
import { pokalerFor } from "../functions/hitta-ratt-pokaler.js";

/**
 * En transaktion per elev som läser ledarna på nytt, så att en omgång som blir
 * klar samtidigt inte skrivs över.
 * @returns {Promise<{ skapa: string[], ratta: string[] }>}
 */
export async function fyllPaPokaler({ db, FieldValue }, { commit = false } = {}) {
  const ledare = db.collection("hittaRattMeta").doc("ledare");
  const samling = db.collection("hittaRattPokaler");
  const [m, dok] = await Promise.all([ledare.get(), samling.get()]);
  const uids = new Set(dok.docs.map((d) => d.id));
  for (const p of Object.values((m.exists && m.data().packs) || {})) for (const uid of p?.uids || []) uids.add(uid);

  const plan = { skapa: [], ratta: [] };
  for (const uid of [...uids].sort()) {
    const atgard = await db.runTransaction(async (tx) => {
      const [mS, s] = await Promise.all([tx.get(ledare), tx.get(samling.doc(uid))]);
      const packs = pokalerFor(mS.exists ? mS.data().packs : null, uid);
      if (s.exists ? isDeepStrictEqual(s.data().packs, packs) : !Object.keys(packs).length) return null;
      if (commit) tx.set(s.ref, { packs, updatedAt: FieldValue.serverTimestamp() });
      return s.exists ? "ratta" : "skapa";
    });
    if (atgard) plan[atgard].push(uid);
  }
  return plan;
}

async function main() {
  const { db, admin, isEmulator, parseArgs } = await import("./_shared.mjs");
  const commit = parseArgs().flags.has("commit");
  console.log(`\n=== Backfill pokaler – mål: ${isEmulator ? "EMULATOR" : "LIVE"} ===`);
  console.log(commit ? "LÄGE: SKARP (--commit)\n" : "LÄGE: TORRKÖRNING (ingen skrivning)\n");
  const { skapa, ratta } = await fyllPaPokaler({ db, FieldValue: admin.firestore.FieldValue }, { commit });
  console.log(`Skapa:   ${skapa.length}${skapa.length ? `  (${skapa.join(", ")})` : ""}`);
  console.log(`Rätta:   ${ratta.length}${ratta.length ? `  (${ratta.join(", ")})` : ""}`);
  console.log(commit ? "\nKlart. Kör igen utan --commit: båda ska vara 0." : "\nTorrkörning klar. Kör med --commit för att skriva.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error("✗ Oväntat fel:", e.message);
    process.exit(1);
  });
}
