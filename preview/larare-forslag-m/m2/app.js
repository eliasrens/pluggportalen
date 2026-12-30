// ============================================================================
// Skiss M2 – Detaljer vid behov (issue 1004): läget, adressen och alla klick.
//   #sida=hem|elever|ser|laxor&tema=mork|ljus&klass=4A|4B|5A|5B&farg=hav|petrol|lavendel|gron
// (även menyns andra sidor). Adressen läses vid start och vid hashchange, och
// skrivs vid varje byte. Den ändras med location, så att ett skal runt sidan också
// får hashchange. Vilken rad som är vald står inte där: detaljerna är stängda från början.
// Vilka menygrupper som är öppna sparar grupper.js i webbläsaren.
// ============================================================================

import { ATT_GORA, ELEVER, KLASSER, klass } from "../../larare-forslag/data.js";
import { SIDOR, sida } from "../../larare-forslag/sidor.js";
import { arPa, hittaSpel, spelOmraden, syns } from "../../larare-forslag/spel.js";
import * as grupper from "./grupper.js";
import { traffar } from "./sok.js";
import { rita as ritaVy } from "./vyer.js";

const scen = document.getElementById("scen"), besked = document.getElementById("besked");
const mobil = matchMedia("(max-width: 799px)"), utanSpalt = matchMedia("(max-width: 1099px)");
const TEMAN = ["mork", "ljus"], FARGER = ["hav", "petrol", "lavendel", "gron"];

const S = {
  sida: "hem", tema: "mork", klass: "4B", farg: "hav", flik: "spel", tabell: false,
  /** Raden vars detaljer är öppna. null = stängt, och listan har hela bredden. */
  vald: null, listaY: 0,
  /** Menygrupperna som är öppna. Flera kan vara det samtidigt. */
  grupper: grupper.oppna,
  popup: null, meny: false, filter: "", valjer: false, valda: new Set(), losen: new Set(), mynt: new Set(),
  fokusAv: new Set(), doldaKlasser: new Set(), av: {}, val: {}, utkast: null, sparat: null, sokAlla: false,
  get k() { return klass(this.klass); },
  get smalt() { return utanSpalt.matches; },
};

// --- Adressen -----------------------------------------------------------------
const adress = (id = S.sida) => `#sida=${id}&tema=${S.tema}&klass=${S.klass}&farg=${S.farg}`;
/** `ny` = en ny sida, som bakåtknappen kan gå tillbaka från. */
function skrivAdress(ny) {
  if (location.hash === adress()) return;
  if (ny) location.hash = adress(); else location.replace(adress());
}
/** Läser adressen. Det som saknas eller är okänt behåller sitt värde. Svarar om sidan byttes. */
function lasAdress() {
  const q = new URLSearchParams(location.hash.slice(1)), ny = q.get("sida"), k = q.get("klass");
  const bytt = ny !== S.sida && SIDOR.some((s) => s.id === ny);
  if (bytt) oppnaSida(ny);
  if (TEMAN.includes(q.get("tema"))) S.tema = q.get("tema");
  if (FARGER.includes(q.get("farg"))) S.farg = q.get("farg");
  if (k !== S.klass && KLASSER.some((x) => x.id === k)) bytKlass(k);
  skrivAdress();
  return bytt;
}

