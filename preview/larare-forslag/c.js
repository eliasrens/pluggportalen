// ============================================================================
// Förslag C – Klassen i centrum. Klasserna är pärmflikar högst upp. Sidorna på
// raden under hör till den valda fliken, och Hem handlar om just den klassen.
// Material och Admin hör inte till en klass och ligger därför uppe till höger.
// ============================================================================

import { DAGAR, FORRA, IDAG, KLASSER, SNABBVAL, VECKOR, laxor } from "./data.js";
import { GRUPPER, grupp, sida } from "./sidor.js";
import { act, flikar, ikon, klassMarken, lank, oritad, popup, profil, skiss, sok, sparat, stapel } from "./delar.js";
import * as I from "./innehall.js";
import { DELAR, LIVESPEL, SPEL, lage } from "./spel.js";

const sidlank = (S, s) => lank(s.id, `<span>${s.namn}</span>${s.marke ? `<span class="antal">${s.marke}<span class="sr"> att rätta</span></span>` : ""}`, "c-sida", s.id === S.sida);
const ovrigt = (S, id) => popup(S, `c-${id}`, `${grupp(id).namn}${ikon("chev", 16)}`, grupp(id).sidor.map((s) => lank(s.id, `${ikon(s.ikon, 18)}<span>${s.namn}</span>`, "pop-rad", s.id === S.sida)).join(""),
  { cls: `c-ovrigt ${sida(S.sida).grupp === id ? "aktiv" : ""}`, lista: "hoger" });

const topp = (S) => {
  const utanfor = ["material", "admin"].includes(sida(S.sida).grupp);
  return `<div class="c-band"><span class="c-logga" aria-hidden="true">${ikon("school", 22)}</span>
    <div class="c-klasser" role="group" aria-label="Klass">${KLASSER.map((k) => `<button type="button" class="c-klass" ${act("klass", k.id)} aria-pressed="${k.id === S.klass && !utanfor}"><b>${k.id}</b>${klassMarken(S, k)}</button>`).join("")}</div>
    <span class="vaxer"></span><div class="c-hoger">${S.smal ? "" : sok()}${ovrigt(S, "material")}${ovrigt(S, "admin")}</div>${profil(S, "profil", "hoger")}</div>
  <nav class="c-nav ${S.meny ? "utfalld" : ""}" aria-label="${utanfor ? "Lärarsidan" : `Sidor för ${S.klass}`}"><button type="button" class="c-menyknapp" ${act("meny", "")} aria-expanded="${S.meny}" aria-controls="c-sidor">${ikon("menu", 20)}<b>${sida(S.sida).namn}</b>${ikon("chev", 16)}</button>
    <div class="c-sidor" id="c-sidor">${S.smal ? sok() : ""}${GRUPPER.map((g) => `<div class="c-del ${["material", "admin"].includes(g.id) ? "c-bara-liten" : ""}" role="group" aria-label="${g.namn || "Start"}">${g.namn ? `<h2>${g.namn}</h2>` : ""}${g.sidor.map((s) => sidlank(S, s)).join("")}</div>`).join("")}</div></nav>`;
};

