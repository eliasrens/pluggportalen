// ============================================================================
// Backfill: Mattematchens klasskopior (mattematchKlass/{tävling}_{klass-id}, #1011)
// ----------------------------------------------------------------------------
// Jämför kopiorna med tävlingarna och rättar dem. Tävlingen (mathCompetitions) gäller:
//   • inte avslutad: en kopia per klass som är med; saknas den skapas den
//   • avslutad: befintliga kopior rättas, inga nya skapas
//   • en kopia för en klass som inte är med, eller utan tävling, raderas
// Lärarsidan skriver kopiorna framåt (src/tavling/mm-teacher-data.js). En lärarflik
// som inte laddats om skriver bara tävlingen – kör därför skriptet igen efter det
// att webben lagts ut.
//
// TORRKÖRNING ÄR DEFAULT. Går att köra flera gånger: andra gången visas 0.
//
//   node admin/backfill-mattematch-klass.mjs            # visar planen
//   node admin/backfill-mattematch-klass.mjs --commit   # skriver
//
// Mot emulatorn: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 framför. Se docs/ADMIN.md.
// ============================================================================

import { fileURLToPath } from "node:url";
import { KOPIOR, klasskopia, kopiaId } from "../src/tavling/mm-klasskopia.js";

const samma = (a, b) => (typeof a?.isEqual === "function" ? a.isEqual(b) : a === b);
const lika = (a, b) => Object.keys({ ...a, ...b }).every((falt) => samma(a[falt], b[falt]));

/**
 * En transaktion per tävling.
 * @returns {Promise<{ skapa: string[], ratta: string[], radera: string[] }>} kopiornas id
 */
export async function rattaKopior({ db }, { commit = false } = {}) {
  const tavlingar = db.collection("mathCompetitions");
  const kopior = db.collection(KOPIOR);
  const [t, k] = await Promise.all([tavlingar.get(), kopior.get()]);
  const cids = new Set([...t.docs.map((d) => d.id), ...k.docs.map((d) => String(d.data().tavlingId))]);

  const plan = { skapa: [], ratta: [], radera: [] };
  for (const cid of [...cids].sort()) {
    const del = await db.runTransaction(async (tx) => {
      const ut = { skapa: [], ratta: [], radera: [] };
      const [cS, kS] = await Promise.all([tx.get(tavlingar.doc(cid)), tx.get(kopior.where("tavlingId", "==", cid))]);
      const comp = cS.exists ? cS.data() : null;
      const ska = new Map((comp?.participatingClassIds || []).map((id) => [kopiaId(cid, id), klasskopia(cid, comp, id)]));
      const finns = new Map(kS.docs.map((d) => [d.id, d.data()]));
      for (const id of finns.keys()) if (!ska.has(id)) ut.radera.push(id);
      for (const [id, kopia] of ska) {
        if (!finns.has(id)) {
          if (comp.status !== "finished") ut.skapa.push(id);
        } else if (!lika(finns.get(id), kopia)) ut.ratta.push(id);
      }
      if (commit) {
        for (const id of ut.radera) tx.delete(kopior.doc(id));
        for (const id of [...ut.skapa, ...ut.ratta]) tx.set(kopior.doc(id), ska.get(id));
      }
      return ut;
    });
    for (const slag of Object.keys(plan)) plan[slag].push(...del[slag]);
  }
  return plan;
}

async function main() {
  const { db, isEmulator, parseArgs } = await import("./_shared.mjs");
  const commit = parseArgs().flags.has("commit");
  console.log(`\n=== Backfill Mattematchens klasskopior – mål: ${isEmulator ? "EMULATOR" : "LIVE"} ===`);
  console.log(commit ? "LÄGE: SKARP (--commit)\n" : "LÄGE: TORRKÖRNING (ingen skrivning)\n");
  const plan = await rattaKopior({ db }, { commit });
  for (const [rubrik, slag] of [["Skapa", "skapa"], ["Rätta", "ratta"], ["Radera", "radera"]]) {
    console.log(`${`${rubrik}:`.padEnd(9)}${plan[slag].length}`);
    for (const id of plan[slag]) console.log(`   ${id}`);
  }
  console.log(commit ? "\nKlart. Kör igen utan --commit: alla tre ska vara 0." : "\nTorrkörning klar. Kör med --commit för att skriva.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error("✗ Oväntat fel:", e.message);
    process.exit(1);
  });
}