// --- Ritningen ------------------------------------------------------------------
const FOKUSBART = "button, a[href], input, select";
function nyckelFor(el) {
  if (!el || !scen.contains(el)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  for (const n of ["val", "valjelev", "omrade"]) if (el.dataset[n]) return `[data-${n}="${CSS.escape(el.dataset[n])}"]${el.type === "radio" ? `[value="${CSS.escape(el.value)}"]` : ""}`;
  if (!el.dataset.act) return null;
  // Samma knapp kan finnas både i listan och i detaljerna ("Visa lösenord", "Rätta").
  return `${el.closest(".detalj") ? ".detalj " : el.closest(".lista") ? ".lista " : ""}[data-act="${el.dataset.act}"][data-v="${CSS.escape(el.dataset.v || "")}"]`;
}
const synlig = (sel) => [...scen.querySelectorAll(sel)].find((e) => e.getClientRects().length && !e.closest("[inert]"));
const radFor = (id) => `.lista [data-act="valj"][data-v="${CSS.escape(id || "")}"]`;

/** Länkarna bär med sig läge, klass och färg, så att de går att öppna i en ny flik. */
const helaLankar = (rot) => rot.querySelectorAll('a[data-act="sida"]').forEach((a) => { a.hash = adress(a.dataset.v); });

/** Rita om allt. Fokus och rullning ligger kvar; `fokus` flyttar fokus dit i stället. */
function rita(fokus) {
  const nyckel = nyckelFor(document.activeElement);
  const rullat = [...scen.querySelectorAll("[data-rull]")].map((e) => [e.dataset.rull, e.scrollTop]);
  Object.assign(document.documentElement.dataset, { tema: S.tema, farg: S.farg });
  document.title = `${sida(S.sida).namn} – M2 Detaljer vid behov – Lärarsidan`;
  scen.innerHTML = ritaVy(S);
  helaLankar(scen);
  rullat.forEach(([n, y]) => { const e = scen.querySelector(`[data-rull="${CSS.escape(n)}"]`); if (e) e.scrollTop = y; });
  vandLista();
  // Den utfällda menyn ligger ovanpå sidan: då ska Tab inte hamna under den.
  if (S.meny) scen.querySelector("main").inert = true;
  const mal = (fokus && synlig(fokus)) || (nyckel && synlig(nyckel));
  if (mal) mal.focus({ preventScroll: !fokus });
}
/** Ritar om utan att raden flyttar sig, även när listan byter bredd och har rullats. */
function ritaRad(id, fokus) {
  const y = () => synlig(radFor(id))?.getBoundingClientRect().top, fore = y();
  rita(fokus);
  const rad = synlig(radFor(id)), lista = scen.querySelector(".lista");
  if (!rad) return;
  if (fore !== undefined) lista.scrollTop += y() - fore;
  rad.scrollIntoView({ block: "nearest" });
}
/** Rullar menyn, och bara den, så att raden för sidan man kom till syns. */
function visaMenyrad() {
  const lista = scen.querySelector(".menylista"), rad = synlig(".menylista [aria-current], .grupp.har:not(.oppen) .gruppknapp");
  if (!rad) return;
  const l = lista.getBoundingClientRect(), r = rad.getBoundingClientRect();
  lista.scrollTop += Math.min(0, r.top - l.top) + Math.max(0, r.bottom - l.bottom);
}
/** En lista som inte får plats under sin knapp öppnas uppåt i stället. */
function vandLista() {
  const pop = scen.querySelector("main .pop"), ruta = S.smalt ? null : pop?.closest("[data-rull]");
  if (pop && pop.getBoundingClientRect().bottom > (ruta ? ruta.getBoundingClientRect().bottom : innerHeight)) pop.classList.add("upp");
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

// --- Byta sida, klass och rad --------------------------------------------------------
/** Sätter läget för en sida, utan att rita eller skriva adressen. Menygruppen öppnas, och de andra ligger kvar. */
function oppnaSida(id) {
  Object.assign(S, { sida: id, vald: null, popup: null, meny: false, valjer: false, filter: "", utkast: null, flik: "spel", listaY: 0 });
  grupper.oppnaFor(sida(id).grupp);
}
function gaTill(id) {
  oppnaSida(id);
  skrivAdress(true);
  rita("main h1");
  visaMenyrad();
  scrollTo(0, 0);
}
function bytKlass(id) {
  Object.assign(S, { klass: id, vald: null, listaY: 0, valda: new Set(), valjer: false, utkast: null, filter: "" });
}
/** Går till en sida med detaljerna öppna för en viss rad: träffarna i sökningen och "Öppna". */
function gaTillRad(id, rad) {
  oppnaSida(id);
  S.vald = rad;
  skrivAdress(true);
  rita("#detalj-h");
  visaMenyrad();
  scrollTo(0, 0);
  synlig(radFor(rad))?.scrollIntoView({ block: "nearest" });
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
  /** Öppnar eller stänger en menygrupp. De andra grupperna och sidan ligger kvar. */
  grupp(v) { grupper.vaxla(v); rita(); },
  klass(v) {
    if (S.vald && S.smalt) scrollTo(0, 0);
    bytKlass(v);
    Object.assign(S, { popup: null, meny: false });
    skrivAdress();
    rita(`[data-act="popup"][data-v="${mobil.matches ? "klass-mobil" : "klass"}"]`);
    beratta(`Nu visas ${v}.`);
  },
  tillklass(v) { const [k, id] = v.split("|"); bytKlass(k); gaTill(id); },
  tillelever(v) { bytKlass(v); gaTill("elever"); },
  tillelev(v) { const [k, id] = v.split("|"); bytKlass(k); gaTillRad("elever", id); },
  tillspel(v) { gaTillRad("ser", v); },
  /** Öppnar detaljerna, eller byter innehåll i dem. Med tangentbordet följer fokus med dit. */
  valj(v, tangent) {
    S.vald = v;
    if (!S.smalt) return ritaRad(v, tangent ? "#detalj-h" : null);
    S.listaY = scrollY;
    rita("#detalj-h");
    scrollTo(0, 0);
  },
  /** Stänger detaljerna. Fokus går tillbaka till raden de hörde till. */
  stang() {
    const v = S.vald;
    Object.assign(S, { vald: null, popup: null });
    ritaRad(v);
    if (S.smalt) scrollTo(0, S.listaY);
    const rad = synlig(radFor(v)) || synlig("main h1");
    rad.focus({ preventScroll: true });
    rad.scrollIntoView({ block: "nearest" });
  },
  popup(v) { S.popup = S.popup === v ? null : v; rita(S.popup ? ".pop button, .pop a" : null); },
  meny(v) { S.popup = null; S.meny = v === "sok" || !S.meny; rita(v === "sok" ? "#sok" : S.meny ? ".meny a" : mobil.matches ? '[data-act="meny"]' : ".sokknapp"); },
  skiss(v) { S.popup = null; rita(); beratta(`${v}. Det fungerar som i dag och är inte med i skissen.`); },
  fokusav(v) { S.fokusAv.add(v); if (ATT_GORA.find((r) => r.id === S.vald)?.typ === "fokus") S.vald = null; rita("main h1"); beratta(`Fokusläget är avstängt i ${v}.`); },
  doljklass(v) { S.doldaKlasser.add(v); S.vald = null; rita('[data-act="visaklasser"]'); },
  visaklasser() { S.doldaKlasser.clear(); rita("main h1"); },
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
  flik(v) { Object.assign(S, { flik: v, utkast: null, vald: null }); rita(`.flikar [data-v="${v}"]`); },
  sparaomr() { klass(S.klass).omraden = S.utkast; S.utkast = null; markeraSparat("omraden"); rita(".omraden input"); },
  angraomr() { S.utkast = null; rita(".omraden input"); },
  soki(v) { S.sokAlla = true; sokning(v); scen.querySelector("#sok").focus(); },
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (S.popup && !e.target.closest(".pw.oppen")) stangPopup();
  if (b) {
    if (b.tagName === "A") { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); }
    return GOR[b.dataset.act](b.dataset.v, e.detail === 0);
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

// --- Sökfältet -----------------------------------------------------------------------
function sokning(text) {
  if (!text.trim()) return stangSok();
  const ut = scen.querySelector(".sok-traffar");
  ut.innerHTML = traffar(S, text);
  helaLankar(ut);
  ut.hidden = false;
}
function stangSok() { const ut = scen.querySelector(".sok-traffar"); if (ut) ut.hidden = true; }

/** Pilarna, Home och End flyttar fokus i en lista. Svarar false om tangenten inte gäller. */
function flytta(e, alla) {
  const i = alla.indexOf(document.activeElement);
  const till = { ArrowDown: (i + 1) % alla.length, ArrowUp: (i - 1 + alla.length) % alla.length, Home: 0, End: alla.length - 1 }[e.key];
  if (till === undefined || !alla.length) return false;
  e.preventDefault();
  alla[till].focus();
  return true;
}
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!synlig("#sok")) { S.meny = true; S.popup = null; rita(); }
    return synlig("#sok")?.focus();
  }
  const lista = e.target.closest?.(".pop, .sok");
  if (lista) {
    if (e.target.id === "sok" && ["Home", "End"].includes(e.key)) return;
    if (flytta(e, [...lista.querySelectorAll(FOKUSBART)].filter((x) => x.offsetParent))) return;
  } else if (e.target.dataset?.act === "valj" && flytta(e, [...scen.querySelectorAll('.lista [data-act="valj"]')])) return;
  if (e.target.id === "sok" && e.key === "Enter") {
    e.preventDefault(); // annars trycker samma Enter även på knappen som får fokus
    return scen.querySelector(".sok-traffar:not([hidden]) .pop-rad")?.click();
  }
  if (e.key !== "Escape") return;
  if (scen.querySelector(".sok-traffar:not([hidden])")) { stangSok(); return synlig("#sok")?.focus(); }
  if (S.popup) return stangPopup()?.focus();
  if (S.meny) return GOR.meny();
  if (S.vald) GOR.stang();
});
// Tab ut ur en öppen lista stänger den.
document.addEventListener("focusin", (e) => {
  if (S.popup && !e.target.closest(".pw.oppen")) stangPopup();
  if (!e.target.closest(".sok")) stangSok();
});

addEventListener("hashchange", () => {
  if (location.hash === adress()) return; // vårt eget klick, redan ritat
  const oppen = S.vald, bytt = lasAdress();
  rita();
  if (bytt) visaMenyrad();
  if (bytt || (S.smalt && oppen && !S.vald)) scrollTo(0, 0);
});
for (const m of [mobil, utanSpalt]) m.addEventListener("change", () => { Object.assign(S, { meny: false, popup: null }); rita(); });

lasAdress();
grupper.aterstall();
rita();
visaMenyrad();
