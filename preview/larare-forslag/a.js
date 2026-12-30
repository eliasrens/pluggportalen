// ============================================================================
// Förslag A – Lugn arbetsyta. Vänstermeny med text och en enda kolumn. Rader
// med tunna linjer i stället för ramar. Ett spel fälls ut på plats i listan.
// ============================================================================

import { FORRA, IDAG, LARARE, SNABBVAL, VECKOR, laxor } from "./data.js";
import { GRUPPER } from "./sidor.js";
import { act, flikar, ikon, klassMarken, klassRader, lank, oritad, popup, profil, skiss, sok, sparat, stapel } from "./delar.js";
import * as I from "./innehall.js";
import { DELAR, LIVESPEL, SPEL, lage } from "./spel.js";

const meny = (S) => `<nav class="a-meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="a-meny">
  <div class="a-topp"><span class="a-logga" title="Pluggporten">${ikon("school", 22)}</span>${sok()}</div>
  <button type="button" class="a-sokknapp ikonknapp" ${act("meny", "sok")} aria-label="Sök">${ikon("search", 18)}</button>
  <div class="a-lista">${GRUPPER.map((g) => `<div class="a-grupp" role="group" aria-label="${g.namn || "Start"}">${g.namn ? `<h2>${g.namn}</h2>` : ""}
    ${g.id === "klassen" ? popup(S, "klass", `<b>${S.klass}</b><span class="svag a-antal">24 elever</span>${klassMarken(S, { ...S.k })}${ikon("chev", 16)}`, klassRader(S), { cls: "a-klassval", namn: `Vald klass: ${S.klass}. Byt klass`, lista: "bred" }) : ""}
    ${g.sidor.map((s) => lank(s.id, `${ikon(s.ikon, 18)}<span class="namn">${s.namn}</span>${s.marke ? `<span class="antal"><span class="sr">, </span>${s.marke}<span class="sr"> att rätta</span></span>` : ""}`, "a-val", s.id === S.sida)).join("")}</div>`).join("")}</div>
  ${profil(S, "profil", "upp")}</nav>`;

const hem = (S) => `<header class="huvud"><div><h1>Hej ${LARARE.namn.split(" ")[0]}!</h1><p class="svag">${IDAG}</p></div></header>
  <div class="snabbval" role="group" aria-label="Snabbval">${SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon })).join("")}</div>
  <section><h2>Att göra</h2><ul class="rader">${I.attGora(S).map((r, i) => `<li class="a-att">
    <span class="a-ik ${r.pagar ? "pagar" : ""}">${ikon(r.ikon, 18)}</span><span class="vaxer"><b>${r.titel}</b><span class="svag">${r.text}</span></span><span class="klasstagg">${r.klass}</span>${I.attKnapp(r, i === 0)}</li>`).join("")}</ul></section>
  <section><h2>Klasserna</h2><div class="a-klasser">${I.synliga(S).map((k) => `<div class="a-klass">
    <div class="a-klasstopp"><button type="button" class="a-klassnamn" ${act("tillklass", k.id)}>${k.id}</button>${klassMarken(S, k)}<span class="vaxer"></span>${I.klassMeny(S, k)}</div>
    <p>Övat den här veckan: <b>${k.ovat} av 24</b></p>${stapel(k.ovat)}<p class="svag">Jobbar med ${I.jobbarMed(k)}</p></div>`).join("")}</div>${I.doldaRad(S)}</section>`;

const elever = (S) => `<header class="huvud"><h1>Elever <span class="svag">${S.klass}</span></h1>${skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" })}</header>
  ${I.elevVerktyg(S)}
  <table class="tabell"><thead><tr>${S.valjer ? `<th><span class="sr">Välj</span></th>` : ""}<th>Namn</th><th class="anv">Användarnamn</th><th>Lösenord</th><th class="mynt">Mynt</th><th><span class="sr">Fler val</span></th></tr></thead>
  <tbody>${I.elevLista(S).map((e) => `<tr class="${S.elev === e.id ? "vald" : ""}">${S.valjer ? `<td>${I.elevKryss(S, e)}</td>` : ""}
    <td><button type="button" class="elevnamn" ${act("elev", e.id)} aria-expanded="${S.elev === e.id}">${e.namn}</button>${I.harMatchdagen(S, e) ? `<span class="tagg">Matchdagen</span>` : ""}</td>
    <td class="anv svag">${e.anv}</td><td>${I.losen(S, e)}</td><td class="mynt">${I.mynt(S, e)}</td><td class="sist">${I.elevMeny(S, e)}</td></tr>`).join("")}</tbody></table>${I.elevPanel(S)}`;

