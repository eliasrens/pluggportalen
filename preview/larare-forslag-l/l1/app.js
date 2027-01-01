// ============================================================================
// Skiss L1 – Luftig, finslipad (#991): läget, adressen och alla klick.
//   #sida=hem|elever|ser|laxor&tema=mork|ljus&klass=4A|4B|5A|5B (även menyns andra sidor)
// Adressen läses vid start och vid hashchange, och skrivs när man byter sida, läge
// eller klass. Den ändras med location, så att skalet också får hashchange.
// ============================================================================

import { ELEVER, KLASSER, klass } from "../../larare-forslag/data.js";
import { RITADE, SIDOR, sida } from "../../larare-forslag/sidor.js";
import { act, esc, ikon, lank } from "../../larare-forslag/delar.js";
import { ALLA, arPa, hittaSpel, spelOmraden, syns } from "../../larare-forslag/spel.js";
import { rita as ritaVy } from "./vyer.js";

const scen = document.getElementById("scen"), besked = document.getElementById("besked");
const OPPEN = 4; // eleven vars panel är öppen från början: hen har Matchdagen
const FRAN_BORJAN = ["spel:schack"]; // det som är utfällt när man kommer till en sida
const TEMAN = ["mork", "ljus"];
const smal = () => matchMedia("(max-width: 799px)").matches;

const S = {
  sida: "hem", tema: "mork", klass: "4B", elev: null, info: null, flik: "spel", oppna: new Set(FRAN_BORJAN), allaAtt: false, tabell: false,
  popup: null, meny: false, filter: "", valjer: false, valda: new Set(), losen: new Set(), mynt: new Set(),
  fokusAv: new Set(), doldaKlasser: new Set(), av: {}, val: {}, utkast: null, sparat: null,
  get k() { return klass(this.klass); },
};

// --- Adressen -----------------------------------------------------------------
/** En sida som inte är ritad ligger som en panel ovanpå S.sida, men står i adressen. */
const adress = (id = S.info || S.sida) => `#sida=${id}&tema=${S.tema}&klass=${S.klass}`;
const skrivAdress = () => { if (location.hash !== adress()) location.replace(adress()); };
const ritad = (id) => RITADE.some((s) => s.id === id);
/** Läser adressen. Det som saknas eller är okänt behåller sitt värde. */
function lasAdress() {
  const q = new URLSearchParams(location.hash.slice(1)), ny = q.get("sida"), tema = q.get("tema"), k = q.get("klass");
  if (k !== S.klass && KLASSER.some((x) => x.id === k)) { bytKlass(k); S.popup = null; } // före sidan: panelen visar en elev i klassen
  const bytt = ritad(ny) && ny !== S.sida;
  if (bytt) oppnaSida(ny);
  else if (ritad(ny)) S.info = null;
  else if (SIDOR.some((s) => s.id === ny)) Object.assign(S, { info: ny, popup: null, meny: false });
  if (TEMAN.includes(tema)) S.tema = tema;
  skrivAdress();
  return bytt;
}

// --- Ritningen ------------------------------------------------------------------
const FOKUSBART = "button, a[href], input, select";
function nyckelFor(el) {
  if (!el || el === document.body) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  for (const n of ["val", "valjelev", "omrade"]) if (el.dataset[n]) return `[data-${n}="${CSS.escape(el.dataset[n])}"]${el.type === "radio" ? `[value="${CSS.escape(el.value)}"]` : ""}`;
  return el.dataset.act ? `[data-act="${el.dataset.act}"][data-v="${CSS.escape(el.dataset.v || "")}"]` : null;
}
const synlig = (sel) => [...scen.querySelectorAll(sel)].find((e) => e.offsetParent !== null);

