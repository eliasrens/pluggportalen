// ============================================================================
// Lärarsidan, förslag A3 – Varm (#989): läget, adressen och alla klick.
//   #sida=hem|elever|ser|laxor&tema=mork|ljus
// Adressen läses vid start och vid hashchange, så att skalet runt om kan byta
// sida och läge. Menyn skriver samma adress. Resten av valen ligger bara i minnet.
// ============================================================================

import { ELEVER, KLASSER, klass } from "../../larare-forslag/data.js";
import { SIDOR, sida } from "../../larare-forslag/sidor.js";
import { act, esc, ikon, lank } from "../../larare-forslag/delar.js";
import { ALLA, arPa, hittaSpel, spelOmraden, syns } from "../../larare-forslag/spel.js";
import * as vyer from "./vyer.js";

const scen = document.getElementById("scen"), besked = document.getElementById("besked");
const OPPEN = 4; // eleven vars panel är öppen från början: hen har Matchdagen, så alla anpassningar syns
const matt = { smal: matchMedia("(max-width: 799px)"), ikonmeny: matchMedia("(max-width: 1099px)"), tackande: matchMedia("(max-width: 959px)") };

const S = {
  sida: "hem", tema: "mork", klass: "4B", elev: null, spel: "schack", flik: "meny",
  popup: null, meny: false, filter: "", valjer: false, valda: new Set(), losen: new Set(), mynt: new Set(),
  fokusAv: new Set(), doldaKlasser: new Set(), av: {}, val: {}, utkast: null, klara: null, sparat: null, sokAlla: false,
  get k() { return klass(this.klass); },
  get smal() { return matt.smal.matches; },
};

// --- Adressen -----------------------------------------------------------------
/** Läser adressen in i S. Det som saknas eller är okänt lämnas som det är. */
function lasAdress() {
  const q = new URLSearchParams(location.hash.slice(1)), id = q.get("sida"), tema = q.get("tema");
  const nySida = SIDOR.some((s) => s.id === id) && id !== S.sida, nyttTema = ["mork", "ljus"].includes(tema) && tema !== S.tema;
  if (nyttTema) S.tema = tema;
  if (nySida) oppnaSida(id);
  return { nySida, nyttTema };
}
const adress = () => `#sida=${S.sida}&tema=${S.tema}`;
/** Ny sida blir ett steg bakåt, nytt läge byter bara ut raden. Båda ger hashchange, som skalet kan lyssna på. */
function skrivAdress(ny) {
  if (location.hash === adress()) return;
  if (ny) location.hash = adress(); else location.replace(adress());
}

// --- Ritningen ------------------------------------------------------------------
const FOKUSBART = "button, a[href], input, select, summary";
function nyckelFor(el) {
  if (!el || el === document.body) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  for (const n of ["val", "valjelev", "omrade"]) if (el.dataset[n]) return `[data-${n}="${CSS.escape(el.dataset[n])}"]${el.type === "radio" ? `[value="${CSS.escape(el.value)}"]` : ""}`;
  if (el.dataset.act) return `[data-act="${el.dataset.act}"][data-v="${CSS.escape(el.dataset.v || "")}"]`;
  return el.tagName === "SUMMARY" ? `.${el.parentElement.className} > summary` : null;
}
const synlig = (sel) => [...scen.querySelectorAll(sel)].find((e) => e.offsetParent !== null || getComputedStyle(e).position === "fixed");

