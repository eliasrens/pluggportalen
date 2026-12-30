// ============================================================================
// Variant A2 – Kompakt (#988): läget, adressen och alla klick.
//   #sida=hem|elever|ser|laxor&tema=mork|ljus
// Adressen läses vid start och vid hashchange, och skrivs när man klickar i menyn.
// ============================================================================

import { SIDOR, sida } from "../../larare-forslag/sidor.js";
import { act, esc, ikon, lank } from "../../larare-forslag/delar.js";
import { ALLA, arPa, hittaSpel, spelOmraden, syns } from "../../larare-forslag/spel.js";
import { ELEVER, KLASSER, klass } from "../../larare-forslag/data.js";
import { forstaElev, rita as ritaVy } from "./vy.js";

const scen = document.getElementById("scen"), besked = document.getElementById("besked");
const smalSkarm = matchMedia("(max-width: 799px)"), utanDetalj = matchMedia("(max-width: 1099px)");

const S = {
  sida: "hem", tema: "mork", klass: "4B", elev: null, spel: "schack", hem: null, laxa: null, flik: "spel",
  popup: null, meny: false, filter: "", valjer: false, valda: new Set(), losen: new Set(), mynt: new Set(),
  fokusAv: new Set(), doldaKlasser: new Set(), av: {}, val: {}, utkast: null, klara: null, sparat: null,
  get k() { return klass(this.klass); },
  /** Smal skärm: menyn är ☰ och elevpanelen täcker sidan. */
  get smal() { return smalSkarm.matches; },
  /** Detaljerna fälls ut under raden i stället för till höger. */
  get inne() { return utanDetalj.matches; },
};

// --- Adressen -----------------------------------------------------------------
let skriven = "";
function lasAdress() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (SIDOR.some((s) => s.id === q.get("sida"))) S.sida = q.get("sida");
  if (["mork", "ljus"].includes(q.get("tema"))) S.tema = q.get("tema");
}
/** Skrivs med location, så att även ett skal runt sidan får hashchange. */
function skrivAdress(ny) {
  skriven = `#${new URLSearchParams({ sida: S.sida, tema: S.tema })}`;
  if (skriven === location.hash) return;
  if (ny) location.hash = skriven; else location.replace(skriven);
}

