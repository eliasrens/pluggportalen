// ============================================================================
// Pluggporten – sidorna under Klassen: varning för osparade ändringar (#995)
// ----------------------------------------------------------------------------
// Listor och formulär har raden "Du har ändringar som inte är sparade" (osparat()
// i larare-ui). Så länge den syns får man inte lämna sidan, byta klass, eller byta
// och stänga detaljytan: fokus går till Spara, och raden säger varför. Ångra tar
// bort ändringarna. Likadant med tabellen för nya elevkonton: Skapa eller Avbryt först,
// och med formulär som har egna knappar (fokusläget, en lektion): de säger till med
// attributet data-osparat, där texten står.
// Ingen webbläsarruta, utom när fliken stängs (kan inte göras annars).
// Vakten frågas av routern (app.js) och menyn (larare-ram/ram.js) som window.__ppLamnaVakt.
// ============================================================================

const osparadRad = (rot) => [...(rot?.querySelectorAll(".lu-osparat") || [])].find((r) => !r.hidden);
const formular = (rot) => rot?.querySelector("[data-osparat]");
/** Tabellen för nya konton (teacher-login-cards.js). Gick det fel är knapparna låsta, och då finns inget kvar att skapa. */
const kontotabell = (rot) => {
  const tabell = rot?.querySelector(".acct-editor");
  return tabell && !(skapar(tabell) && tabell.querySelector(".ae-flash").querySelector(".gc-err")) ? tabell : null;
};
const skapar = (tabell) => tabell.querySelector(".ae-cancel").disabled;

/** Finns osparade ändringar i `rot`? */
export const harOsparat = (rot) => !!(osparadRad(rot) || formular(rot) || kontotabell(rot));

/** true = inget är osparat. Annars visas raden, fokus går till Spara och svaret är false. */
export function farLamna(rot) {
  const rad = osparadRad(rot), form = formular(rot), konton = kontotabell(rot);
  if (!rad && !form && !konton) return true;
  if (!rad && form) {
    form.querySelector(".lu-fel").textContent = form.getAttribute("data-osparat");
    form.scrollIntoView?.({ block: "nearest" });
    form.querySelector(".lu-knapp-huvud").focus();
    return false;
  }
  if (!rad) {
    if (skapar(konton)) return false; // "Skapar konton… 2/5" står redan där
    konton.querySelector(".ae-flash").innerHTML = `<span class="gc-err">Skapa kontona eller avbryt innan du går vidare.</span>`;
    konton.querySelector(".ae-create").focus();
    return false;
  }
  // Ligger raden i en ihopfälld del öppnas den först.
  for (let e = rad.parentElement; e && e !== rot; e = e.parentElement) {
    if (e.hidden && e.id) rot.querySelector(`[aria-controls="${e.id}"]`)?.click();
  }
  rad.querySelector(".lu-osparat-text").textContent = "Spara eller ångra ändringarna innan du går vidare";
  rad.scrollIntoView?.({ block: "nearest" });
  rad.querySelector(".lu-knapp-huvud")?.focus();
  return false;
}

/** Vakta sidan så länge den ligger kvar i dokumentet. */
export function vaktaSidan(rot, win = window) {
  win.__ppLamnaVakt = (e) => {
    if (!rot.isConnected || e.oldURL === e.newURL || farLamna(rot)) return false;
    // Adressen har redan bytts när routern frågar. replaceState ger ingen ny hashchange.
    const gammal = String(e.oldURL || ""), i = gammal.indexOf("#");
    if (i >= 0 && win.location.hash !== gammal.slice(i)) win.history.replaceState(win.history.state, "", gammal.slice(i));
    return true;
  };
  const stangerFliken = (e) => {
    if (!rot.isConnected) return win.removeEventListener("beforeunload", stangerFliken);
    if (!harOsparat(rot)) return;
    e.preventDefault();
    e.returnValue = ""; // äldre Chrome kräver returnValue
  };
  win.addEventListener("beforeunload", stangerFliken);
}
