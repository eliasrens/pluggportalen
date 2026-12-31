// ============================================================================
// Pluggporten – lärarsidans byggstenar: listan och detaljytan (#993)
// ----------------------------------------------------------------------------
// Som i skissen M2 (Elias val): stängd från början. När man väljer en rad ligger
// listan kvar och detaljerna öppnas till höger; en annan rad byter innehållet, så
// att en sak visas i taget. Stäng och Esc stänger, och fokus går tillbaka till
// raden. Under 1 100 px visas detaljerna i stället för listan, med en väg
// tillbaka (delar.css). Raderna är knappar med data-lu-valj (rad(), tabell()).
// ============================================================================

import { h, ikon, nyttId, pilfokus } from "./grund.js";
import { knapp } from "./knappar.js";

const SMALT = "(max-width: 1099px)";

/**
 * lista: innehållet till vänster. sidnamn: "Vad eleverna ser" ("Tillbaka till …").
 * visa(id) → { rubrik, bild?, under?, efter?, innehall }, eller null när raden inte finns.
 * farLamna() kan svara false för att stanna kvar (osparat().farLamna).
 * onByt(id | null) anropas när ytan öppnas, byter eller stängs, till exempel för adressen.
 */
export function detaljyta({ lista, sidnamn, visa, farLamna, onByt }) {
  const rubrikId = nyttId("detalj");
  let vald = null, sidaY = 0;
  const vanster = h("div", { class: "lu-lista", on: {
    click: (e) => {
      const b = e.target.closest("[data-lu-valj]");
      if (b) oppna(b.getAttribute("data-lu-valj"), { fokus: e.detail === 0 }); // 0 = tangentbordet
    },
    keydown: (e) => { if (e.target.closest("[data-lu-valj]")) pilfokus(e, knappar()); },
  } }, lista);
  const hoger = h("section", { class: "lu-detalj", "aria-labelledby": rubrikId, hidden: true });
  const el = h("div", { class: "lu-yta" }, vanster, hoger);
  const knappar = () => [...vanster.querySelectorAll("[data-lu-valj]")];
  const radFor = (id) => knappar().find((b) => b.getAttribute("data-lu-valj") === id);
  const smalt = () => matchMedia(SMALT).matches;

  function rita() {
    const d = vald === null ? null : visa(vald);
    if (d) {
      hoger.replaceChildren(
        knapp({ text: `Tillbaka till ${sidnamn}`, ikon: "chev", cls: "lu-tillbaka", onClick: () => stang() }),
        h("header", { class: "lu-detaljtopp" },
          h("div", { class: "lu-vaxer" },
            h("h2", { class: "lu-detaljrubrik lu-fokusmal", id: rubrikId, tabindex: "-1" }, d.bild && h("span", { "aria-hidden": "true" }, `${d.bild} `), d.rubrik),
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
      b.closest("li, tr")?.classList.toggle("lu-vald", ar);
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
    if (vald === null) {
      sidaY = window.scrollY;
      document.addEventListener("keydown", esc);
    }
    medRadenKvar(id, () => { vald = id; rita(); });
    hoger.scrollTop = 0;
    if (vald === null) { document.removeEventListener("keydown", esc); return false; }
    if (smalt()) window.scrollTo(0, 0);
    if (fokus || smalt()) hoger.querySelector(".lu-detaljrubrik").focus({ preventScroll: true });
    onByt?.(vald);
    return true;
  }
  function stang() {
    if (vald === null) return true;
    if (farLamna?.() === false) return false;
    const id = vald;
    document.removeEventListener("keydown", esc);
    medRadenKvar(id, () => { vald = null; rita(); });
    if (smalt()) window.scrollTo(0, sidaY);
    const rad = radFor(id);
    rad?.focus({ preventScroll: true });
    rad?.scrollIntoView({ block: "nearest" });
    onByt?.(null);
    return true;
  }
  /** Lyssnar på hela sidan, för i Safari får en klickad knapp inte fokus. En öppen meny eller dialog går före. */
  function esc(e) {
    if (!el.isConnected) return document.removeEventListener("keydown", esc);
    const dialog = e.target.closest?.("dialog");
    if (e.key !== "Escape" || e.defaultPrevented || (dialog && !dialog.contains(el))) return;
    e.preventDefault();
    stang();
  }
  return {
    el, oppna, stang,
    /** Rita om detaljerna och markeringen, till exempel när listan har ritats om. */
    uppdatera: rita,
    get vald() { return vald; },
  };
}
