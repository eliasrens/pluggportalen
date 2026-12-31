// ============================================================================
// Pluggporten – lärarsidans byggstenar: listan och detaljytan (#993)
// ----------------------------------------------------------------------------
// Som i skissen M2 (Elias val): stängd från början. När man väljer en rad ligger
// listan kvar och detaljerna öppnas till höger; en annan rad byter innehållet, så
// att en sak visas i taget. Stäng och Esc stänger, och fokus går tillbaka till
// raden. Under 1 100 px visas detaljerna i stället för listan, med en väg
// tillbaka (delar.css). Raderna är knappar med data-lu-valj (rad(), tabell());
// raden runt knappen är en li, en tr eller ett element med data-lu-rad.
// ============================================================================

import { fokusNara, h, ikon, nyttId, pilfokus } from "./grund.js";
import { knapp } from "./knappar.js";

const SMALT = "(max-width: 1099px)";

/**
 * lista: innehållet till vänster. sidnamn: "Vad eleverna ser" ("Tillbaka till …").
 * visa(id) → { rubrik, bild?, under?, efter?, innehall }, eller null när raden inte finns.
 * farLamna() kan svara false för att stanna kvar (osparat().farLamna).
 * onByt(id | null) anropas när ytan öppnas, byter eller stängs (även när raden försvunnit), till exempel för adressen.
 */
export function detaljyta({ lista, sidnamn, visa, farLamna, onByt }) {
  const rubrikId = nyttId("detalj");
  let vald = null, plats = 0, sidaY = 0;
  const vanster = h("div", { class: "lu-lista", on: {
    click: (e) => {
      const b = e.target.closest("[data-lu-valj]");
      if (b) oppna(b.getAttribute("data-lu-valj"), { fokus: e.detail === 0 }); // 0 = tangentbordet
    },
    // Rader som en sökning har dolt hoppas över.
    keydown: (e) => { if (e.target.closest("[data-lu-valj]")) pilfokus(e, knappar().filter((b) => b.checkVisibility?.() ?? true)); },
  } }, lista);
  const hoger = h("section", { class: "lu-detalj", "aria-labelledby": rubrikId, hidden: true });
  const el = h("div", { class: "lu-yta" }, vanster, hoger);
  const knappar = () => [...vanster.querySelectorAll("[data-lu-valj]")];
  const radFor = (id) => knappar().find((b) => b.getAttribute("data-lu-valj") === id);
  const iDetaljen = () => hoger.contains(document.activeElement);
  const tillRubriken = () => hoger.querySelector(".lu-detaljrubrik").focus({ preventScroll: true });
  const smalt = () => matchMedia(SMALT).matches;

  function rita() {
    if (radFor(vald)) plats = knappar().indexOf(radFor(vald));
    const d = vald === null ? null : visa(vald);
    if (d) {
      hoger.replaceChildren(
        knapp({ text: `Tillbaka till ${sidnamn}`, ikon: "chev", cls: "lu-tillbaka", onClick: () => stang() }),
        h("header", { class: "lu-detaljtopp" },
          h("div", { class: "lu-vaxer" },
            h("h2", { class: "lu-detaljrubrik", id: rubrikId, tabindex: "-1" }, d.bild && h("span", { "aria-hidden": "true" }, `${d.bild} `), d.rubrik),
            d.under && h("p", { class: "lu-svag lu-detaljunder" }, d.under)),
          d.efter,
          h("button", { type: "button", class: "lu-knapp lu-stang", "aria-label": "Stäng detaljerna", on: { click: () => stang() } }, h("span", { class: "lu-knapp-text" }, "Stäng"), ikon("x"))),
        h("div", { class: "lu-detaljinnehall" }, d.innehall));
    } else {
      vald = null;
      hoger.replaceChildren();
    }
    hoger.hidden = !d;
    el.classList.toggle("lu-delad", !!d);
    for (const b of knappar()) {
      const ar = b.getAttribute("data-lu-valj") === vald;
      if (ar) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      b.closest("li, tr, [data-lu-rad]")?.classList.toggle("lu-vald", ar);
    }
  }
  /** Ändra ytan utan att raden man tryckte på flyttar sig, även när listan byter bredd. */
  function medRadenKvar(id, gor) {
    const y = () => radFor(id)?.getBoundingClientRect().top;
    const fore = y();
    gor();
    if (fore !== undefined && !smalt()) vanster.scrollTop += y() - fore;
  }

  function oppna(id, { fokus = false } = {}) {
    if (id === vald) { if (fokus) hoger.querySelector(".lu-detaljrubrik")?.focus(); return true; }
    if (vald !== null && farLamna?.() === false) return false;
    const forra = vald, inne = iDetaljen();
    if (forra === null) {
      sidaY = window.scrollY;
      document.addEventListener("keydown", esc);
    }
    medRadenKvar(id, () => { vald = id; rita(); });
    hoger.scrollTop = 0;
    if (vald === null) {
      if (forra === null) document.removeEventListener("keydown", esc); else stada(forra, inne);
      return false;
    }
    if (smalt()) window.scrollTo(0, 0);
    if (fokus || inne || smalt()) tillRubriken();
    onByt?.(vald);
    return true;
  }
  function stang() {
    if (vald === null) return true;
    if (farLamna?.() === false) return false;
    const id = vald;
    medRadenKvar(id, () => { vald = null; rita(); });
    stada(id, true);
    return true;
  }
  /** Efter varje stängning, även när den valda raden inte finns längre. */
  function stada(id, flyttaFokus) {
    document.removeEventListener("keydown", esc);
    if (smalt()) window.scrollTo(0, sidaY);
    if (flyttaFokus) {
      // Är raden borta: den som tog dess plats, annars rubriken över den tomma listan.
      const rad = radFor(id) ?? knappar()[Math.min(plats, knappar().length - 1)];
      rad?.focus({ preventScroll: true });
      rad?.scrollIntoView({ block: "nearest" });
      if (!rad) fokusNara([vanster]);
    }
    onByt?.(null);
  }
  /** Rita om detaljerna och markeringen, till exempel när listan har ritats om. Fokus stannar på samma knapp eller fält. */
  function uppdatera() {
    const id = vald, inne = iDetaljen(), har = document.activeElement;
    const nr = inne ? kontroller().indexOf(har) : -1;
    medRadenKvar(id, rita);
    if (id === null) return;
    if (vald === null) return stada(id, inne);
    if (!inne) return;
    const ny = kontroller()[nr];
    if (ny && ny.tagName === har.tagName && namn(ny) === namn(har)) ny.focus({ preventScroll: true });
    if (!iDetaljen()) tillRubriken();
  }
  const kontroller = () => [...hoger.querySelectorAll("button, a, input, select, textarea")];
  const namn = (e) => e.getAttribute("aria-label") ?? e.textContent;
  /** Lyssnar på hela sidan, för i Safari får en klickad knapp inte fokus. En öppen meny eller dialog går före. */
  function esc(e) {
    if (!el.isConnected) return document.removeEventListener("keydown", esc);
    const dialog = e.target.closest?.("dialog");
    if (e.key !== "Escape" || e.defaultPrevented || (dialog && !dialog.contains(el))) return;
    e.preventDefault();
    stang();
  }
  return {
    el, oppna, stang, uppdatera,
    get vald() { return vald; },
  };
}
