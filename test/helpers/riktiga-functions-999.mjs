// Webb-SDK:ts firebase-functions.js (CDN) → npm-paketet, kopplat till den RIKTIGA
// Functions-emulatorn i FUNCTIONS_EMULATOR_HOST. Används av larare-emulator-999.test.mjs
// i stället för fb-emu/functions.js, som bara kör adminCreateStudent utan emulatorn.
import { getFunctions as npmGetFunctions, connectFunctionsEmulator } from "firebase/functions";
export * from "firebase/functions";

const kopplade = new WeakSet();
export function getFunctions(app, region) {
  const f = npmGetFunctions(app, region);
  if (!kopplade.has(f)) {
    kopplade.add(f);
    const [host, port] = process.env.FUNCTIONS_EMULATOR_HOST.split(":");
    connectFunctionsEmulator(f, host, Number(port));
  }
  return f;
}
