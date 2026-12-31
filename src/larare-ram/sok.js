// ============================================================================
// Pluggporten – lärarsidans vänstermeny: sökningen "Vad vill du göra?" (#998)
// ----------------------------------------------------------------------------
// Fältet överst i menyn, och listan med träffar under det. I den smala menyn är det
// en knapp som öppnar fältet bredvid. Ctrl+K sköts av ram.js, som också går till träffen.
//   * sok-funktioner.js – allt som går att hitta. Där står hur man lägger till en rad.
//   * sok-traffar.js    – vad som passar det läraren skrev, bäst först
//   * sok-elever.js     – eleverna, och när de läses
//   * sok.css           – utseendet
// Raderna laddas när fältet får fokus. Eleverna i den valda klassen läses när läraren börjar
// skriva, och en annan klass först när läraren väljer den, en i taget.
//
// Fältet är en combobox: fokus stannar i det, pilarna flyttar i listan och Enter väljer.
// Träffarna är riktiga länkar, så de går att öppna i en ny flik.
// ============================================================================

import { h, ikon, nyttId } from "../larare-ui/grund.js";
import { studentCount } from "../teacher-classes-store.js";
import { elevkalla } from "./sok-elever.js";

const MAC = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || "");
const namnPa = (c) => c.name || c.id;

/**
 * @param {object} o
 * @param {() => {admin: boolean, klasser: object[], vald: string|null, elever: object[]}} o.lage  lärarens klasser, klassen i menyn och de elever sidan redan har läst
 * @param {(traff: {hash: string, grupp: string|null}) => boolean} o.ga  går till träffen. false = sidan har osparade ändringar
 */
