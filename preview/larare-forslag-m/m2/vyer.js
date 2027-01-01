// ============================================================================
// Skiss M2 – Detaljer vid behov (issue 1004): L3:s meny och L2:s listor. Listan har hela
// bredden tills man väljer en rad; då öppnar detaljer.js den till höger. Raderna är
// lika höga i båda lägena, så att den man klickade på ligger kvar där den låg.
// `extra` = det som får plats i raden bara när listan är bred.
// Data, spel och inställningar kommer från ../../larare-forslag/.
// ============================================================================

import { FORRA, IDAG, KLASSER, LARARE, SNABBVAL, VECKOR, laxor } from "../../larare-forslag/data.js";
import { GRUPPER } from "../../larare-forslag/sidor.js";
import { act, esc, flikar, fokusPa, ikon, klassMarken, klassRader, knapp, lank, mer, oritad, popRad, popup, profil, skiss, sok, sparat, stapel } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { DELAR, SPEL, arPa, lage, spelOmraden, syns } from "../../larare-forslag/spel.js";
import { byarPa, detalj } from "./detaljer.js";

/** En rad i en lista. `fore` och `efter` ligger utanför knappen, till exempel reglaget för på/av. */
function rad(S, id, inre, { fore = "", efter = "" } = {}) {
  const vald = S.vald === id;
  return `<li class="rad ${vald ? "vald" : ""}">${fore}<button type="button" class="radknapp" ${act("valj", id)}${vald ? ' aria-current="true"' : ""}>${inre}<span class="pil">${ikon("chev", 18)}</span></button>${efter}</li>`;
}
const rubrik = (S, namn, knappar = "") => `<header class="huvud"><h1 tabindex="-1">${namn} <span class="sidklass">klass ${S.klass}</span></h1>${knappar ? `<div class="knappar">${knappar}</div>` : ""}</header>`;

// --- Menyn ------------------------------------------------------------------------
const marke = (n) => (n ? `<span class="antal">${n} att rätta</span>` : "");
const val = (S, s) => lank(s.id, `${ikon(s.ikon, 18)}<span class="namn">${s.namn}</span>${marke(s.marke)}`, "val", s.id === S.sida);
/** Rubriken är en knapp som bara rör sin egen grupp. Är gruppen stängd står det som väntar i den kvar på rubriken. */
function grupp(S, g) {
  if (!g.namn) return `<div class="grupp">${g.sidor.map((s) => val(S, s)).join("")}</div>`;
  const oppen = S.grupper.has(g.id), har = g.sidor.some((s) => s.id === S.sida);
  return `<div class="grupp ${oppen ? "oppen" : ""} ${har ? "har" : ""}"><h2><button type="button" class="gruppknapp" ${act("grupp", g.id)} aria-expanded="${oppen}"><span class="namn">${g.namn}${har && !oppen ? `<span class="sr">, du är här</span>` : ""}</span>${oppen ? "" : marke(g.sidor.reduce((n, s) => n + (s.marke || 0), 0))}${ikon("chev", 16)}</button></h2>
    ${oppen ? `<div class="gruppsidor" role="group" aria-label="${g.namn}">${g.sidor.map((s) => val(S, s)).join("")}</div>` : ""}</div>`;
}
const klassnamn = (S) => `Vald klass: ${S.klass}${fokusPa(S, S.klass) ? ", fokusläget är på" : ""}${S.k.schema ? ", veckoschemat är på" : ""}. Byt klass`;
/** Klassraden ligger utanför grupperna, så att vald klass alltid syns. Samma textstorlek som menyns rader. */
const klassval = (S) => popup(S, "klass", `${ikon("users", 18)}<span class="klassval-ord">Klass</span><b>${S.klass}</b>${klassMarken(S, S.k)}<span class="byt">Byt</span>${ikon("chev", 16)}`, klassRader(S), { cls: "klassval", namn: klassnamn(S), lista: "bred" });
const meny = (S) => `<nav class="meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="meny">
  ${sok()}<button type="button" class="sokknapp ikonknapp" ${act("meny", "sok")} aria-label="Sök">${ikon("search", 20)}</button>
  ${klassval(S)}<div class="menylista" data-rull="meny">${GRUPPER.map((g) => grupp(S, g)).join("")}</div>
  ${profil(S, "profil", "upp")}</nav>`;

