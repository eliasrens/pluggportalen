// ============================================================================
// Pluggporten – lärarsidans ram: vänstermenyn (src/larare-ram/ram.js, #994)
// ----------------------------------------------------------------------------
// Epic #985, enligt M2 i färgen Hav. Menyn ligger bredvid sidorna (#larare-ram i
// body) och finns kvar när man byter sida. Uppifrån och ned: märket (till Hem),
// sökningen, klassen, menygrupperna (TEACHER_GROUPS och TEACHER_TABS i teacher-shared.js) och
// profilen. Ryms den inte på höjden rullar bara grupperna.
//   * grupper.js     – vilka grupper som är öppna
//   * sok.js         – sökningen "Vad vill du göra?" (#998), med sok-funktioner.js, sok-traffar.js,
//                      sok-elever.js och sok.css. Nya rader i sökningen skrivs i sok-funktioner.js.
//   * klassval.js    – klassväljaren; valet sparas i teacher-classes-store.js
//   * klassadress.js – vad ett klassbyte gör med adressen
//   * profil.js      – mörkt eller ljust, Hjälp och guide och Logga ut
//   * utloggning.js  – det sista sparas innan läraren loggas ut
//   * kontobyte.js   – inget från den förra läraren är kvar när nästa loggar in
//   * ram.css        – utseendet; platsen bredvid sidan ligger i styles/42-larare-meny.css
// Vilka adresser som har menyn bestämmer visaMeny() i teacher-shared.js.
//
// Varje sida anropar teacherNav(ctx, sida), som laddar den här filen med import()
// (#271) och anropar visaRam. Läser inget nytt: klasserna och kontot är redan
// cachade, och "att rätta" läses högst var femte minut (prov-att-ratta.js). När läraren
// rättar räknas märket om ur det som redan är läst.
// ============================================================================

import { h, ikon, laddaLarareUi } from "../larare-ui/grund.js";
import { bytTema, lasTema } from "../larare-ui/tema.js";
import { TEACHER_TABS, isAdmin, navGroups } from "../teacher-shared.js";
import { gallandeKlass, hittaKlass, onKlass, readSavedClass, saveClass, sortClasses } from "../teacher-classes-store.js";
import { filterClasses, myRole } from "../teacher-role.js";
import { getClasses } from "../data-classes.js";
import { onAuthChange, signOutCurrent } from "../auth.js";
import { auth, db } from "../firebase-config.js";
import * as firestore from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { skapaGrupper } from "./grupper.js";
import { klassRullgardin, klassval } from "./klassval.js";
import { adressForKlass, adressPaPlats } from "./klassadress.js";
import { profil } from "./profil.js";
import { sokfalt } from "./sok.js";
import { allaSparade, sparar } from "../larare-klassen/tur.js";
import { harMissat, minnsOsparat, sagOsparat } from "../larare-klassen/missat.js";
import { sparaKlart, TAK_MS } from "./utloggning.js";
import { onRaknare } from "../prov/prov-raknare.js";
import "./kontobyte.js";

/** Låset och kalendern vid klasserna följer klockan. */
const TICK_MS = 15_000;
const LITEN = "(max-width: 799px)";

let ram = null;
let stil = null;
let nr = 0; // senaste visaRam: ett långsamt svar för förra sidan skriver inte över

/** Stilarna, innan menyn läggs in. Väntar högst en kort stund. */
function laddaStil() {
  stil ||= Promise.all([laddaLarareUi(), ...["ram.css", "sok.css"].map((fil) => new Promise((klar) => {
    document.head.append(h("link", { rel: "stylesheet", href: new URL(`./${fil}`, import.meta.url).href, on: { load: klar, error: klar } }));
    setTimeout(klar, 1500);
  }))]);
  return stil;
}

/**
 * Visa var man är. sida = menyradens nyckel ("" = ingen, t.ex. en okänd sida). klasser = klasserna
 * sidan redan har läst; ändrar sidan i dem (fokusläge, elever) följer menyn med vid klasserAndrade().
 * elever() = eleverna sidan redan har läst, så att sökningen inte läser dem igen.
 */