/** Rita om allt. Fokus och rullning ligger kvar; `fokus` flyttar fokus dit i stället. */
function rita(fokus) {
  const nyckel = nyckelFor(document.activeElement);
  const rullat = [".menylista", ".panel"].map((s) => [s, scen.querySelector(s)?.scrollTop || 0]);
  document.documentElement.dataset.tema = S.tema;
  document.title = `${sida(S.info || S.sida).namn} ${S.klass} – L1 Luftig, finslipad – Lärarsidan`;
  scen.innerHTML = ritaVy(S);
  scen.querySelectorAll('a[data-act="sida"]').forEach((a) => { a.hash = adress(a.dataset.v); }); // så att en ny flik får samma läge och klass
  rullat.forEach(([s, y]) => { const e = scen.querySelector(s); if (e) e.scrollTop = y; });
  // Panelen och menyn täcker sidan på en smal skärm: då ska Tab inte hamna under dem.
  const panel = scen.querySelector(".panel"), over = S.meny ? scen.querySelector(".meny") : panel && smal() ? panel : null;
  if (over) [...over.parentElement.children].forEach((c) => { if (c !== over && !(S.meny && c.matches(".mobil, .skarm"))) c.inert = true; });
  if (over && over === panel) panel.setAttribute("aria-modal", "true");
  const mal = (fokus && synlig(fokus)) || (nyckel && synlig(nyckel));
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

/** Sätter läget för en sida, utan att rita eller skriva adressen. */
function oppnaSida(id) {
  Object.assign(S, { sida: id, info: null, popup: null, meny: false, valjer: false, filter: "", utkast: null, flik: "spel", allaAtt: false, oppna: new Set(FRAN_BORJAN) });
  // Elever visas med panelen öppen; på en smal skärm skulle den täcka listan.
  S.elev = id === "elever" && !smal() ? S.elev || ELEVER[S.klass][OPPEN].id : null;
}
function gaTill(id) {
  if (!ritad(id)) {
    Object.assign(S, { info: id, popup: null, meny: false });
    location.hash = adress();
    return rita("#panel-h");
  }
  oppnaSida(id);
  location.hash = adress();
  rita("main h1");
  scrollTo(0, 0);
}
function bytKlass(id) {
  const plats = ELEVER[S.klass].findIndex((e) => e.id === S.elev);
  S.klass = id;
  S.elev = plats < 0 ? null : ELEVER[id][plats].id;
  Object.assign(S, { valda: new Set(), valjer: false, utkast: null, filter: "" });
}
/** Stänger en öppen lista utan att rita om, så att klicket som stängde den går fram. */
function stangPopup() {
  S.popup = null;
  const p = scen.querySelector(".pw.oppen"), b = p?.querySelector("button");
  p?.querySelector(".pop")?.remove();
  p?.classList.remove("oppen");
  b?.setAttribute("aria-expanded", "false");
  return b;
}

// --- Vad knapparna gör ---------------------------------------------------------------
const GOR = {
  sida(v) { gaTill(v); },
  tema(v) { S.tema = v; S.popup = null; skrivAdress(); rita('[data-act="popup"][data-v="profil"]'); },
  klass(v) { bytKlass(v); S.popup = null; S.meny = false; skrivAdress(); rita(`[data-act="popup"][data-v="${smal() ? "mobilklass" : "klass"}"]`); beratta(`Nu visas ${v}.`); },
  tillklass(v) { const [k, id] = v.split("|"); bytKlass(k); gaTill(id); },
  tillelever(v) { bytKlass(v); gaTill("elever"); },
  tillspel(v) {
    gaTill("ser");
    S.oppna = new Set([`spel:${v}`]);
    rita(`[data-act="veck"][data-v="${CSS.escape(`spel:${v}`)}"]`);
  },
  tillelev(v) { const [k, id] = v.split("|"); bytKlass(k); gaTill("elever"); S.elev = id; rita("#panel-h"); },
  popup(v) { S.popup = S.popup === v ? null : v; if (v === "mobilklass") S.meny = false; rita(S.popup ? ".pop button, .pop a" : null); },
  meny(v) { S.meny = v === "sok" || !S.meny; rita(v === "sok" ? "#sok" : S.meny ? ".meny a" : '[data-act="meny"]'); },
  skiss(v) { S.popup = null; rita(); beratta(`${v}. Det fungerar som i dag och är inte med i skissen.`); },
  /** Fäller ut eller ihop. Bara en rad av samma sort är öppen, så att sidan inte växer. */
  veck(v) {
    const oppen = S.oppna.has(v), sort = v.split(":")[0], sel = `[data-act="veck"][data-v="${CSS.escape(v)}"]`, y = () => synlig(sel).getBoundingClientRect().top;
    const fore = y();
    [...S.oppna].filter((x) => x.startsWith(`${sort}:`)).forEach((x) => S.oppna.delete(x));
    if (!oppen) S.oppna.add(v);
    rita();
    if (!synlig(sel).closest(".panel")) scrollBy(0, y() - fore);
  },
  allaatt() { S.allaAtt = !S.allaAtt; rita(); },
  fokusav(v) { S.fokusAv.add(v); rita("main h1"); beratta(`Fokusläget är avstängt i ${v}.`); },
  doljklass(v) { S.doldaKlasser.add(v); rita('[data-act="visaklasser"]'); },
  visaklasser() { S.doldaKlasser.clear(); rita("main h1"); },
  elev(v) { if (S.elev === v && !S.info) return GOR.stang(); S.elev = v; S.info = S.popup = null; skrivAdress(); rita("#panel-h"); },
  stang() {
    if (S.info) { const v = S.info; S.info = null; skrivAdress(); return rita(smal() ? '[data-act="meny"]' : `.meny [data-act="sida"][data-v="${v}"]`); }
    const v = S.elev; S.elev = null; rita(`[data-act="elev"][data-v="${CSS.escape(v)}"]`);
  },
  tabell() { S.tabell = !S.tabell; rita(); },
  losen(v) { S.losen.add(v); rita(); },
  mynt(v) { S.mynt.add(v); rita(); },
  valjer() { S.valjer = !S.valjer; S.valda.clear(); rita('[data-act="valjer"]'); },
  valjalla() { S.valda = new Set(S.valda.size === 24 ? [] : ELEVER[S.klass].map((e) => e.id)); rita(); },
  massa(v) { S.valda.forEach((id) => { S.val[`${S.klass}/${id}/matchdagen`] = v === "1"; }); beratta(`Matchdagen är ${v === "1" ? "på" : "av"} för ${S.valda.size} elever. Sparat.`); rita(); },
  val(v) { const [n, std] = v.split("|"); S.val[n] = !(S.val[n] ?? std === "1"); markeraSparat(n); rita(); },
  pa(v) {
    const x = hittaSpel(v), ny = !arPa(S, v);
    if (x.spel) spelOmraden(S.klass, x).forEach((o) => { S.av[`${S.klass}/${v}/${o.id}`] = ny; });
    else S.av[`${S.klass}/${v}`] = ny;
    markeraSparat(v); rita();
  },
  omr(v) { const [id, o] = v.split("|"); S.av[`${S.klass}/${id}/${o}`] = !syns(S, id, o); markeraSparat(`${id}/${o}`); rita(); },
  flik(v) { S.flik = v; S.utkast = null; rita(`.flikar [data-v="${v}"]`); },
  sparaomr() { klass(S.klass).omraden = S.utkast; S.utkast = null; markeraSparat("omraden"); rita(".omraden input"); },
  angraomr() { S.utkast = null; rita(".omraden input"); },
  soki(v) { S.sokAlla = true; sokning(v); scen.querySelector("#sok").focus(); },
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (S.popup && !e.target.closest(".pw.oppen")) stangPopup();
  if (b) {
    if (b.tagName === "A") { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); }
    return GOR[b.dataset.act](b.dataset.v);
  }
  if (!e.target.closest(".sok")) stangSok();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.val) {
    S.val[t.dataset.val] = t.value;
    markeraSparat(t.dataset.val);
    rita();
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
  const traff = (s) => s.toLowerCase().includes(q), rad = (a, v, ik, namn, sv = "") => `<button type="button" class="pop-rad" ${act(a, v)}>${ik}<span>${esc(namn)}</span>${sv ? `<span class="svag">${sv}</span>` : ""}</button>`;
  const alla = [
    ...SIDOR.filter((s) => traff(s.namn)).map((s) => lank(s.id, `${ikon(s.ikon, 16)}<span>${s.namn}</span>`, "pop-rad")),
    ...ALLA.filter((x) => traff(x.namn)).map((x) => rad("tillspel", x.id, `<span class="spelikon">${x.ikon}</span>`, x.namn, "Vad eleverna ser")),
    ...KLASSER.filter((k) => traff(k.id)).map((k) => rad("klass", k.id, ikon("users", 16), k.id, "Byt klass")),
    ...(S.sokAlla ? KLASSER.map((k) => k.id) : [S.klass]).flatMap((k) => ELEVER[k].filter((e) => traff(e.namn)).map((e) => rad("tillelev", `${k}|${e.id}`, ikon("users", 16), e.namn, k))),
  ].slice(0, 8);
  ut.innerHTML = (alla.join("") || `<span class="svag pop-tom">Inget hittades.</span>`) + (S.sokAlla ? "" : `<button type="button" class="pop-rad sist" ${act("soki", text)}>Sök elever i de andra klasserna också</button>`);
  ut.hidden = false;
}
function stangSok() { const ut = scen.querySelector(".sok-traffar"); if (ut) ut.hidden = true; }

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!synlig("#sok")) { S.meny = true; S.info = null; if (smal()) S.elev = null; skrivAdress(); rita(); }
    return synlig("#sok")?.focus();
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
  if (e.target.id === "sok" && e.key === "Enter") {
    e.preventDefault(); // annars trycker samma Enter även på knappen som får fokus
    return scen.querySelector(".sok-traffar:not([hidden]) .pop-rad")?.click();
  }
  if (e.key !== "Escape") return;
  if (scen.querySelector(".sok-traffar:not([hidden])")) { stangSok(); return synlig("#sok")?.focus(); }
  if (S.popup) return stangPopup()?.focus();
  if (S.meny) { S.meny = false; return rita('[data-act="meny"]'); }
  if (S.info || (S.elev && S.sida === "elever")) GOR.stang();
});
// Tab ut ur en öppen lista stänger den.
document.addEventListener("focusin", (e) => {
  if (S.popup && !e.target.closest(".pw.oppen")) stangPopup();
  if (!e.target.closest(".sok")) stangSok();
});

addEventListener("hashchange", () => {
  if (location.hash === adress()) return; // vårt eget klick, redan ritat
  const bytt = lasAdress();
  rita();
  if (bytt) scrollTo(0, 0);
});
let varSmal = smal();
addEventListener("resize", () => { if (varSmal !== smal()) { varSmal = smal(); S.meny = false; rita(); } });

lasAdress();
rita();
