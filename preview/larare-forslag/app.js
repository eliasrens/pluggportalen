// ============================================================================
// Lärarsidan, tre förslag (#986): läget, adressen och alla klick.
//   #forslag=a&sida=elever&tema=ljus&klass=4B&elev=alva.b&spel=schack
// Valen följer med när man byter förslag, så att samma vy går att jämföra.
// ============================================================================

import { ELEVER, KLASSER, klass } from "./data.js";
import { RITADE, SIDOR, sida } from "./sidor.js";
import { act, esc, ikon, lank } from "./delar.js";
import { ALLA, arPa, hittaSpel, spelOmraden, syns } from "./spel.js";
import * as A from "./a.js";
import * as B from "./b.js";
import * as C from "./c.js";

const FORSLAG = { a: ["A", "Lugn arbetsyta", A], b: ["B", "Översikten först", B], c: ["C", "Klassen i centrum", C] };
const scen = document.getElementById("scen"), valjare = document.getElementById("valjare"), besked = document.getElementById("besked");
const OPPEN = 4; // eleven vars panel är öppen från början: hen har Matchdagen, så alla anpassningar syns
const smal = () => window.matchMedia("(max-width: 799px)").matches;

const S = {
  f: "a", sida: "hem", tema: "mork", klass: "4B", elev: null, spel: "schack", flik: "spel",
  popup: null, meny: false, filter: "", valjer: false, valda: new Set(), losen: new Set(), mynt: new Set(),
  fokusAv: new Set(), doldaKlasser: new Set(), av: {}, val: {}, utkast: null, klara: null, sparat: null,
  get k() { return klass(this.klass); },
  get smal() { return smal(); },
};

// --- Adressen -----------------------------------------------------------------
function lasAdress() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (FORSLAG[q.get("forslag")]) S.f = q.get("forslag");
  if (SIDOR.some((s) => s.id === q.get("sida"))) S.sida = q.get("sida");
  if (["mork", "ljus"].includes(q.get("tema"))) S.tema = q.get("tema");
  if (ELEVER[q.get("klass")]) S.klass = q.get("klass");
  // Elever visas med panelen öppen från början (uppdraget, steg 1); på en smal skärm skulle den täcka listan.
  S.elev = q.has("elev") ? (ELEVER[S.klass].some((e) => e.id === q.get("elev")) ? q.get("elev") : null) : smal() ? null : ELEVER[S.klass][OPPEN].id;
  if (q.has("spel")) S.spel = hittaSpel(q.get("spel")) ? q.get("spel") : null;
}
function skrivAdress(ny) {
  const q = new URLSearchParams({ forslag: S.f, sida: S.sida, tema: S.tema, klass: S.klass });
  if (S.sida === "elever") q.set("elev", S.elev || "");
  if (S.sida === "ser") q.set("spel", S.spel || "");
  if (`#${q}` !== location.hash) history[ny ? "pushState" : "replaceState"](null, "", `#${q}`);
}

// --- Ritningen ------------------------------------------------------------------
const valKnapp = (a, v, text, pa, titel = "") => `<button type="button" ${act(a, v)} aria-pressed="${pa}"${titel ? ` title="${titel}"` : ""}>${text}</button>`;
function ritaValjare() {
  valjare.innerHTML = `<div role="group" aria-label="Förslag"><span class="ord">Förslag</span>${Object.entries(FORSLAG).map(([id, [bok, namn]]) => valKnapp("forslag", id, `<b>${bok}</b><span class="ord"> ${namn}</span>`, S.f === id, `${bok}: ${namn}`)).join("")}</div>
    <div role="group" aria-label="Sida" class="sidval">${RITADE.map((s) => valKnapp("visa", s.id, s.namn, S.sida === s.id)).join("")}</div>
    <div role="group" aria-label="Läge">${valKnapp("tema", "mork", "Mörkt", S.tema === "mork")}${valKnapp("tema", "ljus", "Ljust", S.tema === "ljus")}</div>`;
}
const FOKUSBART = "button, a[href], input, select, summary";
function nyckelFor(el) {
  if (!el || el === document.body) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  for (const n of ["val", "valjelev", "omrade"]) if (el.dataset[n]) return `[data-${n}="${CSS.escape(el.dataset[n])}"]${el.type === "radio" ? `[value="${CSS.escape(el.value)}"]` : ""}`;
  return el.dataset.act ? `[data-act="${el.dataset.act}"][data-v="${CSS.escape(el.dataset.v || "")}"]` : null;
}
const synlig = (sel, rot) => [...rot.querySelectorAll(sel)].find((e) => e.offsetParent !== null);

