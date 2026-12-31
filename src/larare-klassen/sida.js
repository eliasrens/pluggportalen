// ============================================================================
// Pluggporten – sidorna under Klassen: det gemensamma (#995, epic #985)
// ----------------------------------------------------------------------------
// Alla fem sidorna byggs av byggstenarna i src/larare-ui/ (M2 i färgen Hav). Här
// ligger stilen, sidhuvudet med ? (hjälptexten), detaljytan med egen adress och
// värden för de äldre formulären. Laddas med import() (#271).
//
// En sida är sidan(vy) → { el, visa?(), synka?(), stada?() }. vy kommer från
// teacher-mina-klasser.js: { ctx, cls, store, admin, nu, oppnad(detalj), bytDel(del), farLamna(rot), hjalp, flash }.
//   nu       – sidans plats i adressen: { sida, del, oppen, elev }
//   oppnad() – en detalj ({ elev: id } eller { oppen: nyckel }) öppnades, eller stängdes (null): adressen följer med
//   bytDel() – läraren valde en annan del av sidan (en flik): adressen följer med
// visa() anropas när adressen har bytts på samma sida och klass (bakåtknappen, en länk).
// synka() när något på klassen har sparats som läraren inte ser längre (tur.js): visa det som gäller nu.
// stada() när sidan eller klassen byts: stäng lyssnare.
// ============================================================================

import { detaljyta, fallbar, h, laddaLarareUi, sidhuvud } from "../larare-ui/index.js";
import { errText, wireHashLinks } from "../teacher-shared.js";

let stil = null;
const hamtaStil = (fil) => new Promise((klar) => {
  document.head.append(h("link", { rel: "stylesheet", href: new URL(`./${fil}`, import.meta.url).href, on: { load: klar, error: klar } }));
  setTimeout(klar, 1500);
});
/** Stilarna, innan sidan ritas. Väntar högst en kort stund: går det fel visas sidan ändå. */
export function laddaStil() {
  stil ||= laddaLarareUi().then(() => Promise.all(["klassen.css", "elever.css", "hur.css", "ser.css", "schema.css", "klasscentret.css"].map(hamtaStil)));
  return stil;
}

let nr = 0;
/** Ett litet ? som visar och döljer en hjälptext. html är sidans egen text, aldrig något någon skrivit in. */
export function hjalp(html, ctx, namn = "Hjälp om sidan") {
  const id = `kl-hjalp-${++nr}`;
  const text = h("p", { class: "lu-svag kl-hjalptext", id, role: "note", hidden: true });
  text.innerHTML = html;
  if (ctx) wireHashLinks(ctx, text);
  const knapp = h("button", { type: "button", class: "lu-ikonknapp kl-fraga", "aria-label": namn, title: namn, "aria-expanded": "false", "aria-controls": id, on: { click: () => {
    text.hidden = !text.hidden;
    knapp.setAttribute("aria-expanded", String(!text.hidden));
  } } }, "?");
  return { knapp, text };
}

/** Sidans huvud: rubriken, klassen, ? och knapparna till höger (högst en ifylld). */
export function huvud(vy, { rubrik, info, knappar = [] }) {
  const { knapp, text } = hjalp(vy.hjalp, vy.ctx);
  const topp = sidhuvud({ rubrik, klass: vy.cls.name || vy.cls.id, knappar });
  const antal = info && h("span", { class: "lu-sidklass kl-antal" }, info);
  topp.querySelector(".lu-sidrubrik").after(h("span", { class: "kl-huvudinfo lu-vaxer" }, antal, knapp));
  return h("div", { class: "kl-huvud" }, topp, text, vy.flash && flash(vy.flash));
}
/** Engångsbesked, till exempel från Admin → Skapa klass (#805). */
function flash(html) {
  const e = h("p", { class: "lu-brod kl-flash", role: "status" });
  e.innerHTML = html;
  return e;
}

/**
 * Lista och detaljyta där den öppna detaljen har en egen adress, så att bakåtknappen stänger den.
 * iAdressen(id) → { elev: id } eller { oppen: nyckel }. visa(id) svarar som i detaljyta(), och får ha
 * stada(): den körs när detaljen byts eller stängs, så att lyssnare aldrig blir kvar.
 */
