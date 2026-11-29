// ============================================================================
// Matchdagen: en egen namne-spelare för tolv elever i 4B (admin/md-namne-spelare-4b.mjs, #919)
// ----------------------------------------------------------------------------
// Bahja, Cindy, David, Elsa, Hiyab, Idris, Kayden, Mayar, Munasar, Penny, Rivan och Salihom i
// klassen 4B får var sin extra spelare i sin Matchdagen-klubb: förnamnet (utan efternamn), 1★
// anfallare, 0 poäng, en grundpelare – sist bland reserverna, så att eleven byter in hen och
// tränar hen. Logiken: admin/md-namne-spelare-4b-core.mjs (enhetstestad), regel- och
// skripttestet test/firestore-rules-matchdagen-namne-919.test.js. docs/MATCHDAGEN.md §28.
//
// Klassen: classes med namnet (eller id:t) "4B" – exakt EN, annars stoppar skriptet. Eleverna:
// klassens studentIds, förnamnet = första ordet i students/{uid}.namn (stora/små bokstäver lika).
// Ett namn utan träff eller med flera träffar rapporteras och hoppas över; likaså en elev utan
// klubb (inget matchdagen/{uid}) och en elev med fulla reserver (5) – ingen spelare ersätts.
//
// TORRKÖRNING ÄR DEFAULT. Inget skrivs förrän du kör med --skarpt.
//   node admin/md-namne-spelare-4b.mjs            # torrkörning: varje elev och vad som händer
//   node admin/md-namne-spelare-4b.mjs --skarpt   # skriver, en transaktion per dokument
// Mot emulatorn först: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node admin/md-namne-spelare-4b.mjs
// Idempotent: efter --skarpt ska en ny torrkörning visa "att lägga till: 0". Admin SDK (docs/ADMIN.md).
// Inga regler, ingen webb – körs när som helst (helst när eleverna inte spelar).
// ============================================================================

import { db, parseArgs, isEmulator } from "./_shared.mjs";
import { KLASS, NAMN, hittaKlass, matchaElever, planeraSpelare } from "./md-namne-spelare-4b-core.mjs";

const { flags } = parseArgs();
const SKARPT = flags.has("skarpt");

const TEXT = {
  laggTill: "läggs till",
  harRedan: "har redan spelaren",
  fulla: "reserverna fulla (5) – hoppas över",
  ingenKlubb: "ingen Matchdagen-klubb – hoppas över",
  ingetNummer: "inget ledigt tröjnummer – hoppas över",
};

/** Lägg till spelaren i ETT dokument: läser och planerar på nytt i transaktionen (inget skrivs över). */
function skriv(ref, fornamn) {
  return db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    const plan = planeraSpelare(s.exists ? s.data() : null, fornamn);
    if (plan.status === "laggTill") tx.update(ref, plan.patch);
    return plan;
  });
}

async function main() {
  console.log(`\n=== Matchdagen: namne-spelare i ${KLASS} (#919) – mål: ${isEmulator ? "EMULATOR" : "LIVE"} ===`);
  console.log(SKARPT ? "LÄGE: SKARP (--skarpt)\n" : "LÄGE: TORRKÖRNING (ingen skrivning)\n");

  const klasser = (await db.collection("classes").select("name", "studentIds").get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  const { klass, fel } = hittaKlass(klasser);
  if (fel) {
    console.error(`✗ Klassen kan inte avgöras: ${fel}. Inget görs.`);
    process.exit(2);
  }
  const ids = Array.isArray(klass.studentIds) ? klass.studentIds : [];
  console.log(`Klass: ${klass.id} (${klass.name ?? "–"}) · ${ids.length} elever`);
  const elevDok = ids.length ? await db.getAll(...ids.map((id) => db.collection("students").doc(id))) : [];
  const elever = elevDok.filter((d) => d.exists).map((d) => ({ uid: d.id, namn: d.get("namn") }));

  const rakna = {};
  const plan = [];
  for (const m of matchaElever(elever, NAMN)) {
    if (m.status === "saknas") { console.log(`  ✗ ${m.fornamn.padEnd(8)} ingen elev i ${KLASS} med förnamnet`); rakna.saknas = (rakna.saknas || 0) + 1; continue; }
    if (m.status === "flera") {
      console.log(`  ✗ ${m.fornamn.padEnd(8)} ${m.traffar.length} elever – hoppas över: ${m.traffar.map((e) => `${e.uid} (${e.namn})`).join(", ")}`);
      rakna.flera = (rakna.flera || 0) + 1;
      continue;
    }
    const ref = db.collection("matchdagen").doc(m.uid);
    const s = await ref.get();
    const p = planeraSpelare(s.exists ? s.data() : null, m.fornamn);
    rakna[p.status] = (rakna[p.status] || 0) + 1;
    const vem = `${m.fornamn.padEnd(8)} ${m.uid} (${m.elevNamn})`;
    const extra = p.spelare ? ` – ${p.spelare.namn}, ${p.spelare.pos}, nr ${p.spelare.nr}, ${p.spelare.st}★, ${p.status === "harRedan" ? "id" : "nytt id"} ${p.spelare.id}` : "";
    console.log(`  ${p.status === "laggTill" ? "+" : p.status === "harRedan" ? "=" : "✗"} ${vem}: ${TEXT[p.status]}${extra}`);
    if (p.status === "laggTill") plan.push({ ref, fornamn: m.fornamn, vem });
  }
  console.log(`\nAtt lägga till: ${plan.length} · har redan: ${rakna.harRedan || 0} · fulla reserver: ${rakna.fulla || 0} · ` +
    `ingen klubb: ${rakna.ingenKlubb || 0} · ingen elev: ${rakna.saknas || 0} · flera elever: ${rakna.flera || 0}`);
  if (!SKARPT) return console.log("\nTorrkörning klar. Kör med --skarpt för att skriva.");

  let skrivna = 0;
  for (const { ref, fornamn, vem } of plan) {
    const p = await skriv(ref, fornamn);
    if (p.status === "laggTill") skrivna++;
    else console.log(`  ! ${vem}: ändrades under körningen – ${TEXT[p.status]}`);
  }
  console.log(`\nKlart: ${skrivna} spelare tillagda. Kör en ny torrkörning – den ska visa "Att lägga till: 0".`);
}

main().then(() => process.exit(0), (err) => {
  console.error(err);
  process.exit(1);
});
