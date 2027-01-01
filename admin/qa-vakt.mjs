// ============================================================================
// QA-skriptens vakt (#999): bara ett demo-projekt och lokala emulatoradresser.
// ----------------------------------------------------------------------------
// Laddas allra först i skriptet, före firebase, med emulatorerna skriptet behöver:
//
//   import "./qa-vakt.mjs?firestore,auth";
//
// Stannar skriptet med ett tydligt fel om GCLOUD_PROJECT inte börjar på demo- eller
// om en adress saknas eller inte är lokal. Även adresser skriptet inte har bett om
// ska vara lokala när de är satta. Skriptet ska inte ha några egna reservvärden.
// ============================================================================

export const ADRESSER = {
  firestore: "FIRESTORE_EMULATOR_HOST",
  auth: "FIREBASE_AUTH_EMULATOR_HOST",
  functions: "FUNCTIONS_EMULATOR_HOST",
  database: "FIREBASE_DATABASE_EMULATOR_HOST",
  storage: "FIREBASE_STORAGE_EMULATOR_HOST",
};
const DEMO = /^demo-[a-z0-9-]+$/;
const LOKAL = /^(127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/;

/** Det som är fel i miljön, en rad per fel. Tom lista = kör. */
export function miljoFel(env, behover) {
  const fel = [];
  if (!behover.length) fel.push("Skriptet säger inte vilka emulatorer det behöver.");
  for (const namn of behover) if (!Object.hasOwn(ADRESSER, namn)) fel.push(`Okänd emulator: ${namn}`);
  if (!DEMO.test(env.GCLOUD_PROJECT || "")) fel.push("GCLOUD_PROJECT ska vara ett demo-projekt, till exempel demo-qa.");
  for (const [namn, variabel] of Object.entries(ADRESSER)) {
    const adress = env[variabel];
    if (!adress && !behover.includes(namn)) continue;
    if (!LOKAL.test(adress || "")) fel.push(`${variabel} ska vara en lokal adress med port: 127.0.0.1, localhost eller [::1].`);
  }
  return fel;
}

const fraga = new URL(import.meta.url).search.slice(1);
if (fraga) {
  const fel = miljoFel(process.env, fraga.split(","));
  if (fel.length) {
    console.error(`Avbryter: skriptet körs bara mot emulatorn.\n${fel.map((f) => `  - ${f}`).join("\n")}`);
    process.exit(1);
  }
}