export async function visaRam(ctx, sida, { klasser = null, elever = null } = {}) {
  const jag = ++nr;
  await laddaStil();
  if (jag !== nr) return;
  const admin = isAdmin(), uid = auth.currentUser?.uid || "";
  if (ram && (ram.admin !== admin || ram.uid !== uid)) taBort();
  ram ||= byggRam(admin, uid);
  ram.visa(ctx, sida, klasser, elever);
}

/** Ett annat konto, eller ingen inloggad: inget från det förra ligger kvar, varken klasserna eller sökningen och dess elever. */
function taBort() {
  ram?.stada();
  ram = null;
  nr++; // ett svar som är på väg till den gamla menyn används inte
}

function byggRam(admin, uid) {
  let ctx = null, sida = null, klasser = [], egna = null, elever = null, roll = null;
  const grupper = skapaGrupper();

  // --- Klassen ------------------------------------------------------------------
  const vald = () => gallandeKlass(klasser)?.id || null;
  function valj(id) {
    if (id === readSavedClass()) return stang();
    const till = adressForKlass(location.hash, id);
    // Osparade ändringar: sidans egen varning. "Avbryt" = klassen byts inte.
    const paPlats = till ? null : adressPaPlats(location.hash, id);
    const ny = till || paPlats;
    if (ny && window.__ppLamnaVakt?.({ oldURL: location.href, newURL: location.href.split("#")[0] + ny })) return ritaKlass();
    saveClass(id);
    if (paPlats) history.replaceState(history.state, "", paPlats);
    if (till) ctx.go(till);
  }
  const val = klassval({ valj });
  const toppval = klassRullgardin({ valj });
  function ritaKlass() {
    const lage = { klasser: sortClasses(klasser), vald: vald() };
    val.rita(lage);
    toppval.rita(lage);
    toppval.el.hidden = !klasser.length;
  }
  async function lasKlasser() {
    const min = nr;
    try {
      roll = await myRole();
      const lista = egna || filterClasses(await getClasses(), roll);
      if (min !== nr) return false;
      klasser = lista;
    } catch (err) {
      console.warn("Menyn: klasserna kunde inte läsas", err);
      return false;
    }
    return true;
  }
  /** ?klass= i adressen (id eller namn) väljer klassen, på alla sidor. En gång: sedan gäller valet i menyn. */
  let foljd = null;
  function foljAdressen() {
    if (location.hash === foljd) return;
    foljd = location.hash;
    const c = hittaKlass(klasser, new URLSearchParams(location.hash.split("?")[1] || "").get("klass"));
    if (c && c.id !== readSavedClass()) saveClass(c.id);
  }

  // --- Grupperna ------------------------------------------------------------------
  const markeN = [];
  const marke = () => { const m = h("span", { class: "lm-antal", hidden: true }); markeN.push(m); return m; };
  const rader = new Map(); // sidans nyckel → raden
  const ritade = navGroups(admin).map((g) => {
    const sidor = h("div", { class: "lm-sidor", id: `lm-sidor-${g.key}` }, g.tabs.map((t) => {
      const rad = h("a", { class: "lm-rad", href: t.hash, on: { click: (e) => klickaRad(e, t) } }, ikon(t.icon), h("span", { class: "lm-namn" }, t.label), t.key === "prov" && marke());
      rader.set(t.key, rad);
      return rad;
    }));
    if (g.rubrik === false) return { ...g, el: h("div", { class: "lm-grupp" }, sidor) };
    const har = h("span", { class: "lm-dold" });
    const knapp = h("button", { type: "button", class: "lm-gruppknapp", "aria-controls": sidor.id, on: { click: () => { grupper.vaxla(g.key); ritaGrupper(); } } },
      h("span", { class: "lm-namn" }, g.label), har, g.tabs.some((t) => t.key === "prov") && marke(), ikon("chev", 16));
    return { ...g, el: h("div", { class: "lm-grupp" }, knapp, sidor), knapp, sidor, har };
  });
  function ritaGrupper() {
    for (const g of ritade) {
      if (!g.knapp) continue;
      const oppen = grupper.arOppen(g.key), harSidan = g.tabs.some((t) => t.key === sida);
      g.knapp.setAttribute("aria-expanded", String(oppen));
      g.sidor.hidden = !oppen;
      g.el.classList.toggle("lm-oppen", oppen);
      g.el.classList.toggle("lm-har", harSidan);
      g.har.textContent = harSidan && !oppen ? `, du är på ${g.tabs.find((t) => t.key === sida).label}. ` : "";
    }
  }
  function klickaRad(e, t) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; // ny flik, som vanligt
    // Sidan man redan står på: stanna, i stället för att lägga en likadan sida i historiken.
    if (location.hash.split("?")[0] === t.hash && (t.group === "klassen" || location.hash === t.hash)) {
      e.preventDefault();
      window.scrollTo(0, 0);
    }
    stang();
  }

  // --- Sökningen -------------------------------------------------------------------
  const sok = sokfalt({ lage: () => ({ admin, klasser: sortClasses(klasser), vald: vald(), elever: elever?.() }), ga });
  /** Gå till en träff. Svarar false när sidan har osparade ändringar: då är allt som det var, och sidan säger varför. */
  function ga({ hash, grupp }) {
    stang(); // varningen ska gå att nå bakom mobilens låda
    if (window.__ppLamnaVakt?.({ oldURL: location.href, newURL: location.href.split("#")[0] + hash })) return false;
    grupper.oppna(grupp);
    ritaGrupper();
    if (location.hash === hash) window.scrollTo(0, 0);
    else ctx.go(hash);
    rader.get(sida)?.scrollIntoView?.({ block: "nearest" });
    const app = document.getElementById("app"); // Tab fortsätter på sidan, inte i menyn
    app?.setAttribute("tabindex", "-1");
    app?.focus({ preventScroll: true });
    return true;
  }
  function kortkommando(e) {
    if (e.key?.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    // Projektorvyerna har ingen meny, och en öppen ruta ska stängas först.
    if (!document.body.classList.contains("larare-meny") || document.querySelector('[aria-modal="true"], dialog[open]')) return;
    e.preventDefault();
    if (liten.matches && !rot.classList.contains("lm-ute")) oppna();
    sok.fokus();
  }
  document.addEventListener("keydown", kortkommando);

  let loggarUt = false;
  // --- Profilen, och menyn som låda på en liten skärm ----------------------------------
  const bytLage = (tema) => { bytTema(tema); fargaBotten(); };
  const prof = profil({ hjalp: TEACHER_TABS.find((t) => t.key === "hjalp"), tema: lasTema(), bytTema: bytLage, async loggaUt() {
    // Osparade ändringar frågar före utloggningen, inte efter.
    if (window.__ppLamnaVakt?.({ oldURL: location.href, newURL: `${location.href.split("#")[0]}#/` })) return;
    if (loggarUt) return;
    loggarUt = true;
    prof.sager("Loggar ut…");
    // Rättningen sparar direkt när klassen väljs, även när det är samma klass igen.
    const allt = await sparaKlart({ spara: () => saveClass(readSavedClass()), vantaPaSkrivningar: async () => {
      await allaSparade(TAK_MS); // klassens val sparas ett i taget, och bara det första är på väg
      await firestore.waitForPendingWrites?.(db);
    } });
    loggarUt = false;
    if (!allt || sparar() || harMissat()) minnsOsparat(uid); // läraren får veta det vid nästa inloggning
    signOutCurrent(); // lås lärarläget
    ctx.go("#/");
  } });
  const burger = h("button", { type: "button", class: "lu-ikonknapp lm-burger", "aria-label": "Meny", "aria-expanded": "false", "aria-controls": "lm-meny", on: { click: () => (rot.classList.contains("lm-ute") ? stang(true) : oppna()) } }, ikon("menu", 22));
  const hem = h("a", { class: "lm-hem", href: TEACHER_TABS[0].hash, title: "Till Hem", on: { click: () => stang() } }, ikon("school"), h("span", {}, "Pluggporten"));
  const lista = h("div", { class: "lm-lista" }, ritade.map((g) => g.el));
  const meny = h("nav", { class: "lm-meny", id: "lm-meny", "aria-label": "Lärarsidans meny" }, hem, sok.el, val.el, lista, prof.el);
  const rot = h("div", { id: "larare-ram", class: "larare-ui", "data-tema": lasTema() },
    h("div", { class: "lm-topp" }, burger, toppval.el),
    h("div", { class: "lm-sloja", on: { click: () => stang(true) } }), meny);
  const sidan = () => document.querySelector(".layout");
  /** Bakom sidorna: syns när en sida byts. Bara med menyn framme (05-larare-mork.css), aldrig i en projektorvy. */
  const fargaBotten = () => document.body.style.setProperty("--larare-meny-botten", getComputedStyle(rot).getPropertyValue("--lu-bakgrund"));

  function oppna() {
    rot.classList.add("lm-ute");
    burger.setAttribute("aria-expanded", "true");
    if (sidan()) sidan().inert = true;
    (rader.get(sida)?.offsetParent ? rader.get(sida) : hem)?.focus();
  }
  function stang(fokus = false) {
    prof.stang();
    if (!rot.classList.contains("lm-ute")) return;
    rot.classList.remove("lm-ute");
    burger.setAttribute("aria-expanded", "false");
    if (sidan()) sidan().inert = false;
    if (fokus) burger.focus();
  }
  rot.addEventListener("keydown", (e) => { if (e.key === "Escape") stang(true); });
  const liten = window.matchMedia(LITEN);
  const bredd = () => stang();
  liten.addEventListener("change", bredd);

  let markeNr = 0; // ett äldre svar skriver inte över ett nyare
  async function ritaMarke(paPlats = false) {
    const min = nr, mitt = ++markeNr;
    const { provMarke } = await import("../prov/prov-att-ratta.js");
    const antal = await provMarke({ classes: klasser, role: roll, paPlats });
    if (min !== nr || mitt !== markeNr) return;
    for (const m of markeN) {
      m.hidden = !antal;
      m.textContent = antal ? `${antal} att rätta` : "";
    }
  }

  // Klassen valdes (id) eller listan ändrades (null): på sidan, eller i ett annat formulär.
  const sluta = onKlass(async (id) => {
    if (!id && !egna) await lasKlasser();
    ritaKlass();
  });
  const market = (paPlats) => ritaMarke(paPlats).catch((err) => console.warn("Menyn: märket på Prov kunde inte läsas", err));
  const slutaRaknare = onRaknare(() => { if (roll) market(true); }); // rättat på sidan man står på
  const tick = setInterval(ritaKlass, TICK_MS);
  const slutaKonto = onAuthChange((nu) => { if (!nu.teacher || nu.uid !== uid) taBort(); });
  document.body.prepend(rot);
  fargaBotten();
  sagOsparat(uid);

  return {
    admin, uid,
    stada() {
      stang();
      sluta();
      slutaRaknare();
      slutaKonto();
      clearInterval(tick);
      liten.removeEventListener("change", bredd);
      document.removeEventListener("keydown", kortkommando);
      rot.remove();
    },
    async visa(nyCtx, nySida, sidansKlasser, sidansElever) {
      const forra = sida;
      ctx = nyCtx;
      sida = nySida;
      egna = sidansKlasser;
      sok.lar(elever?.()); // sidan man lämnar kan ha bytt namn på någon
      elever = sidansElever;
      stang();
      const ny = grupper.kom(sida, TEACHER_TABS.find((t) => t.key === sida)?.group);
      for (const [key, rad] of rader) {
        if (key === sida) rad.setAttribute("aria-current", "page");
        else rad.removeAttribute("aria-current");
      }
      ritaGrupper();
      if (ny && forra !== null) window.scrollTo(0, 0); // en ny sida börjar överst, hur långt ned man än var
      if (ny) rader.get(sida)?.scrollIntoView?.({ block: "nearest" });
      if (!(await lasKlasser())) return;
      prof.namn(roll.name);
      foljAdressen();
      ritaKlass();
      market();
    },
  };
}
