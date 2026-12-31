// ============================================================================
// Pluggporten – sidorna under Klassen: varning för osparade ändringar (#995)
// ----------------------------------------------------------------------------
// Listor och formulär har raden "Du har ändringar som inte är sparade" (osparat()
// i larare-ui). Så länge den syns får man inte lämna sidan, byta klass, eller byta
// och stänga detaljytan: fokus går till Spara, och raden säger varför. Ångra tar
// bort ändringarna. Likadant med tabellen för nya elevkonton: Skapa eller Avbryt först,
// och med formulär som har egna knappar (fokusläget, en lektion, mynt): de säger till med
// attributet data-osparat, där texten står. egetFormular() sköter det åt dem.
// Ingen webbläsarruta, utom när fliken stängs (kan inte göras annars).
// Under 1 100 px ligger listan bakom detaljerna: då står beskedet i dem, med en knapp till ändringarna.
// Vakten frågas av routern (app.js) och menyn (larare-ram/ram.js) som window.__ppLamnaVakt.
// ============================================================================

import { h, knapp } from "../larare-ui/index.js";

const osparadRad = (rot) => [...(rot?.querySelectorAll(".lu-osparat") || [])].find((r) => !r.hidden);
const formular = (rot) => rot?.querySelector("[data-osparat]");
/** Tabellen för nya konton (teacher-login-cards.js). Gick det fel är knapparna låsta, och då finns inget kvar att skapa. */
const kontotabell = (rot) => {
  const tabell = rot?.querySelector(".acct-editor");
  return tabell && !(skapar(tabell) && tabell.querySelector(".ae-flash").querySelector(".gc-err")) ? tabell : null;
};
const skapar = (tabell) => tabell.querySelector(".ae-cancel").disabled;

/**
 * Ett formulär med egna knappar. osparat() säger om något är ifyllt som skulle försvinna, och text vad
 * läraren gör först. knapp får fokus när vakten säger nej. rensa (valfri) syns bara när något är osparat,
 * och fel är raden där texten visas (annars läggs en till sist). Svarar koll(), för ändringar som görs av koden.
 */
export function egetFormular(form, { osparat, text, knapp, rensa, fel }) {
  const besked = fel || form.appendChild(h("p", { class: "lu-fel", role: "alert" }));
  besked.setAttribute("data-osparat-besked", "");
  knapp.setAttribute("data-osparat-knapp", "");
  const koll = () => {
    const ja = !!osparat();
    if (ja) form.setAttribute("data-osparat", text);
    else form.removeAttribute("data-osparat");
    if (rensa) rensa.hidden = !ja;
    besked.textContent = "";
  };
  form.addEventListener("input", koll);
  form.addEventListener("change", koll);
  koll();
  return koll;
}

/** Öppna de ihopfällda delarna runt `e`, så att det syns. */
function synliggor(e, rot) {
  for (let f = e.parentElement; f && f !== rot; f = f.parentElement) {
    if (f.hidden && f.id) rot.querySelector(`[aria-controls="${f.id}"]`)?.click();
    if (f.tagName === "DETAILS") f.open = true;
  }
  e.scrollIntoView?.({ block: "nearest" });
}

/** Detaljerna som ligger i vägen för `e`: under 1 100 px visas de i stället för listan. */
function skymmer(e) {
  const lista = e.closest(".lu-lista");
  if (lista?.getClientRects?.().length !== 0) return null;
  const detalj = lista.parentElement.querySelector(".lu-detalj");
  return detalj && !detalj.hidden ? detalj : null;
}
/** Säg i detaljerna att sidan bakom har ändringar. Knappen stänger dem, som Tillbaka, och visar vad som är osparat. */
function sagIDetaljen(detalj, rot) {
  detalj.querySelector(".kl-skymd")?.remove();
  const visa = knapp({ text: "Visa ändringarna", onClick: () => {
    ruta.remove();
    detalj.querySelector(".lu-tillbaka").click();
    if (detalj.hidden) farLamna(rot);
  } });
  const ruta = h("div", { class: "kl-skymd" }, h("p", { class: "lu-fel", role: "alert" }, "Det finns ändringar som inte är sparade på sidan bakom. Spara eller ångra dem innan du går vidare."), visa);
  detalj.querySelector(".lu-tillbaka").after(ruta);
  visa.focus();
  ruta.scrollIntoView?.({ block: "nearest" });
}