// --- Ritningen ------------------------------------------------------------------
const FOKUSBART = "button, a[href], input, select, summary";
const RADER = ".radknapp, .elevnamn";
function nyckelFor(el) {
  if (!el || !scen.contains(el)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  for (const n of ["val", "valjelev", "omrade"]) if (el.dataset[n]) return `[data-${n}="${CSS.escape(el.dataset[n])}"]${el.type === "radio" ? `[value="${CSS.escape(el.value)}"]` : ""}`;
  return el.dataset.act ? `[data-act="${el.dataset.act}"][data-v="${CSS.escape(el.dataset.v || "")}"]` : null;
}
const synlig = (sel) => [...scen.querySelectorAll(sel)].find((e) => e.getClientRects().length && !e.closest("[inert]"));

/** Rita om allt. Fokus, rullning och öppna <details> ligger kvar; `fokus` flyttar fokus dit i stället. */
function rita(fokus) {
  const nyckel = nyckelFor(document.activeElement);
  const oppna = [...scen.querySelectorAll("details[open]")].map((d) => d.className);
  const rullat = [...scen.querySelectorAll("[data-rull]")].map((e) => [e.dataset.rull, e.scrollTop]);
  document.documentElement.dataset.tema = S.tema;
  document.title = `${sida(S.sida).namn} – Lärarsidan, A2 Kompakt`;
  scen.innerHTML = ritaVy(S);
  scen.querySelectorAll("details").forEach((d) => { if (oppna.includes(d.className)) d.open = true; });
  rullat.forEach(([n, y]) => { const e = scen.querySelector(`[data-rull="${CSS.escape(n)}"]`); if (e) e.scrollTop = y; });
  vandLista();
  // På en smal skärm ligger panelen och menyn över sidan: då ska Tab inte hamna under dem.
  if (S.smal) {
    const panel = scen.querySelector(".panel"), over = S.meny ? scen.querySelector(".meny") : panel;
    if (over === panel) panel?.setAttribute("aria-modal", "true");
    for (let n = over; n && n !== scen; n = n.parentElement) [...n.parentElement.children].forEach((c) => { if (c !== n && !c.matches(S.meny ? ".skarm, .topp" : ".skarm")) c.inert = true; });
  }
  const mal = (fokus && synlig(fokus)) || (nyckel && synlig(nyckel));
  if (mal) mal.focus({ preventScroll: !fokus });
}
/** En öppen lista som inte får plats under sin knapp öppnas uppåt i stället. */
function vandLista() {
  const pop = scen.querySelector("main .pop"), ruta = pop?.closest("[data-rull]");
  if (!pop) return;
  const botten = Math.min(innerHeight, S.smal || !ruta ? innerHeight : ruta.getBoundingClientRect().bottom);
  if (pop.getBoundingClientRect().bottom > botten) pop.classList.add("upp");
}
let tid = 0;
function beratta(text) {
  besked.textContent = text;
  besked.classList.add("syns");
  clearTimeout(tid);
  tid = setTimeout(() => besked.classList.remove("syns"), 3200);
}
let sparTid = 0;
function markeraSparat(nyckel) {
  S.sparat = nyckel;
  clearTimeout(sparTid);
  sparTid = setTimeout(() => {
    S.sparat = null;
    scen.querySelectorAll("[data-sparat]").forEach((e) => { e.textContent = ""; });
  }, 2400);
}

// --- Byta sida och klass ----------------------------------------------------------
/** Sidan som den ser ut när man kommer dit: Elever med panelen öppen, utom på en smal skärm där den täcker listan. */
function oppnaSida() {
  Object.assign(S, { popup: null, meny: false, valjer: false, filter: "", utkast: null, flik: "spel" });
  if (S.smal) S.elev = null; else S.elev ??= forstaElev(S.klass);
}
function gaTill(id, fokus = "main") {
  S.sida = id;
  oppnaSida();
  skrivAdress(true);
  scen.querySelectorAll("main [data-rull]").forEach((e) => { e.scrollTop = 0; });
  rita(fokus);
  scrollTo(0, 0);
}
function bytKlass(id) {
  const plats = ELEVER[S.klass].findIndex((e) => e.id === S.elev);
  S.klass = id;
  S.elev = plats < 0 ? null : ELEVER[id][plats].id;
  Object.assign(S, { valda: new Set(), valjer: false, utkast: null, filter: "" });
}
/** Välj en rad. Med tangentbordet följer fokus med till detaljerna, Escape går tillbaka. */
function valj(falt, v, tangent) {
  S[falt] = S.inne && S[falt] === v ? null : v;
  rita(tangent && !S.inne ? "#detalj-h" : null);
}

// --- Vad knapparna gör ---------------------------------------------------------------
const GOR = {
  hoppa() { scen.querySelector("main").focus(); },
  sida(v) { gaTill(v); },
  tillsida(v) { const [k, s] = v.split("|"); bytKlass(k); gaTill(s); },
  tillelever(v) { bytKlass(v); gaTill("elever"); },
  tillelev(v) { const [k, id] = v.split("|"); bytKlass(k); S.sida = "elever"; oppnaSida(); S.elev = id; skrivAdress(true); rita("#panel-h"); },
  tillspel(v) { S.spel = v; gaTill("ser", `[data-act="spel"][data-v="${CSS.escape(v)}"]`); },
  tema(v) { S.tema = v; S.popup = null; skrivAdress(); rita('[data-act="popup"][data-v="profil"]'); },
  klass(v) { bytKlass(v); S.popup = null; rita('[data-act="popup"][data-v="klass"]'); beratta(`Nu visas ${v}.`); },
  popup(v) { S.popup = S.popup === v ? null : v; rita(S.popup ? ".pop button, .pop a" : null); },
  meny() { S.meny = !S.meny; S.popup = null; rita(S.meny ? ".meny a" : '[data-act="meny"]'); },
  skiss(v) { const p = S.popup; S.popup = null; rita(p && `[data-act="popup"][data-v="${CSS.escape(p)}"]`); beratta(`${v}. Det fungerar som i dag och är inte med i skissen.`); },
  hem(v, t) { valj("hem", v, t); },
  laxa(v, t) { valj("laxa", v, t); },
  spel(v, t) { valj("spel", v, t); },
  fokusav(v) { S.fokusAv.add(v); rita("#detalj-h, .sida-hem .radknapp"); beratta(`Fokusläget är avstängt i ${v}.`); },
  doljklass(v) { S.doldaKlasser.add(v); S.popup = null; rita('[data-act="visaklasser"]'); },
  visaklasser() { S.doldaKlasser.clear(); rita(".klassrad .radknapp"); },
  elev(v, t) {
    if (S.elev === v) return GOR.stang();
    S.elev = v; S.popup = null; rita(t || S.smal ? "#panel-h" : null);
  },
  stang() { const v = S.elev; S.elev = null; rita(`[data-act="elev"][data-v="${CSS.escape(v)}"]`); },
  losen(v) { S.losen.add(v); rita(`[data-act="elev"][data-v="${CSS.escape(v)}"]`); },
  mynt(v) { S.mynt.add(v); rita(`[data-act="elev"][data-v="${CSS.escape(v)}"]`); },
  valjer() { S.valjer = !S.valjer; S.valda.clear(); rita('[data-act="valjer"]'); },
  valjalla() { S.valda = new Set(S.valda.size === 24 ? [] : ELEVER[S.klass].map((e) => e.id)); rita(); },
  massa(v) { S.valda.forEach((id) => { S.val[`${S.klass}/${id}/matchdagen`] = v === "1"; }); beratta(`Matchdagen är ${v === "1" ? "på" : "av"} för ${S.valda.size} ${S.valda.size === 1 ? "elev" : "elever"}. Sparat.`); rita(); },
  val(v) { const [n, std] = v.split("|"); S.val[n] = !(S.val[n] ?? std === "1"); markeraSparat(n); rita(); },
  pa(v) {
    const x = hittaSpel(v), ny = !arPa(S, v);
    if (x.spel) spelOmraden(S.klass, x).forEach((o) => { S.av[`${S.klass}/${v}/${o.id}`] = ny; });
    else S.av[`${S.klass}/${v}`] = ny;
    // Spelet man slår på eller av visas bredvid, så att "Sparat" syns där.
    if (!S.inne) S.spel = v;
    markeraSparat(v); rita();
  },
  omr(v) { const [id, o] = v.split("|"); S.av[`${S.klass}/${id}/${o}`] = !syns(S, id, o); markeraSparat(`${id}/${o}`); rita(); },
  flik(v) { S.flik = v; S.utkast = null; rita(`[data-act="flik"][data-v="${v}"]`); },
  sparaomr() { klass(S.klass).omraden = S.utkast; S.utkast = null; markeraSparat("omraden"); rita(".omraden input"); },
  angraomr() { S.utkast = null; rita(".omraden input"); },
  soki(v) { S.sokAlla = true; sokning(v); synlig("#sok").focus(); },
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b) {
    if (b.tagName === "A") { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); }
    return GOR[b.dataset.act](b.dataset.v, e.detail === 0);
  }
  if (!e.target.closest(".sok")) stangSok();
  if (S.popup && !e.target.closest(".pop")) { S.popup = null; return rita(); }
  const r = e.target.closest("[data-radelev]"); // hela raden går att klicka på, inte bara namnet
  if (r && !S.valjer && S.elev !== r.dataset.radelev && !e.target.closest("code")) GOR.elev(r.dataset.radelev, false);
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.val) {
    S.val[t.dataset.val] = t.value;
    markeraSparat(t.dataset.val);
    const s = t.closest("[data-rad]")?.querySelector("[data-sparat]");
    if (s) s.innerHTML = `${ikon("check", 14)}Sparat`;
  } else if (t.dataset.valjelev) {
    if (t.checked) S.valda.add(t.dataset.valjelev); else S.valda.delete(t.dataset.valjelev);
    rita();
  } else if (t.dataset.omrade) {
    const nu = new Set(S.utkast ?? klass(S.klass).omraden);
    if (t.checked) nu.add(t.dataset.omrade); else nu.delete(t.dataset.omrade);
    S.utkast = [...nu];
    rita();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "sok") { S.sokAlla = false; sokning(e.target.value); }
  if (e.target.id === "filter") {
    S.filter = e.target.value;
    const p = e.target.selectionStart;
    rita();
    scen.querySelector("#filter").setSelectionRange(p, p);
  }
});