const rad = (S, x) => {
  const oppen = S.spel === x.id;
  return `<li class="a-spel ${oppen ? "oppen" : ""}"><div class="a-spelrad"><button type="button" class="a-spelknapp" ${act("spel", x.id)} aria-expanded="${oppen}">${I.spelNamn(x)}
    <span class="vaxer"><b>${x.namn}</b><span class="svag text">${x.text}</span></span><span class="svag lage">${lage(S, x)}</span>${ikon("chev", 18)}</button>${sparat(S, x.id)}${I.spelReglage(S, x)}</div>
    ${oppen ? I.spelInst(S, x.id) : ""}</li>`;
};
const ser = (S) => `<header class="huvud"><h1>Vad eleverna ser <span class="svag">${S.klass}</span></h1></header>
  ${flikar(S, "flik", [["spel", "Spel och delar"], ["omraden", "Områden"]], "Vad eleverna ser")}
  ${S.flik === "omraden" ? I.omradenVy(S) : `<section><h2>Delar i elevernas meny</h2><ul class="rader">${DELAR.map((x) => rad(S, x)).join("")}</ul></section>
  <section><h2>Spel i Plugga</h2><ul class="rader">${SPEL.map((x) => rad(S, x)).join("")}</ul></section>
  <section>${I.byar(S)}<p class="svag livespel">${LIVESPEL.join(", ")} startar du under ${lank("live", "Live", "textlank")}.</p></section>`}`;

const laxrad = (S, l) => `<li class="a-laxa"><div class="a-laxrad"><span class="vaxer"><b>${l.titel}</b><span class="svag">${l.amne} · klar till ${["måndag", "tisdag", "onsdag", "torsdag", "fredag"][l.dag]} ${l.datum} · ${l.bilagor.join(", ")}</span></span>
  <span class="a-klara">${I.klaraKnapp(S, l)}${l.syns ? "" : stapel(l.klara)}</span><span class="a-laxknappar">${I.laxKnappar(l)}${I.laxMeny(S, l)}</span></div>${I.klaraLista(S, l)}</li>`;
const laxorVy = (S) => {
  const L = laxor(S.klass), v = (nr) => `<ul class="rader">${L.filter((l) => l.vecka === nr).map((l) => laxrad(S, l)).join("")}</ul>`;
  return `<header class="huvud"><h1>Läxor <span class="svag">${S.klass}</span></h1><div class="knappar">${I.laxNya()}</div></header>
    ${VECKOR.map((w) => `<section><h2>${w.namn} <span class="svag">${w.spann}</span></h2>${v(w.nr)}</section>`).join("")}
    <section><h2>${FORRA.namn} <span class="svag">${FORRA.spann}</span></h2>${v(FORRA.nr)}${I.aldre()}</section>`;
};

export function rita(S) {
  const vy = { hem, elever, ser, laxor: laxorVy }[S.sida] || oritad;
  return `<div class="a-ram"><div class="a-mobil"><button type="button" class="ikonknapp" ${act("meny", "")} aria-expanded="${S.meny}" aria-controls="a-meny" aria-label="Meny">${ikon("menu", 22)}</button><b>Pluggporten</b><span class="vaxer"></span><span class="klasstagg">${S.klass}</span></div>
    ${meny(S)}${S.meny ? `<div class="skarm" ${act("meny", "")}></div>` : ""}<main class="yta a-yta sida-${S.sida} ${S.elev && S.sida === "elever" ? "medpanel" : ""}" tabindex="-1">${vy(S)}</main></div>`;
}