/** Rita om allt. Fokus, rullning och öppna <details> ligger kvar; `fokus` flyttar fokus dit i stället. */
function rita(fokus) {
  const nyckel = nyckelFor(document.activeElement);
  const oppna = [...scen.querySelectorAll("details[open]")].map((d) => d.className);
  const RULLAR = [".meny-lista", ".panel"], rullat = RULLAR.map((r) => scen.querySelector(r)?.scrollTop || 0);
  document.documentElement.dataset.tema = S.tema;
  document.title = `${sida(S.sida).namn} – Lärarsidan, A3 Varm`;
  scen.innerHTML = vyer.rita(S);
  scen.querySelectorAll("details").forEach((d) => { if (oppna.includes(d.className)) d.open = true; });
  RULLAR.forEach((r, i) => { const e = scen.querySelector(r); if (e) e.scrollTop = rullat[i]; });
  // Ligger menyn eller panelen ovanpå sidan ska Tab inte hamna under den.
  const over = S.meny && matt.ikonmeny.matches ? scen.querySelector(".meny") : matt.tackande.matches ? scen.querySelector(".panel") : null;
  if (over) [...over.parentElement.children].forEach((c) => { if (c !== over && !c.matches(".skarm")) c.inert = true; });
  if (over?.matches(".panel")) over.setAttribute("aria-modal", "true");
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

/** Byter sida i läget. Elever börjar med panelen öppen och Vad eleverna ser med ett spel utfällt. */
function oppnaSida(id) {
  Object.assign(S, { sida: id, popup: null, meny: false, valjer: false, filter: "", utkast: null, klara: null, flik: "meny" });
  // Där panelen täcker listan är den stängd tills man väljer en elev.
  if (id === "elever" && !S.elev && !matt.tackande.matches) S.elev = ELEVER[S.klass][OPPEN].id;
  if (id === "ser") S.spel ??= "schack";
}
function gaTill(id, fokus = "main") {
  oppnaSida(id);
  skrivAdress(true);
  rita();
  scrollTo(0, 0);
  synlig(fokus)?.focus({ preventScroll: fokus === "main" });
}
function bytKlass(id) {
  const plats = ELEVER[S.klass].findIndex((e) => e.id === S.elev);
  S.klass = id;
  S.elev = plats < 0 ? null : ELEVER[id][plats].id;
  Object.assign(S, { valda: new Set(), valjer: false, utkast: null, klara: null, filter: "" });
}

// --- Vad knapparna gör ---------------------------------------------------------------
const GOR = {
  sida(v) { gaTill(v); },
  tema(v) { S.tema = v; S.popup = null; skrivAdress(); rita('[data-act="popup"][data-v="profil"]'); },
  klass(v) {
    const lada = S.meny && matt.ikonmeny.matches;
    bytKlass(v);
    Object.assign(S, { popup: null, meny: false });
    rita(lada ? ".klassnu" : `.klassknapp[data-v="${v}"]`);
    beratta(`Nu visas ${v}.`);
  },
  tillklass(v) { bytKlass(v); gaTill("hur"); },
  tillelever(v) { bytKlass(v); gaTill("elever"); },
  popup(v) { S.popup = S.popup === v ? null : v; rita(S.popup ? ".pop button, .pop a" : null); },
  meny(v) {
    S.meny = v ? true : !S.meny;
    rita(!S.meny ? '.mobil [data-act="meny"]' : { sok: "#sok", klass: '.klassknapp[aria-pressed="true"]' }[v] || ".val-sida");
  },
  skiss(v) { S.popup = null; rita(); beratta(`${v}. Det fungerar som i dag och är inte med i skissen.`); },
  fokusav(v) { S.fokusAv.add(v); rita("main"); beratta(`Fokusläget är avstängt i ${v}.`); },
  doljklass(v) { S.doldaKlasser.add(v); S.popup = null; rita('[data-act="visaklasser"]'); },
  visaklasser() { S.doldaKlasser.clear(); rita(".klassring"); },
  elev(v) {
    if (S.elev === v) return GOR.stang();
    S.elev = v; S.popup = null; rita("#panel-h");
    scen.querySelector(".panel").scrollTop = 0;
  },
  stang() { const v = S.elev; S.elev = null; rita(`[data-act="elev"][data-v="${v}"]`); },
  losen(v) { S.losen.add(v); rita(); },
  mynt(v) { S.mynt.add(v); rita(); },
  valjer() { S.valjer = !S.valjer; S.valda.clear(); rita('[data-act="valjer"]'); },
  valjalla() { S.valda = new Set(S.valda.size === 24 ? [] : ELEVER[S.klass].map((e) => e.id)); rita(); },
  massa(v) { S.valda.forEach((id) => { S.val[`${S.klass}/${id}/matchdagen`] = v === "1"; }); beratta(`Matchdagen är ${v === "1" ? "på" : "av"} för ${S.valda.size} elever. Sparat.`); rita(); },
  val(v) { const [n, std] = v.split("|"); S.val[n] = !(S.val[n] ?? std === "1"); markeraSparat(n); rita(); },
  spel(v) { S.spel = S.spel === v ? null : v; rita(); },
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
  soki(v) { S.sokAlla = true; sokning(v); synlig("#sok")?.focus(); },
  tillspel(v) { gaTill("ser"); S.spel = v; S.flik = hittaSpel(v).spel ? "spel" : "meny"; rita(`[data-act="spel"][data-v="${CSS.escape(v)}"]`); },
  tillelev(v) { const [k, id] = v.split("|"); bytKlass(k); S.elev = id; gaTill("elever", "#panel-h"); },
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
  const rad = (a, v, bild, namn, var_ = "") => `<button type="button" class="pop-rad" ${act(a, v)}>${bild}<span>${esc(namn)}</span>${var_ ? `<span class="svag">${var_}</span>` : ""}</button>`;
  const alla = [
    ...SIDOR.filter((s) => traff(s.namn)).map((s) => lank(s.id, `${ikon(s.ikon, 16)}<span>${s.namn}</span>`, "pop-rad")),
    ...ALLA.filter((x) => traff(x.namn)).map((x) => rad("tillspel", x.id, `<span class="spelikon">${x.ikon}</span>`, x.namn, "Vad eleverna ser")),
    ...KLASSER.filter((k) => traff(k.id)).map((k) => rad("klass", k.id, ikon("users", 16), k.id)),
    ...(S.sokAlla ? KLASSER.map((k) => k.id) : [S.klass]).flatMap((k) => ELEVER[k].filter((e) => traff(e.namn)).map((e) => rad("tillelev", `${k}|${e.id}`, ikon("users", 16), e.namn, k))),
  ].slice(0, 8);
  ut.innerHTML = (alla.join("") || `<span class="svag pop-tom">Inget hittades.</span>`) + (S.sokAlla ? "" : `<button type="button" class="pop-rad sist" ${act("soki", text)}>Sök elever i de andra klasserna också</button>`);
  ut.hidden = false;
}
function stangSok() { const ut = scen.querySelector(".sok-traffar"); if (ut) ut.hidden = true; }

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    return synlig("#sok") ? synlig("#sok").focus() : GOR.meny("sok");
  }
  const lista = e.target.closest?.(".pop, .sok");
  if (lista && ["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
    if (e.target.id === "sok" && ["Home", "End"].includes(e.key)) return;
    const alla = [...lista.querySelectorAll(FOKUSBART)].filter((x) => x.offsetParent), i = alla.indexOf(document.activeElement);
    const till = { ArrowDown: (i + 1) % alla.length, ArrowUp: (i - 1 + alla.length) % alla.length, Home: 0, End: alla.length - 1 }[e.key];
    e.preventDefault();
    return alla[till]?.focus();
  }
  if (e.target.id === "sok" && e.key === "Enter") return scen.querySelector(".sok-traffar:not([hidden]) .pop-rad")?.click();
  if (e.key !== "Escape") return;
  if (scen.querySelector(".sok-traffar:not([hidden])")) { stangSok(); return synlig("#sok")?.focus(); }
  if (S.popup) { const v = S.popup; S.popup = null; return rita(`[data-act="popup"][data-v="${CSS.escape(v)}"]`); }
  if (S.meny) { S.meny = false; return rita('.mobil [data-act="meny"], .klassnu'); }
  if (S.elev && S.sida === "elever") GOR.stang();
});
// Tab ut ur en öppen lista stänger den.
document.addEventListener("focusin", (e) => {
  if (S.popup && !e.target.closest(".pw.oppen")) { S.popup = null; rita(); }
  if (!e.target.closest(".sok")) stangSok();
});

addEventListener("hashchange", () => {
  const { nySida, nyttTema } = lasAdress();
  if (nySida || nyttTema) rita();
  if (nySida) scrollTo(0, 0);
  skrivAdress();
});
Object.values(matt).forEach((m) => m.addEventListener("change", () => { S.meny = false; rita(); }));

oppnaSida(S.sida);
lasAdress();
skrivAdress();
rita();