export function sokfalt({ lage, ga, kalla = elevkalla(), ladda = () => import("./sok-traffar.js") }) {
  let motor = null; // sok-traffar.js
  let val = []; // det som går att välja i listan: { el, valj }
  let aktiv = 0, oppen = false, valjerKlass = false; // aktiv -1 = ingen: Enter gör inget förrän läraren har valt med pilarna
  let extra = []; // id för andra klasser som läraren har valt att söka i
  let laser = null, fel = null; // klassen som läses, och den som inte gick att läsa
  let laddfel = false; // sok-traffar.js gick inte att ladda
  let vantar = false; // Enter trycktes innan något fanns att välja

  const listId = nyttId("sok");
  const falt = h("input", { type: "text", class: "lu-inmatning lm-sokfalt", role: "combobox", name: "sok-lararsidan", placeholder: "Vad vill du göra?", "aria-label": "Sök: vad vill du göra?",
    autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": listId, "aria-keyshortcuts": MAC ? "Meta+K" : "Control+K" });
  const lista = h("div", { class: "lm-soklista", id: listId, role: "listbox", "aria-label": "Träffar" });
  const besked = h("p", { class: "lm-sokbesked", hidden: true });
  const panel = h("div", { class: "lm-sokpanel", hidden: true }, besked, lista);
  const sager = h("p", { class: "lm-dold", role: "status" });
  const ruta = h("div", { class: "lm-sokruta" }, ikon("search", 18), falt, h("kbd", { class: "lm-soktangent", "aria-hidden": "true" }, MAC ? "⌘ K" : "Ctrl K"), panel);
  const knapp = h("button", { type: "button", class: "lm-rad lm-sokknapp", "aria-expanded": "false", on: { click: () => fokus() } }, ikon("search"), h("span", { class: "lm-namn" }, "Sök"));
  const el = h("div", { class: "lm-sok", role: "search" }, knapp, ruta, sager);

  const skrivet = () => falt.value.trim();
  const vald = () => { const l = lage(); return l.klasser.find((c) => c.id === l.vald) || null; };
  /** Klasserna vars elever söks: den valda, de läraren har valt här och de som redan är lästa. Alltid klasser läraren har nu. */
  function sokta() {
    const v = vald(), { klasser } = lage(), valda = klasser.filter((c) => c !== v && extra.includes(c.id));
    return [v, ...valda, ...klasser.filter((c) => c !== v && !valda.includes(c) && kalla.klar(c))].filter(Boolean);
  }
  const olasta = () => { const s = sokta(); return lage().klasser.filter((c) => !s.includes(c) && studentCount(c)); };

  // --- Listan ---------------------------------------------------------------------
  function satt(i) {
    aktiv = i;
    val.forEach((v, n) => v.el.setAttribute("aria-selected", String(n === aktiv)));
    const e = val[aktiv]?.el;
    if (e) falt.setAttribute("aria-activedescendant", e.getAttribute("id"));
    else falt.removeAttribute("aria-activedescendant");
    e?.scrollIntoView?.({ block: "nearest" });
  }
  const rad = (tag, attr, bild, namn, under) => h(tag, { id: nyttId("traff"), role: "option", class: "lm-traff", tabindex: "-1", ...attr }, ikon(bild),
    h("span", { class: "lm-trafftext" }, h("span", { class: "lm-traffnamn" }, namn), under && h("span", { class: "lm-traffplats" }, under)));
  function lank(t) {
    const e = rad("a", { href: t.hash, on: { click: (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return; // ny flik, som vanligt
      ev.preventDefault();
      valj(t);
    } } }, t.ikon, t.namn, t.plats);
    return { el: e, traff: t, valj: () => valj(t) };
  }
  const handling = (bild, namn, gor) => ({ el: rad("div", { class: "lm-traff lm-traffgor", on: { click: gor } }, bild, namn), valj: gor });

  function visa(ja) {
    oppen = ja;
    panel.hidden = !ja;
    falt.setAttribute("aria-expanded", String(ja));
    if (ja) return;
    valjerKlass = vantar = false;
    falt.removeAttribute("aria-activedescendant");
    sager.textContent = "";
  }

  function rita({ till = null } = {}) {
    const text = skrivet();
    if (!text) return visa(false);
    const forr = val[aktiv]?.traff?.id;
    let hittade = [], rader = [], tom = "";
    if (valjerKlass) {
      rader = olasta().map((c) => handling("users", namnPa(c), () => sokIKlass(c)));
      tom = "Välj klassen som eleven går i.";
    } else {
      const { admin, klasser, vald: id } = lage();
      hittade = motor ? motor.traffar(text, { admin, klasser, vald: id, elever: kalla.ur(sokta()) }) : [];
      const andra = olasta();
      rader = hittade.map(lank);
      if (klasser.some((c) => c.id === fel?.id)) rader.push(handling("users", `Eleverna i ${namnPa(fel)} kunde inte läsas. Försök igen`, () => las(fel)));
      if (andra.length === 1) rader.push(handling("users", `Sök också bland eleverna i ${namnPa(andra[0])}`, () => sokIKlass(andra[0])));
      else if (andra.length) rader.push(handling("users", "Sök elever i en annan klass…", () => { valjerKlass = true; rita(); }));
      if (!motor && laddfel) tom = "Sökningen kunde inte laddas. Ladda om sidan om en stund."; // står kvar vad som än läses
      else if (laser) tom = `Läser eleverna i ${namnPa(laser)}…`;
      else if (!motor) tom = "Söker…";
      else if (!hittade.length) tom = `Inget hittades för "${text}". Prova ett annat ord.`;
    }
    val = rader;
    lista.replaceChildren(...val.map((v) => v.el));
    besked.textContent = tom;
    besked.hidden = !tom;
    // Det läraren står på ligger kvar när eleverna kommer in i listan, om hen har flyttat sig dit.
    const kvar = val.findIndex((v) => v.traff && (till ? till(v.traff) : aktiv > 0 && v.traff.id === forr));
    visa(true);
    satt(kvar < 0 && !hittade.length && !valjerKlass ? -1 : Math.max(0, kvar)); // en klass läses aldrig av ett Enter för mycket
    const antal = hittade.length;
    sager.textContent = valjerKlass ? `Välj klass. ${val.length} klasser.` : tom || `${antal} ${antal === 1 ? "träff" : "träffar"}`;
    if (vantar && antal && !laser) valj(hittade[0]);
  }

  // --- Läsa -------------------------------------------------------------------------
  async function las(klass, till) {
    fel = null;
    if (!klass || kalla.klar(klass)) return rita({ till });
    laser = klass;
    rita();
    try {
      await kalla.las(klass);
    } catch (err) {
      console.warn("Sökningen: eleverna kunde inte läsas", err);
      fel = klass;
    }
    if (laser === klass) laser = null;
    if (oppen && !valjerKlass) rita({ till });
  }
  function sokIKlass(klass) {
    valjerKlass = false;
    extra = [...extra, klass.id];
    // Den första träffen ur klassen man valde.
    las(klass, (t) => t.typ === "elev" && klass.studentIds.some((id) => `elev:${id}` === t.id));
  }
  function forbered() {
    if (motor) return;
    ladda().then((m) => {
      motor = m;
      if (oppen) rita();
    }, (err) => {
      console.error("Sökningen kunde inte laddas:", err);
      laddfel = true;
      if (oppen) rita();
    });
  }
  /** Det skrivna ändrades, eller fältet fick fokus med något skrivet. */
  function sok() {
    vantar = valjerKlass = false;
    aktiv = 0;
    if (!skrivet()) {
      extra = [];
      fel = null;
      return visa(false);
    }
    kalla.lar(lage().elever);
    forbered();
    las(vald());
  }

  // --- Välja ------------------------------------------------------------------------
  function valj(t) {
    visa(false);
    if (!ga(t)) return; // osparat på sidan: det skrivna och adressen är som de var
    falt.value = "";
    extra = [];
    stangRutan();
  }
  /** Den smala menyn: rutan med fältet fälls ut bredvid menyn. */
  function oppnaRutan() {
    el.classList.add("lm-sokoppen");
    knapp.setAttribute("aria-expanded", "true");
  }
  function stangRutan() {
    el.classList.remove("lm-sokoppen");
    knapp.setAttribute("aria-expanded", "false");
  }
  function fokus() {
    oppnaRutan();
    falt.focus();
    falt.select?.();
  }

  falt.addEventListener("input", sok);
  falt.addEventListener("focus", () => {
    oppnaRutan();
    forbered();
    if (skrivet()) sok();
  });
  falt.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const steg = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (steg) {
      e.preventDefault();
      if (!oppen) return sok();
      if (val.length) satt(aktiv < 0 && steg < 0 ? val.length - 1 : (aktiv + steg + val.length) % val.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!oppen) return sok();
      const v = val[aktiv];
      // Inget att välja än, för att raderna eller eleverna laddas: då väljs den första när den kommer.
      if (!v?.traff && (!motor || laser) && !valjerKlass) vantar = true;
      else if (v?.traff && (e.ctrlKey || e.metaKey)) window.open(v.traff.hash, "_blank", "noopener");
      else v?.valj();
    } else if (e.key === "Escape") {
      if (oppen) {
        e.preventDefault();
        e.stopPropagation(); // mobilens låda stängs först nästa gång
        if (!valjerKlass) return visa(false);
        valjerKlass = false;
        rita();
      } else if (el.classList.contains("lm-sokoppen") && knapp.getClientRects?.().length) {
        stangRutan();
        knapp.focus();
      }
    }
  });
  // Ett klick i listan tar inte fokus från fältet.
  panel.addEventListener("mousedown", (e) => e.preventDefault());
  el.addEventListener("focusout", (e) => {
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    visa(false);
    stangRutan();
  });

  return {
    el, fokus,
    /** Elever som en sida har läst: de läses inte igen. */
    lar: (elever) => kalla.lar(elever),
  };
}