// --- Hem --------------------------------------------------------------------------
const attRad = (S, r) => rad(S, r.id, `<span class="klassnamn">${r.klass}</span><span class="vaxer"><b>${r.titel}</b>${r.pagar ? `<span class="pagar">Pågår nu</span>` : ""}</span><span class="extra svag">${r.text}</span>`, { efter: `<span class="atgard">${I.attKnapp(r)}</span>` });
const klassRad = (S, k) => rad(S, `k:${k.id}`, `<span class="klassnamn">${k.id}</span><span class="ovat"><span class="vaxer">${k.ovat} av 24 har övat</span><span class="lage">${klassMarken(S, k)}${stapel(k.ovat)}</span></span><span class="extra svag">${I.jobbarMed(k)}</span>`, { efter: `<span class="atgard extra"></span>` });
const hem = (S) => {
  const gora = I.attGora(S);
  return `<header class="huvud"><h1 tabindex="-1">Hej ${LARARE.namn.split(" ")[0]}!</h1><p class="svag">${IDAG}</p></header>
  <div class="snabbval" role="group" aria-label="Snabbval">${SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon })).join("")}</div>
  ${gora.length ? `<section><h2>Att göra</h2><ul class="rader">${gora.map((r) => attRad(S, r)).join("")}</ul></section>` : ""}
  <section><h2>Klasserna <span class="svag">den här veckan</span></h2><ul class="rader">${I.synliga(S).map((k) => klassRad(S, k)).join("")}</ul>${I.doldaRad(S)}</section>`;
};

// --- Elever -------------------------------------------------------------------------
const tagg = (S, e) => (I.harMatchdagen(S, e) ? `<span class="tagg">Matchdagen</span>` : "");
const namnlista = (S, E) => `<ul class="namnlista" style="--rader:${Math.ceil(E.length / 2)}">${E.map((e) => rad(S, e.id, `<span class="vaxer"><b>${esc(e.namn)}</b>${tagg(S, e)}</span>`, { fore: I.elevKryss(S, e), efter: S.valjer ? "" : I.elevMeny(S, e) })).join("")}</ul>`;
const tabell = (S, E) => `<table class="tabell"><thead><tr>${S.valjer ? `<th><span class="sr">Välj</span></th>` : ""}<th>Namn</th><th class="anv">Användarnamn</th><th>Lösenord</th><th class="mynt">Mynt</th></tr></thead>
  <tbody>${E.map((e) => { const vald = S.vald === e.id; return `<tr class="${vald ? "vald" : ""}">${S.valjer ? `<td>${I.elevKryss(S, e)}</td>` : ""}<td><button type="button" class="elevnamn" ${act("valj", e.id)}${vald ? ' aria-current="true"' : ""}><b>${esc(e.namn)}</b></button></td><td class="anv svag">${e.anv}</td><td>${I.losen(S, e)}</td><td class="mynt">${I.mynt(S, e)}</td></tr>`; }).join("")}</tbody></table>`;
const elever = (S) => {
  const E = I.elevLista(S);
  const verktyg = S.valjer ? I.elevVerktyg(S) : `<div class="verktyg"><label class="filter">${ikon("search", 18)}<input id="filter" type="text" autocomplete="off" value="${esc(S.filter)}" placeholder="Sök elev i ${S.klass}" aria-label="Sök elev i ${S.klass}" /></label>
    ${knapp(S.tabell ? "Visa bara namn" : "Visa inloggning och mynt", "tabell")}${knapp("Välj flera", "valjer")}${mer(S, "helaklassen", `Fler val för hela ${S.klass}`, popRad("Skriv ut inloggningskort", { ik: "printer" }) + popRad("Anpassa hela klassen", { ik: "users" }) + popRad("Ge klassen mynt", { ik: "plus" }))}</div>`;
  return `${rubrik(S, "Elever", skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" }))}${verktyg}
    ${E.length ? (S.tabell ? tabell : namnlista)(S, E) : `<p class="svag">Ingen elev i ${S.klass} heter så.</p>`}`;
};