/** Finns osparade ändringar i `rot`? */
export const harOsparat = (rot) => !!(osparadRad(rot) || formular(rot) || kontotabell(rot));

/** true = inget är osparat. Annars visas raden, fokus går till Spara och svaret är false. */
export function farLamna(rot) {
  const rad = osparadRad(rot), form = formular(rot), konton = kontotabell(rot);
  if (!rad && !form && !konton) return true;
  const detalj = skymmer(rad || form || konton);
  if (detalj) {
    if (farLamna(detalj)) sagIDetaljen(detalj, rot); // annars säger detaljerna själva vad som är osparat där
    return false;
  }
  if (!rad && form) {
    const besked = form.querySelector("[data-osparat-besked]") || form.querySelector(".lu-fel");
    const knapp = form.querySelector("[data-osparat-knapp]") || form.querySelector(".lu-knapp-huvud");
    besked.textContent = form.getAttribute("data-osparat");
    synliggor(form, rot);
    (knapp.disabled ? form.querySelector("input, select, textarea") : knapp).focus();
    besked.scrollIntoView?.({ block: "nearest" });
    return false;
  }
  if (!rad) {
    synliggor(konton, rot);
    if (skapar(konton)) return false; // "Skapar konton… 2/5" står redan där
    konton.querySelector(".ae-flash").innerHTML = `<span class="gc-err">Skapa kontona eller avbryt innan du går vidare.</span>`;
    konton.querySelector(".ae-create").focus();
    return false;
  }
  rad.querySelector(".lu-osparat-text").textContent = "Spara eller ångra ändringarna innan du går vidare";
  synliggor(rad, rot);
  rad.querySelector(".lu-knapp-huvud")?.focus();
  return false;
}

/**
 * Vakta sidan tills den svarade städaren körs, eller så länge den ligger kvar i dokumentet.
 * inloggad() = false släpper alltid förbi: då går inget att spara, och inloggningen ska visas.
 *
 * Adressen har redan bytts när routern frågar. Blir svarat nej går webbläsaren tillbaka till sidans
 * eget steg i historiken, så att stegen före och efter ligger kvar. Kan den inte säga vilket steg det
 * var, eller har steget ersatts, skrivs adressen tillbaka där man står.
 */
export function vaktaSidan(rot, win = window, inloggad = () => true) {
  const nav = win.navigation;
  let forra = null; // steget som adressen senast lämnade
  let ater = null; // steget som webbläsaren är på väg tillbaka till
  let fri = false;
  const minns = (e) => (forra = e.from);
  const dialog = () => document.body.querySelector(".le-modal"); // Byt lösenord ligger utanför sidan
  const farAlla = () => farLamna(dialog()) && farLamna(rot);
  const vakt = (e) => {
    if (!rot.isConnected) return false;
    if (ater && e.newURL === ater.url) { // tillbaka på sidan, som aldrig har bytts
      ater = null;
      farAlla(); // webbläsaren har rullat dit sidan stod: visa varningen igen
      e.stopImmediatePropagation?.();
      return true;
    }
    if (fri || e.oldURL === e.newURL || !inloggad() || farAlla()) {
      fri = false;
      ater = null;
      return false;
    }
    const gammal = String(e.oldURL || ""), i = gammal.indexOf("#");
    if (i >= 0 && win.location.hash !== gammal.slice(i)) {
      if (!ater && forra?.url === gammal && forra.index >= 0 && forra.key !== nav.currentEntry.key) ater = forra;
      if (ater) nav.traverseTo(ater.key).finished.catch(() => {});
      else win.history.replaceState(win.history.state, "", gammal.slice(i));
    }
    e.stopImmediatePropagation?.(); // sidan är kvar: inget annat får städa undan för adressbytet
    return true;
  };
  const stangerFliken = (e) => {
    if (!harOsparat(dialog()) && !harOsparat(rot)) return;
    e.preventDefault();
    e.returnValue = ""; // äldre Chrome kräver returnValue
  };
  win.__ppLamnaVakt = vakt;
  nav?.addEventListener("currententrychange", minns);
  win.addEventListener("beforeunload", stangerFliken);
  return {
    /** Släpp förbi nästa adressbyte: sidan stänger själv en detalj. */
    slapp: () => (fri = true),
    stada() {
      if (win.__ppLamnaVakt === vakt) win.__ppLamnaVakt = null;
      nav?.removeEventListener("currententrychange", minns);
      win.removeEventListener("beforeunload", stangerFliken);
    },
  };
}