/** Rita om allt. Fokus och öppna <details> ligger kvar; `fokus` flyttar fokus dit i stället. */
function rita(fokus) {
  const aktiv = document.activeElement, rot = valjare.contains(aktiv) ? valjare : scen;
  const nyckel = nyckelFor(aktiv);
  const oppna = [...scen.querySelectorAll("details[open]")].map((d) => d.className);
  ritaValjare();
  document.documentElement.dataset.f = S.f;
  document.documentElement.dataset.tema = S.tema;
  document.title = `${FORSLAG[S.f][0]}: ${sida(S.sida).namn} – Lärarsidan, tre förslag`;
  scen.innerHTML = FORSLAG[S.f][2].rita(S);
  scen.querySelectorAll("details").forEach((d) => { if (oppna.includes(d.className)) d.open = true; });
  // På en smal skärm ligger panelen över hela sidan: då ska Tab inte hamna under den.
  const panel = scen.querySelector(".panel");
  if (panel && smal()) {
    panel.setAttribute("aria-modal", "true");
    for (let n = panel; n !== scen; n = n.parentElement) [...n.parentElement.children].forEach((c) => { if (c !== n) c.inert = true; });
  }
  const mal = (fokus && synlig(fokus, scen)) || (nyckel && synlig(nyckel, rot));
  if (mal) mal.focus({ preventScroll: !fokus });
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
const nollstallVy = () => Object.assign(S, { popup: null, meny: false, valjer: false, filter: "", utkast: null, klara: null, flik: "spel" });

function gaTill(id, { klassId, uppifran = true } = {}) {
  if (klassId && klassId !== S.klass) bytKlass(klassId);
  nollstallVy();
  S.sida = id;
  if (id === "elever" && S.elev === null && !smal()) S.elev = ELEVER[S.klass][OPPEN].id;
  skrivAdress(true);
  rita();
  if (uppifran) scrollTo(0, 0);
}
function bytKlass(id) {
  const plats = ELEVER[S.klass].findIndex((e) => e.id === S.elev);
  S.klass = id;
  S.elev = plats < 0 ? null : ELEVER[id][plats].id;
  Object.assign(S, { valda: new Set(), valjer: false, utkast: null, klara: null, filter: "" });
}

// --- Vad knapparna gör ---------------------------------------------------------------
const GOR = {
  forslag(v) { S.f = v; nollstallVy(); skrivAdress(true); rita(); scrollTo(0, 0); },
  visa(v) { gaTill(v); },
  sida(v) { gaTill(v); scen.querySelector("main")?.focus({ preventScroll: true }); },
  tema(v) { S.tema = v; S.popup = null; skrivAdress(); rita(); },
  klass(v) {
    bytKlass(v);
    S.popup = null;
    // I förslag C hör Material och Admin inte till någon klass: då leder klassfliken till klassens Hem.
    if (S.f === "c" && ["material", "admin"].includes(sida(S.sida).grupp)) S.sida = "hem";
    skrivAdress(true);
    rita(S.f === "c" ? null : '[data-act="popup"][data-v="klass"]');
    beratta(`Nu visas ${v}.`);
  },
  tillklass(v) { bytKlass(v); gaTill("hur"); },
  tillelever(v) { gaTill("elever", { klassId: v }); },
  popup(v) { S.popup = S.popup === v ? null : v; rita(S.popup ? ".pop button, .pop a" : null); },
  meny(v) { S.meny = v === "sok" ? true : !S.meny; rita(v === "sok" ? "#sok" : null); },
  skiss(v) { S.popup = null; rita(); beratta(`${v}. Det fungerar som i dag och är inte med i skissen.`); },
  fokusav(v) { S.fokusAv.add(v); rita(".sida-hem h1"); beratta(`Fokusläget är avstängt i ${v}.`); },
  doljklass(v) { S.doldaKlasser.add(v); S.popup = null; rita('[data-act="visaklasser"]'); },
  visaklasser() { S.doldaKlasser.clear(); rita(); },
  elev(v) {
    if (S.elev === v) return GOR.stang();
    S.elev = v; S.popup = null; skrivAdress(); rita("#panel-h");
  },
  stang() { const v = S.elev; S.elev = null; skrivAdress(); rita(`[data-act="elev"][data-v="${v}"]`); },
  losen(v) { S.losen.add(v); rita(); },
  mynt(v) { S.mynt.add(v); rita(); },
  valjer() { S.valjer = !S.valjer; S.valda.clear(); rita('[data-act="valjer"]'); },
  valjalla() { S.valda = new Set(S.valda.size === 24 ? [] : ELEVER[S.klass].map((e) => e.id)); rita(); },
  massa(v) { S.valda.forEach((id) => { S.val[`${S.klass}/${id}/matchdagen`] = v === "1"; }); beratta(`Matchdagen är ${v === "1" ? "på" : "av"} för ${S.valda.size} elever. Sparat.`); rita(); },
  val(v) { const [n, std] = v.split("|"); S.val[n] = !(S.val[n] ?? std === "1"); markeraSparat(n); rita(); },
  spel(v) { S.spel = S.spel === v ? null : v; skrivAdress(); rita(); },
  pa(v) {
    const x = hittaSpel(v), ny = !arPa(S, v);
    if (x.spel) spelOmraden(S.klass, x).forEach((o) => { S.av[`${S.klass}/${v}/${o.id}`] = ny; });
    else S.av[`${S.klass}/${v}`] = ny;
    markeraSparat(v); rita();
  },
  omr(v) { const [id, o] = v.split("|"); S.av[`${S.klass}/${id}/${o}`] = !syns(S, id, o); markeraSparat(`${id}/${o}`); rita(); },
  flik(v) { S.flik = v; S.utkast = null; rita(`[data-act="flik"][data-v="${v}"]`); },
  sparaomr() { klass(S.klass).omraden = S.utkast; S.utkast = null; markeraSparat("omraden"); rita(".omraden input"); },
  angraomr() { S.utkast = null; rita(".omraden input"); },
  klara(v) { S.klara = S.klara === v ? null : v; rita(); },
  soki(v) { S.sokAlla = true; sokning(v); },
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b) {
    if (b.tagName === "A") { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); }
    return GOR[b.dataset.act](b.dataset.v);
  }
  if (S.popup && !e.target.closest(".pop")) { S.popup = null; rita(); }
  if (!e.target.closest(".sok")) stangSok();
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