// --- Sökfältet (§4): elever söks i vald klass, andra klasser först när man ber om det. -----
function sokning(text) {
  const ut = scen.querySelector(".sok-traffar"), q = text.trim().toLowerCase();
  if (!q) return stangSok();
  const traff = (s) => s.toLowerCase().includes(q);
  const sidor = SIDOR.filter((s) => traff(s.namn)).map((s) => lank(s.id, `${ikon(s.ikon, 16)}<span>${s.namn}</span>`, "pop-rad"));
  const spel = ALLA.filter((x) => traff(x.namn)).map((x) => `<button type="button" class="pop-rad" ${act("tillspel", x.id)}><span class="spelikon" aria-hidden="true">${x.ikon}</span><span>${x.namn}</span><span class="svag">Vad eleverna ser</span></button>`);
  const klasser = KLASSER.filter((k) => traff(k.id)).map((k) => `<button type="button" class="pop-rad" ${act("klass", k.id)}>${ikon("users", 16)}<span>${k.id}</span></button>`);
  const elever = (S.sokAlla ? KLASSER.map((k) => k.id) : [S.klass]).flatMap((k) => ELEVER[k].filter((e) => traff(e.namn)).map((e) => `<button type="button" class="pop-rad" ${act("tillelev", `${k}|${e.id}`)}>${ikon("users", 16)}<span>${esc(e.namn)}</span><span class="svag">${k}</span></button>`));
  const alla = [...sidor, ...spel, ...klasser, ...elever].slice(0, 8);
  ut.innerHTML = (alla.join("") || `<span class="svag pop-tom">Inget hittades.</span>`) + (S.sokAlla ? "" : `<button type="button" class="pop-rad sist" ${act("soki", text)}>Sök elever i de andra klasserna också</button>`);
  ut.hidden = false;
}
function stangSok() { const ut = scen.querySelector(".sok-traffar"); if (ut) ut.hidden = true; }

