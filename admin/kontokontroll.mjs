// ============================================================================
// Kontokontroll (lokalt, Admin SDK) – LÄSER bara, ändrar ingenting
// ----------------------------------------------------------------------------
// Listar konton i Authentication som saknar dokument i både students och
// teacherAccounts (med skapad och senast inloggad), och räknar elever som står i
// en klass utan elevdokument samt elevdokument utan username. Kärnan:
// admin/kontokontroll-core.mjs. Rapporten skrivs bara i terminalen – den
// innehåller användarnamn, så lägg den aldrig i repot.
//
//   # emulatorn (båda måste vara satta)
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
//     node admin/kontokontroll.mjs
//   # det riktiga projektet: bara med projektets id utskrivet
//   node admin/kontokontroll.mjs --projekt=<projekt-id>
//
// Utan emulator och utan --projekt avbryts skriptet innan något ansluts.
// Inloggning för det riktiga projektet: se admin/_shared.mjs.
// ============================================================================

import { hamta, rapport, sammanstall } from "./kontokontroll-core.mjs";

const projekt = process.argv.slice(2).find((a) => a.startsWith("--projekt="))?.slice("--projekt=".length) || "";
const emulatorer = [process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_AUTH_EMULATOR_HOST].filter(Boolean).length;

function avbryt(text) {
  console.error(`✗ ${text}`);
  process.exit(1);
}

if (emulatorer === 1) avbryt("Sätt BÅDA FIRESTORE_EMULATOR_HOST och FIREBASE_AUTH_EMULATOR_HOST, eller ingen av dem.");
if (emulatorer === 2 && projekt) avbryt("--projekt gäller det riktiga projektet, men emulatorn är vald. Ta bort det ena.");
if (!emulatorer && !projekt) {
  avbryt("Ingen emulator är vald. Kör mot det riktiga projektet bara med --projekt=<projekt-id>.");
}

// Importen ansluter Admin SDK:t – därför först efter kontrollerna ovan.
const { auth, db, admin } = await import("./_shared.mjs");
const valt = admin.app().options.projectId;
if (projekt && projekt !== valt) avbryt(`--projekt=${projekt} stämmer inte med inloggningens projekt (${valt}).`);

try {
  console.log(`Mål: ${emulatorer ? "EMULATOR" : "RIKTIGT PROJEKT"} (${valt}) – läser bara\n`);
  console.log(rapport(sammanstall(await hamta({ auth, db }))));
} catch (err) {
  avbryt(`Kunde inte läsa: ${err.message}`);
}
process.exit(0);
