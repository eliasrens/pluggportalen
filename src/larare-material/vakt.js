// ============================================================================
// Pluggporten – Material och Admin: varning för osparade ändringar (#997)
// ----------------------------------------------------------------------------
// Så länge något är ifyllt och inte sparat får man inte lämna sidan, byta detalj
// eller stänga formuläret: fokus går till knappen som sparar, och en rad säger vad
// man gör först. Aldrig en webbläsarruta, utom när fliken stängs (går inte annars).
//   osparat() i larare-ui   raden "Du har ändringar som inte är sparade" räcker
//   egetFormular(form, …)   formulär med egna knappar säger till med data-osparat
// Routern (app.js) och menyn (larare-ram/ram.js) frågar window.__ppLamnaVakt.
// ============================================================================

import { h } from "../larare-ui/index.js";

const osparadRad = (rot) => [...(rot?.querySelectorAll(".lu-osparat") || [])].find((r) => !r.hidden);
/** Formuläret som har något osparat. Det får räkna om först: kod kan ha ändrat det utan att fälten sagt till. */
const formular = (rot) => {
  const alla = rot ? [rot, ...rot.querySelectorAll("[data-osparat]")] : [];
  for (const f of alla) f.ppKoll?.();
  return alla.find((f) => f.hasAttribute("data-osparat"));
};

/**
 * osparat() säger om något är ifyllt som skulle försvinna, och text vad läraren gör först. knapp får
 * fokus när svaret är nej. fel är raden där texten visas (annars läggs en till sist). Svarar koll(),
 * för ändringar som görs av koden.
 */
export function egetFormular(form, { osparat, text, knapp, fel }) {
  const besked = fel || form.appendChild(h("p", { class: "lu-fel", role: "alert" }));
  besked.setAttribute("data-osparat-besked", "");
  const koll = () => {
    if (osparat()) form.setAttribute("data-osparat", text);
    else form.removeAttribute("data-osparat");
    if (besked.dataset.osparatBesked) besked.textContent = besked.dataset.osparatBesked = "";
  };
  form.ppKoll = koll;
  form.ppStanna = () => {
    besked.textContent = besked.dataset.osparatBesked = text;
    const k = typeof knapp === "function" ? knapp() : knapp;
    (k && !k.disabled ? k : form.querySelector("input, select, textarea"))?.focus();
    besked.scrollIntoView?.({ block: "nearest" });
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
}

/** Finns osparade ändringar i `rot`? */
export const harOsparat = (rot) => !!(osparadRad(rot) || formular(rot));

/** Avbryt i frågan som väntar på svar (bekrafta()). Den ligger alltid sist. */
const avbrytIFragan = (rot) => [...([...rot.querySelectorAll(".lu-bekrafta")].at(-1)?.querySelectorAll("button") || [])].at(-1);

/**
 * true = inget är osparat. Annars visas vad som väntar, fokus går dit och svaret är false. Väntar en fråga
 * på svar går fokus till dess Avbryt: Enter får aldrig svara ja åt läraren.
 */
export function farLamna(rot) {
  const rad = osparadRad(rot), form = formular(rot);
  if (!rad && !form) return true;
  synliggor(rad || form, rot);
  if (!rad) form.ppStanna();
  else {
    rad.querySelector(".lu-osparat-text").textContent = "Spara eller ångra ändringarna innan du går vidare";
    rad.querySelector(".lu-knapp-huvud")?.focus();
  }
  avbrytIFragan(rot)?.focus();
  return false;
}

/** Vad som står i formuläret just nu, att jämföra med senare. */
export const innehallI = (form) => JSON.stringify([...new FormData(form)].map(([namn, v]) => [namn, String(v)]));

/**
 * Ett formulär i taget i `rot`. byt(stang) stänger det förra och svarar true, eller visar vad som är
 * osparat och svarar false: då ska det nya inte öppnas.
 */
export function ettFormular(rot) {
  let forra = null;
  return (stang) => {
    if (forra === stang) return true;
    if (!farLamna(rot)) return false;
    forra?.();
    forra = stang;
    return true;
  };
}

/**
 * Vakta sidan tills den svarade städaren körs. Adressen har redan bytts när routern frågar. Blir svarat
 * nej går webbläsaren tillbaka till sidans eget steg i historiken, så att stegen före och efter ligger
 * kvar. Kan den inte säga vilket steg det var skrivs adressen tillbaka där man står.
 * inloggad() = false släpper alltid förbi: då går inget att spara.
 */
export function vaktaSidan(rot, inloggad = () => true, win = window) {
  const nav = win.navigation;
  let forra = null, ater = null;
  const minns = (e) => (forra = e.from);
  const vakt = (e) => {
    if (!rot.isConnected) return false;
    if (ater && e.newURL === ater.url) { // tillbaka på sidan, som aldrig har bytts
      ater = null;
      farLamna(rot); // webbläsaren har rullat dit sidan stod: visa varningen igen
      e.stopImmediatePropagation?.();
      return true;
    }
    if (e.oldURL === e.newURL || !inloggad() || farLamna(rot)) return (ater = null), false;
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
    if (!harOsparat(rot)) return;
    e.preventDefault();
    e.returnValue = ""; // äldre Chrome kräver returnValue
  };
  win.__ppLamnaVakt = vakt;
  nav?.addEventListener("currententrychange", minns);
  win.addEventListener("beforeunload", stangerFliken);
  return () => {
    if (win.__ppLamnaVakt === vakt) win.__ppLamnaVakt = null;
    nav?.removeEventListener("currententrychange", minns);
    win.removeEventListener("beforeunload", stangerFliken);
  };
}