// --- Vad eleverna ser ------------------------------------------------------------------
/** Bara när spelet syns på en del av områdena behöver raden säga det. Resten säger reglaget. */
const delvis = (S, x) => { const o = x.spel ? spelOmraden(S.klass, x) : [], n = o.filter((a) => syns(S, x.id, a.id)).length; return n && n < o.length ? `<small>${lage(S, x)}</small>` : ""; };
const spelrad = (S, x) => rad(S, x.id, `${I.spelNamn(x)}<span class="vaxer"><b>${x.namn}</b>${delvis(S, x)}</span><span class="extra svag">${x.text}</span>`, { efter: `${sparat(S, x.id)}${I.spelReglage(S, x)}` });
const paAntal = (S, L) => { const n = L.filter((x) => arPa(S, x.id)).length; return n === L.length ? `alla ${n} på` : `${n} av ${L.length} på`; };
const spellista = (S, namn, L) => `<section><h2>${namn} <span class="svag">${paAntal(S, L)}</span></h2><ul class="rader">${L.map((x) => spelrad(S, x)).join("")}</ul></section>`;
const ser = (S) => `${rubrik(S, "Vad eleverna ser")}${flikar(S, "flik", [["spel", "Spel och delar"], ["omraden", "Områden"]], "Vad eleverna ser")}
  ${S.flik === "omraden" ? I.omradenVy(S) : `<div class="spalter"><div>${spellista(S, "Elevernas meny", DELAR)}${spellista(S, "Äventyr i Plugga", SPEL.filter((x) => x.aventyr))}</div>
    <div>${spellista(S, "Övningar i Plugga", SPEL.filter((x) => !x.aventyr))}
    <section><h2>Byn</h2><ul class="rader">${rad(S, "byar", `<span class="vaxer"><b>Byar att besöka</b></span><span class="svag">${byarPa(S)} av ${KLASSER.length - 1} på</span>`)}</ul></section></div></div>
    <p class="svag livespel">Klassmatchen och de andra Live-spelen startar du under ${lank("live", "Live", "textlank")}.</p>`}`;

// --- Läxor --------------------------------------------------------------------------------
const DAG = ["Mån", "Tis", "Ons", "Tors", "Fre"];
const laxrad = (S, l) => rad(S, l.id, `<span class="datum">${DAG[l.dag]} ${l.datum}</span><span class="vaxer"><b>${l.titel}</b><span class="svag">${l.amne} · ${l.bilagor.join(", ")}</span></span><span class="extra">${l.syns ? "" : stapel(l.klara)}</span><span class="svag lage">${l.syns || `${l.klara} av 24 klara`}</span>`);
const laxorVy = (S) => `${rubrik(S, "Läxor", I.laxNya())}
    ${[...VECKOR, FORRA].map((w) => `<section><h2>${w.namn} <span class="svag">${w.spann}</span></h2><ul class="rader">${laxor(S.klass).filter((l) => l.vecka === w.nr).map((l) => laxrad(S, l)).join("")}</ul></section>`).join("")}
    <section><ul class="rader ensam">${rad(S, "aldre", `<span class="vaxer"><b>Äldre läxor</b></span><span class="svag lage">${I.ALDRE.length} läxor</span>`)}</ul></section>`;

export function rita(S) {
  const vy = { hem, elever, ser, laxor: laxorVy }[S.sida] || oritad, d = detalj(S);
  // Under 1 100 px visas en sak i taget: listan, eller detaljerna med en väg tillbaka.
  const lista = S.smalt && d ? "" : `<div class="lista" data-rull="lista">${vy(S)}</div>`;
  return `<div class="ram"><div class="mobil"><button type="button" class="ikonknapp" ${act("meny")} aria-expanded="${S.meny}" aria-controls="meny" aria-label="Meny">${ikon("menu", 24)}</button><span class="vaxer">Pluggporten</span>
      ${popup(S, "klass-mobil", `${ikon("users", 18)}<b>${S.klass}</b>${ikon("chev", 16)}`, klassRader(S), { cls: "mobilklass", namn: klassnamn(S), lista: "hoger" })}</div>
    ${meny(S)}${S.meny ? `<div class="skarm" ${act("meny")}></div>` : ""}<main class="yta sida-${S.sida} ${d && !S.smalt ? "delad" : ""}" tabindex="-1">${lista}${d}</main></div>`;
}