export function medDetaljer(vy, { lista, sidnamn, iAdressen, visa }) {
  let stada = null;
  const slut = () => { const s = stada; stada = null; s?.(); };
  const yta = detaljyta({
    lista, sidnamn,
    farLamna: () => vy.farLamna(yta.el.querySelector(".lu-detalj")),
    visa: (id) => {
      slut();
      const d = visa(id);
      stada = d?.stada || null;
      return d;
    },
    onByt: (id) => {
      if (!id) slut();
      vy.oppnad(id && iAdressen(id));
    },
  });
  /** Öppna detaljen id, eller stäng (null), som adressen säger. En detalj som inte finns tas bort ur adressen. */
  const folj = (id) => {
    if (!id) return void yta.stang();
    if (!yta.oppna(id)) vy.oppnad(yta.vald && iAdressen(yta.vald));
  };
  return { el: yta.el, yta, folj, stada: slut };
}

/** En sida utan detaljer: samma luft och rullning som listan. */
export const enkelSida = (...barn) => h("div", { class: "lu-yta" }, h("div", { class: "lu-lista" }, ...barn));

/**
 * Hämta något till en värd: "Laddar …", sedan innehållet, eller ett fel på samma plats.
 * galler() = false när detaljen har hunnit stängas; då skrivs inget.
 */
export async function hamtaTill(vard, vad, hamta, galler = () => true) {
  vard.replaceChildren(h("p", { class: "lu-svag", role: "status" }, `Laddar ${vad}…`));
  try {
    const barn = await hamta();
    if (galler() && barn !== undefined) vard.replaceChildren(...[barn].flat().filter(Boolean));
  } catch (err) {
    if (galler()) vard.replaceChildren(h("p", { class: "lu-fel", role: "alert" }, `Kunde inte ladda ${vad}: ${errText(err)}`));
  }
}

/**
 * En ihopfälld del med egen adress (?oppen=nyckel), som bakåtknappen stänger. rita() bygger innehållet
 * första gången den öppnas, och om() bygger om det. folj() öppnar eller stänger som adressen säger, och
 * slapp() släpper adressen till detaljytan: då ligger delen kvar öppen när detaljen stängs.
 */
export function fallMedAdress(vy, nyckel, { rubrik, info, niva, rita }) {
  const vard = h("div");
  let iAdressen = false, ritad = false;
  const om = () => { ritad = true; vard.replaceChildren(...[rita(vard)].flat().filter(Boolean)); };
  const el = fallbar({ rubrik, info, innehall: vard, niva, onVaxla: (ut) => {
    if (ut && !ritad) om();
    if (ut && !vy.nu.oppen) {
      iAdressen = true;
      vy.oppnad({ oppen: nyckel });
    } else if (!ut && vy.nu.oppen === nyckel) {
      iAdressen = false;
      vy.oppnad(null);
    }
  } });
  const knappen = el.querySelector(".lu-fallknapp");
  const ar = () => knappen.getAttribute("aria-expanded") === "true";
  return {
    el,
    om: () => { if (ritad) om(); },
    oppna: () => { if (!ar()) knappen.click(); },
    slapp: () => (iAdressen = false),
    folj() {
      const ska = vy.nu.oppen === nyckel;
      if (ska ? !ar() : iAdressen && ar()) knappen.click();
      iAdressen = ska;
      if (ska) el.scrollIntoView({ block: "nearest" });
    },
  };
}

/** Kör gor() en gång, när `sidan` inte längre ligger i `app` – vart läraren än gick, och hur. */
export function narBorta(sidan, app, gor) {
  const vakt = new MutationObserver(() => {
    if (sidan.isConnected) return;
    vakt.disconnect();
    gor();
  });
  vakt.observe(app, { childList: true });
}

/** Rubriken för en del i detaljytan. */
export const del = (rubrik, ...barn) => h("section", { class: "kl-del" }, h("h3", { class: "lu-underrubrik" }, rubrik), ...barn);