const attrad = (r, huvud) => `<li class="c-att">${ikon(r.ikon, 20)}<span class="vaxer"><b>${r.titel}</b><span class="svag">${r.text}</span></span>${I.attKnapp(r, huvud)}</li>`;
const hem = (S) => {
  const k = S.k, alla = I.attGora(S), har = alla.filter((r) => r.klass === S.klass);
  return `<div class="c-hem"><div><header class="huvud"><div><h1>${S.klass}</h1><p class="svag">${IDAG}</p></div></header>
    <section class="c-ovat"><p><b>${k.ovat} av 24</b> har övat den här veckan</p><span class="c-pinnar" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i class="${i < k.ovat ? "pa" : ""}"></i>`).join("")}</span><p class="svag">Jobbar med ${I.jobbarMed(k)}</p></section>
    <div class="snabbval" role="group" aria-label="Snabbval för ${S.klass}">${SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon, v: `${x.namn} för ${S.klass}` })).join("")}</div>
    <section><h2>Att göra i ${S.klass}</h2>${har.length ? `<ul class="rader">${har.map((r, i) => attrad(r, i === 0)).join("")}</ul>` : `<p class="svag">Inget att göra i ${S.klass} just nu.</p>`}</section></div>
    <section class="c-andra"><h2>Dina andra klasser</h2>${I.synliga(S).filter((x) => x.id !== S.klass).map((x) => `<article><header><button type="button" class="a-klassnamn" ${act("klass", x.id)}>${x.id}</button>${klassMarken(S, x)}<span class="svag vaxer">${x.ovat} av 24 har övat</span>${I.klassMeny(S, x)}</header>${stapel(x.ovat)}<p class="svag">Jobbar med ${I.jobbarMed(x)}</p>
      <ul>${alla.filter((r) => r.klass === x.id).map((r) => `<li><span class="vaxer"><b>${r.titel}</b><span class="svag">${r.text}</span></span>${I.attKnapp(r)}</li>`).join("")}</ul></article>`).join("")}${I.doldaRad(S)}</section></div>`;
};

const elever = (S) => `<header class="huvud"><h1>Elever <span class="svag">24 i ${S.klass}</span></h1>${skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" })}</header>
  <div class="c-dela ${S.elev ? "medpanel" : ""}"><div>${I.elevVerktyg(S)}<ul class="c-elever">${I.elevLista(S).map((e) => `<li class="${S.elev === e.id ? "vald" : ""}">${I.elevKryss(S, e)}<span class="vaxer"><button type="button" class="elevnamn" ${act("elev", e.id)} aria-expanded="${S.elev === e.id}">${e.namn}</button><span class="svag c-anv">${e.anv}</span>${I.harMatchdagen(S, e) ? `<span class="tagg">Matchdagen</span>` : ""}
    <span class="c-elevrad"><span>Lösenord ${I.losen(S, e)}</span><span>Mynt ${I.mynt(S, e)}</span></span></span>${I.elevMeny(S, e)}</li>`).join("")}</ul></div>${I.elevPanel(S)}</div>`;

const ruta = (S, x) => {
  const oppen = S.spel === x.id;
  return `<li class="c-spel ${oppen ? "oppen" : ""}"><div class="c-speltopp">${I.spelNamn(x)}<span class="vaxer"></span>${sparat(S, x.id)}${I.spelReglage(S, x)}</div>
    <button type="button" class="c-spelknapp" ${act("spel", x.id)} aria-expanded="${oppen}"><b>${x.namn}</b>${ikon("chev", 16)}</button><span class="svag lage">${lage(S, x) || x.text}</span>${oppen ? I.spelInst(S, x.id) : ""}</li>`;
};
const ser = (S) => `<header class="huvud"><h1>Vad ${S.klass} ser</h1>${flikar(S, "flik", [["spel", "Spel och delar"], ["omraden", "Områden"]], "Vad eleverna ser")}</header>
  ${S.flik === "omraden" ? I.omradenVy(S) : `<section><h2>Delar i elevernas meny</h2><ul class="c-rutor">${DELAR.map((x) => ruta(S, x)).join("")}</ul></section>
  <section><h2>Spel i Plugga</h2><ul class="c-rutor">${SPEL.map((x) => ruta(S, x)).join("")}</ul></section>
  <section>${I.byar(S)}<p class="svag livespel">${LIVESPEL.join(", ")} startar du under ${lank("live", "Live", "textlank")}.</p></section>`}`;

const laxrad = (S, l) => `<li class="c-laxa"><span class="c-datum"><b>${l.datum.split(" ")[0]}</b><span>${DAGAR[l.dag].slice(0, 3).toLowerCase()} ${l.datum.split(" ")[1]}</span></span>
  <div class="vaxer"><h3>${l.titel}</h3><p class="svag">${l.amne} · ${l.bilagor.join(", ")}</p>${I.klaraLista(S, l)}<div class="c-laxknappar">${I.laxKnappar(l)}${I.laxMeny(S, l)}</div></div>
  <div class="c-klara">${l.syns ? "" : `<span class="c-pinnar" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i class="${i < l.klara ? "pa" : ""}"></i>`).join("")}</span>`}${I.klaraKnapp(S, l)}</div></li>`;
const laxorVy = (S) => {
  const L = laxor(S.klass), v = (nr) => `<ul>${L.filter((l) => l.vecka === nr).map((l) => laxrad(S, l)).join("")}</ul>`;
  return `<header class="huvud"><h1>Läxor för ${S.klass}</h1><div class="knappar">${I.laxNya()}</div></header>
  <div class="c-tidslinje">${VECKOR.map((w) => `<section><h2>${w.namn}<span class="svag">${w.spann}</span></h2>${v(w.nr)}</section>`).join("")}
  <section><h2>${FORRA.namn}<span class="svag">${FORRA.spann}</span></h2>${v(FORRA.nr)}</section></div>${I.aldre()}`;
};

export function rita(S) {
  const vy = { hem, elever, ser, laxor: laxorVy }[S.sida] || oritad;
  return `<div class="c-ram">${topp(S)}<main class="yta c-yta sida-${S.sida}" tabindex="-1">${vy(S)}</main></div>`;
}
