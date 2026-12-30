// ============================================================================
// Pluggporten – tappad session (utbruten ur app.js, #982)
// ----------------------------------------------------------------------------
// Tappad session (#464): Auth blev null medan en elev- eller lärarsida var
// öppen (utan att man tryckte Logga ut). Byt till inloggningen – sidornas
// onLeaveRoute-städning stänger lyssnarna – och spärrsidan visar "Du har
// loggats ut" i stället för en tyst trasig sida med permission-denied.
// Stod eleven på en läxa kommer samma elev tillbaka dit efter inloggningen (#982).
// ============================================================================

import { onSessionLost, takeSessionLostNotice } from "./auth.js";
import { minnsMal } from "./inloggning-mal.js";

/** Kopplas en gång av app.js. `router` ritar om när adressen redan är inloggningens. */
export function kopplaTappadSession(router) {
  onSessionLost(({ studentId }) => {
    const hash = window.location.hash || "#/";
    const path = hash.slice(1).split("?")[0];
    const larare = path === "/larare" || path.startsWith("/larare/");
    if (!larare && !path.startsWith("/elev/")) return void takeSessionLostNotice();
    if (path === "/elev/laxor" && studentId) minnsMal(hash, studentId);
    const dit = larare ? "#/larare/hem" : "#/";
    if (hash === dit) router();
    else window.location.replace(dit);
  });
}