// --- Sökfältet: bara idén (§4). Elever söks i vald klass, andra klasser först när man ber om det. -----
function sokning(text) {
  const ut = scen.querySelector(".sok-traffar"), q = text.trim().toLowerCase();
  if (!q) return stangSok();
  const traff = (s) => s.toLowerCase().includes(q);
  const sidor = SIDOR.filter((s) => traff(s.namn)).map((s) => lank(s.id, `${ikon(s.ikon, 16)}<span>${s.namn}</span>`, "pop-rad"));
  const spel = ALLA.filter((x) => traff(x.namn)).map((x) => `<button type="button" class="pop-rad" data-tillspel="${x.id}"><span class="spelikon">${x.ikon}</span><span>${x.namn}</span><span class="svag">Vad eleverna ser</span></button>`);
  const klasser = KLASSER.filter((k) => traff(k.id)).map((k) => `<button type="button" class="pop-rad" ${act("klass", k.id)}>${ikon("users", 16)}<span>${k.id}</span></button>`);
  const elever = (S.sokAlla ? KLASSER.map((k) => k.id) : [S.klass]).flatMap((k) => ELEVER[k].filter((e) => traff(e.namn)).map((e) => `<button type="button" class="pop-rad" data-tillelev="${k}|${e.id}">${ikon("users", 16)}<span>${esc(e.namn)}</span><span class="svag">${k}</span></button>`));
  const alla = [...sidor, ...spel, ...klasser, ...elever].slice(0, 8);
  ut.innerHTML = (alla.join("") || `<span class="svag pop-tom">Inget hittades.</span>`) + (S.sokAlla ? "" : `<button type="button" class="pop-rad sist" ${act("soki", text)}>Sök elever i de andra klasserna också</button>`);
  ut.hidden = false;
}
function stangSok() { const ut = scen.querySelector(".sok-traffar"); if (ut) ut.hidden = true; }
scen.addEventListener("click", (e) => {
  const sp = e.target.closest("[data-tillspel]"), el = e.target.closest("[data-tillelev]");
  if (sp) { S.spel = sp.dataset.tillspel; gaTill("ser"); synlig(`[data-act="spel"][data-v="${CSS.escape(S.spel)}"]`, scen)?.focus(); }
  if (el) { const [k, id] = el.dataset.tillelev.split("|"); bytKlass(k); S.elev = id; gaTill("elever"); synlig("#panel-h", scen)?.focus(); }
});

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!synlig("#sok", scen)) { S.meny = true; rita(); }
    return synlig("#sok", scen)?.focus();
  }
  const lista = e.target.closest?.(".pop, .sok");
  if (lista && ["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
    const alla = [...lista.querySelectorAll(FOKUSBART)].filter((x) => x.offsetParent);
    if (e.target.id === "sok" && ["Home", "End"].includes(e.key)) return;
    const i = alla.indexOf(document.activeElement);
    const till = { ArrowDown: (i + 1) % alla.length, ArrowUp: (i - 1 + alla.length) % alla.length, Home: 0, End: alla.length - 1 }[e.key];
    e.preventDefault();
    return alla[till]?.focus();
  }
  if (e.target.id === "sok" && e.key === "Enter") return scen.querySelector(".sok-traffar:not([hidden]) .pop-rad")?.click();
  if (e.key !== "Escape") return;
  const oppenSok = scen.querySelector(".sok-traffar:not([hidden])");
  if (oppenSok) { stangSok(); return synlig("#sok", scen)?.focus(); }
  if (S.popup) { const v = S.popup; S.popup = null; return rita(`[data-act="popup"][data-v="${CSS.escape(v)}"]`); }
  if (S.meny) { S.meny = false; return rita('[data-act="meny"]'); }
  if (S.elev && S.sida === "elever") GOR.stang();
});
// Tab ut ur en öppen lista stänger den.
document.addEventListener("focusin", (e) => {
  if (S.popup && !e.target.closest(".pw.oppen")) { S.popup = null; rita(); }
});

addEventListener("popstate", () => { lasAdress(); nollstallVy(); rita(); });
let varSmal = smal();
addEventListener("resize", () => { if (varSmal !== smal()) { varSmal = smal(); rita(); } });

lasAdress();
skrivAdress();
rita();