// --- Tangentbordet -------------------------------------------------------------------
/** Pil upp och ned, Home och End flyttar fokus inom `alla`. */
function pila(e, alla, runt) {
  const i = alla.indexOf(document.activeElement), n = alla.length;
  const till = { ArrowDown: i + 1, ArrowUp: i < 0 ? n - 1 : i - 1, Home: 0, End: n - 1 }[e.key];
  e.preventDefault();
  alla[runt ? (till + n) % n : Math.max(0, Math.min(n - 1, till))]?.focus();
}
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return synlig("#sok")?.focus(); }
  if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
    const lista = e.target.closest?.(".pop, .sok");
    if (lista) {
      if (e.target.id === "sok" && ["Home", "End"].includes(e.key)) return;
      return pila(e, [...lista.querySelectorAll(FOKUSBART)].filter((x) => x.offsetParent), true);
    }
    if (e.target.matches?.(RADER)) return pila(e, [...e.target.closest("[data-rull]").querySelectorAll(RADER)], false);
    return;
  }
  if (e.target.id === "sok" && e.key === "Enter") return scen.querySelector(".sok-traffar:not([hidden]) .pop-rad")?.click();
  if (e.key !== "Escape") return;
  if (scen.querySelector(".sok-traffar:not([hidden])")) { stangSok(); return synlig("#sok")?.focus(); }
  if (S.popup) { const v = S.popup; S.popup = null; return rita(`[data-act="popup"][data-v="${CSS.escape(v)}"]`); }
  if (S.meny) return GOR.meny();
  if (S.sida === "elever" && S.elev) return GOR.stang();
  if (e.target.closest?.(".detalj")) synlig(".vald .radknapp")?.focus();
});
// Tab ut ur en öppen lista stänger den.
document.addEventListener("focusin", (e) => {
  if (S.popup && !e.target.closest(".pw.oppen")) { S.popup = null; rita(); }
  if (!e.target.closest(".sok")) stangSok();
});

addEventListener("hashchange", () => {
  if (location.hash === skriven) return; // vår egen ändring, redan ritad
  const forut = S.sida;
  lasAdress();
  if (S.sida !== forut) oppnaSida();
  skrivAdress();
  rita();
});
for (const m of [smalSkarm, utanDetalj]) m.addEventListener("change", () => { if (S.smal) S.elev = null; S.meny = false; rita(); });

lasAdress();
oppnaSida();
skrivAdress();
rita();
