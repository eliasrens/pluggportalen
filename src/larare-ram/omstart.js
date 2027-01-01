// ============================================================================
// Pluggporten – lärarsidan: sidan laddas om efter en lärares utloggning (#999)
// ----------------------------------------------------------------------------
// Firestore-klienten har en kö per konto med det som inte har skickats. Kön ligger kvar i minnet när
// kontot loggar ut, och skickas när samma konto loggar in igen. En gammal rättning kan då tyst skriva
// över en nyare, som en annan lärare har gjort under tiden. Kön går inte att tömma, men den försvinner
// med klienten. Därför har en flik bara en lärarinloggning: efter den laddas sidan om.
//   * Efter utloggningen laddas sidan om direkt, om servern svarar. Utan nät väntar det tills nätet är
//     tillbaka, så att den som sitter vid datorn inte får webbläsarens felsida.
//   * Har en elev loggat in under tiden får eleven vara i fred.
//   * Lärarinloggningen (teacher-gate.js) släpper ingen förbi innan sidan har laddats om.
// Laddas av teacher-role.js, som alla sidor där en lärare sparar något har, och av teacher-gate.js.
// Aldrig av elevsidan.
// ============================================================================

import { isTeacher, onAuthChange, onSessionLost } from "../auth.js";
import { auth } from "../firebase-config.js";

const TAPPAD = "pp:larare:utloggad"; // inloggningen ska säga "Du har loggats ut" även efter omladdningen
const VILA_MS = 10_000; // mellan försöken utan nät
const SVAR_MS = 5_000; // längre väntar inloggningen inte på servern

let larare = isTeacher() ? auth.currentUser?.uid ?? null : null; // läraren som är eller har varit inloggad
let maste = false;
let pagar = null;

/** Måste sidan laddas om innan nästa lärare loggar in? */
export const masteLaddaOm = () => maste;

onSessionLost(({ teacher }) => {
  if (!teacher) return;
  try { sessionStorage.setItem(TAPPAD, "1"); } catch { /* ingen lagring: beskedet uteblir */ }
});
/** Loggades läraren ut av sig själv före omladdningen? Svarar ja en gång. */
export function varTappad() {
  try {
    const ja = sessionStorage.getItem(TAPPAD) === "1";
    sessionStorage.removeItem(TAPPAD);
    return ja;
  } catch { return false; }
}

onAuthChange((nu) => {
  if (larare && (!nu.teacher || nu.uid !== larare)) {
    maste = true;
    laddaOmSnart();
  }
  if (nu.teacher) larare = nu.uid;
});

/** Vänta ms, eller tills nätet är tillbaka. */
const vila = (ms) => new Promise((klar) => {
  const ur = setTimeout(slut, ms);
  ur.unref?.(); // i node: håller inte igång ett test
  function slut() { clearTimeout(ur); globalThis.removeEventListener?.("online", slut); klar(); }
  globalThis.addEventListener?.("online", slut);
});
/** Någon annan har loggat in: rör inte sidan. */
const annanInloggad = () => Boolean(auth.currentUser && auth.currentUser.uid !== larare);

/** Ladda om nu, om servern svarar och ingen har loggat in under tiden. Svarar om det blev så. */
export async function laddaOm() {
  try {
    const svar = await fetch(location.pathname || "/", { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(SVAR_MS) });
    if (!svar.ok || auth.currentUser) return false;
  } catch { return false; }
  // Den förra läraren har redan fått frågan om det osparade, så ingen vakt ska stoppa omladdningen.
  globalThis.addEventListener?.("beforeunload", (e) => e.stopImmediatePropagation(), { capture: true, once: true });
  location.reload();
  return true;
}

function laddaOmSnart() {
  pagar ||= (async () => {
    for (;;) {
      await new Promise((klar) => setTimeout(klar, 0));
      const borta = !auth.currentUser; // utloggningen är klar när kontot är borta
      if (borta && await laddaOm()) return;
      if (annanInloggad()) return;
      await vila(borta ? VILA_MS : 50);
    }
  })().finally(() => { pagar = null; });
}
