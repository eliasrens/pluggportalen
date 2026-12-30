// ============================================================================
// Skiss L1 – Luftig, finslipad (#991): menyn och de fyra sidorna. Allt är rader med en
// tunn linje emellan. En rad visar bara det viktigaste, resten fälls ut (veck).
// På Vad eleverna ser syns alla spel direkt: bara inställningarna är ihopfällda.
// Data, spel och inställningar är desamma som i förslag A (../../larare-forslag/).
// ============================================================================

import { FORRA, IDAG, KLASSER, LARARE, SNABBVAL, VECKOR, inteKlara, laxor } from "../../larare-forslag/data.js";
import { GRUPPER } from "../../larare-forslag/sidor.js";
import { act, esc, flikar, ikon, klassMarken, klassRader, knapp, lank, mer, popRad, popup, profil, reglage, skiss, sok, sparat, stapel } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { DELAR, LIVESPEL, SPEL, arPa, lage, spelOmraden } from "../../larare-forslag/spel.js";
import { panel } from "./panel.js";

const VISAS = 3; // så många rader i Att göra syns innan man fäller ut resten

/** En rad som fälls ut på plats. `fore` = till vänster, `hoger` = svag text till höger, `efter` = utanför knappen. */
export function veck(S, nyckel, { titel, text = "", fore = "", hoger = "", efter = "" }, inre) {
  const oppen = S.oppna.has(nyckel);
  return `<li class="veck ${oppen ? "oppen" : ""}"><div class="veck-rad"><button type="button" class="veck-knapp" ${act("veck", nyckel)} aria-expanded="${oppen}">
    ${fore}<span class="vaxer"><b>${titel}</b>${text ? `<span class="svag">${text}</span>` : ""}</span>${hoger ? `<span class="lage svag">${hoger}</span>` : ""}${ikon("chev", 18)}</button>${efter}</div>
    ${oppen ? `<div class="veck-inre">${inre()}</div>` : ""}</li>`;
}
/** En hel del av sidan som fälls ut: rubriken är knappen. */
function del(S, nyckel, titel, hoger, inre) {
  const oppen = S.oppna.has(nyckel);
  return `<section class="del ${oppen ? "oppen" : ""}"><h2><button type="button" class="del-knapp" ${act("veck", nyckel)} aria-expanded="${oppen}"><span>${titel}</span><span class="svag">${hoger}</span>${ikon("chev", 20)}</button></h2>${oppen ? inre() : ""}</section>`;
}
const rubrik = (S, namn, knappar = "") => `<header class="huvud"><h1 tabindex="-1">${namn} <span class="rubrikklass">Klass <b>${S.klass}</b></span></h1>${knappar ? `<div class="knappar">${knappar}</div>` : ""}</header>`;

// --- Menyn ------------------------------------------------------------------------
const val = (S, s) => lank(s.id, `${ikon(s.ikon, 18)}<span class="namn">${s.namn}</span>${s.marke ? `<span class="antal"><span class="sr">, </span>${s.marke}<span class="sr"> att rätta</span></span>` : ""}`, "val", s.id === S.sida);
const klassval = (S) => popup(S, "klass", `<span class="klassval-ord">Klass</span><b>${S.klass}</b>${klassMarken(S, S.k)}${ikon("chev", 18)}`, klassRader(S), { cls: "klassval", namn: `Vald klass: ${S.klass}. Byt klass`, lista: "bred" });
const meny = (S) => `<nav class="meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="meny">
  ${sok()}<button type="button" class="sokknapp ikonknapp" ${act("meny", "sok")} aria-label="Sök">${ikon("search", 20)}</button>
  <div class="menylista">${GRUPPER.map((g) => `<div class="grupp" role="group" aria-label="${g.namn || "Start"}">${g.id === "klassen" ? klassval(S) : g.namn ? `<h2>${g.namn}</h2>` : ""}${g.sidor.map((s) => val(S, s)).join("")}</div>`).join("")}</div>
  ${profil(S, "profil", "upp")}</nav>`;

// --- Hem --------------------------------------------------------------------------
const attRad = (r, i) => `<li class="att"><span class="vaxer"><b>${r.titel}</b><span class="svag">${r.pagar ? `<span class="pagar">Pågår nu</span> · ` : ""}${r.klass} · ${r.text}</span></span>${I.attKnapp(r, i === 0)}</li>`;
const klassRad = (S, k) => veck(S, `klass:${k.id}`, {
  fore: `<span class="klassnamn">${k.id}</span>`, titel: `${k.ovat} av 24 har övat den här veckan`, hoger: `${klassMarken(S, k)}${stapel(k.ovat)}`,
}, () => `<p class="svag">Jobbar med ${I.jobbarMed(k)}.</p><div class="knappar">${knapp("Elever", "tillklass", `${k.id}|elever`)}${knapp("Vad eleverna ser", "tillklass", `${k.id}|ser`)}${knapp("Läxor", "tillklass", `${k.id}|laxor`)}${knapp("Dölj på Hem", "doljklass", k.id, { cls: "tyst" })}</div>`);
const hem = (S) => {
  const alla = I.attGora(S), fler = alla.length - VISAS;
  return `<header class="huvud"><div><h1 tabindex="-1">Hej ${LARARE.namn.split(" ")[0]}!</h1><p class="ingress">${IDAG}</p></div></header>
  <div class="snabbval" role="group" aria-label="Snabbval">${SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon })).join("")}</div>
  <section><h2>Att göra</h2><ul class="rader">${(S.allaAtt ? alla : alla.slice(0, VISAS)).map(attRad).join("")}</ul>
    ${fler > 0 ? `<button type="button" class="visafler" ${act("allaatt")} aria-expanded="${S.allaAtt}">${S.allaAtt ? "Visa färre" : `Visa ${fler} till`}${ikon("chev", 18)}</button>` : ""}</section>
  <section><h2>Klasserna</h2><ul class="rader">${I.synliga(S).map((k) => klassRad(S, k)).join("")}</ul>${I.doldaRad(S)}</section>`;
};

// --- Elever -------------------------------------------------------------------------
const namnknapp = (S, e) => `<button type="button" class="elevnamn" ${act("elev", e.id)} aria-expanded="${S.elev === e.id}">${esc(e.namn)}</button>${I.harMatchdagen(S, e) ? `<span class="tagg">Matchdagen</span>` : ""}`;
const namnlista = (S, E) => `<ul class="namnlista" style="--rader:${Math.ceil(E.length / 2)}">${E.map((e) => `<li class="${S.elev === e.id ? "vald" : ""}">${I.elevKryss(S, e)}<span class="vaxer">${namnknapp(S, e)}</span>${S.valjer ? "" : I.elevMeny(S, e)}</li>`).join("")}</ul>`;
const tabell = (S, E) => `<table class="tabell"><thead><tr>${S.valjer ? `<th><span class="sr">Välj</span></th>` : ""}<th>Namn</th><th class="anv">Användarnamn</th><th>Lösenord</th><th class="mynt">Mynt</th></tr></thead>
  <tbody>${E.map((e) => `<tr class="${S.elev === e.id ? "vald" : ""}">${S.valjer ? `<td>${I.elevKryss(S, e)}</td>` : ""}<td>${namnknapp(S, e)}</td><td class="anv svag">${e.anv}</td><td>${I.losen(S, e)}</td><td class="mynt">${I.mynt(S, e)}</td></tr>`).join("")}</tbody></table>`;
const elever = (S) => {
  const E = I.elevLista(S);
  const verktyg = S.valjer ? I.elevVerktyg(S) : `<div class="verktyg"><label class="filter">${ikon("search", 18)}<input id="filter" type="text" autocomplete="off" value="${esc(S.filter)}" placeholder="Sök elev i ${S.klass}" aria-label="Sök elev i ${S.klass}" /></label>
    ${knapp(S.tabell ? "Visa bara namn" : "Visa inloggning och mynt", "tabell")}${knapp("Välj flera", "valjer")}${mer(S, "helaklassen", `Fler val för hela ${S.klass}`, popRad("Skriv ut inloggningskort", { ik: "printer" }) + popRad("Anpassa hela klassen", { ik: "users" }) + popRad("Ge klassen mynt", { ik: "plus" }))}</div>`;
  return `${rubrik(S, "Elever", skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" }))}${verktyg}
    ${E.length ? (S.tabell ? tabell : namnlista)(S, E) : `<p class="svag">Ingen elev i ${S.klass} heter så.</p>`}`;
};

// --- Vad eleverna ser ------------------------------------------------------------------
/** Raden säger bara det som avviker. Reglaget visar redan på och av. */
const undantag = (S, x) => {
  if (!x.spel) return "";
  if (!spelOmraden(S.klass, x).length) return "Inga områden";
  const t = lage(S, x);
  return t.includes(" av ") ? t : "";
};
const spelrad = (S, x) => veck(S, `spel:${x.id}`, {
  fore: I.spelNamn(x), titel: x.namn, hoger: undantag(S, x), efter: `${sparat(S, x.id)}${I.spelReglage(S, x)}`,
}, () => `<p class="svag">${x.text}.</p>${I.spelInst(S, x.id)}`);
const spellista = (S, L) => `<ul class="rader spel">${L.map((x) => spelrad(S, x)).join("")}</ul>`;
const antalPa = (n, av) => (n === av ? `alla ${n} på` : `${n} av ${av} på`);
const paAntal = (S, L) => antalPa(L.filter((x) => arPa(S, x.id)).length, L.length);
const oppenDel = (titel, hoger, inre) => `<section><h2>${titel} <span class="svag">${hoger}</span></h2>${inre}</section>`;
const byrad = (S, k) => {
  const n = `${S.klass}/by${k.id}`;
  return `<li class="falt pa-rad"><span>Byn i ${k.id}</span>${sparat(S, n)}${reglage(S.val[n] ?? true, "val", `${n}|1`, `Byn i ${k.id}`)}</li>`;
};
const ser = (S) => {
  const byar = KLASSER.filter((k) => k.id !== S.klass), ovn = SPEL.filter((x) => !x.aventyr), av = SPEL.filter((x) => x.aventyr);
  return `${rubrik(S, "Vad eleverna ser")}${flikar(S, "flik", [["spel", "Spel och delar"], ["omraden", "Områden"]], "Vad eleverna ser")}
  ${S.flik === "omraden" ? I.omradenVy(S) : `${oppenDel("Elevernas meny", paAntal(S, DELAR), spellista(S, DELAR))}
    <div class="spalter">${oppenDel("Övningar i Plugga", paAntal(S, ovn), spellista(S, ovn))}
      <div>${oppenDel("Äventyr i Plugga", paAntal(S, av), spellista(S, av))}
      ${oppenDel("Byar att besöka", antalPa(byar.filter((k) => S.val[`${S.klass}/by${k.id}`] ?? true).length, byar.length), `<ul class="rader">${byar.map((k) => byrad(S, k)).join("")}</ul>`)}</div></div>
    <p class="svag livespel">${LIVESPEL.slice(0, -1).join(", ")} och ${LIVESPEL.at(-1)} startar du under ${lank("live", "Live", "textlank")}.</p>`}`;
};

// --- Läxor --------------------------------------------------------------------------------
const DAG = ["Mån", "Tis", "Ons", "Tors", "Fre"];
const laxrad = (S, l) => veck(S, `laxa:${l.id}`, {
  fore: `<span class="datum">${DAG[l.dag]} <span class="svag">${l.datum}</span></span>`, titel: l.titel, text: `${l.amne} · ${l.bilagor.join(", ")}`,
  hoger: l.syns || `${l.klara} av 24 klara`,
}, () => `<p>${l.syns ? `Eleverna ser läxan från ${l.syns.replace("Syns från ", "")}.` : l.klara === 24 ? "Alla är klara." : `<span class="svag">Inte klara än:</span> ${inteKlara(S.klass, l).join(", ")}`}</p>
  <div class="knappar">${I.laxKnappar(l)}${["Kopiera till annan klass", "Arkivera"].map((t) => skiss(t, { v: `${t}: ${l.titel}` })).join("")}${skiss("Radera", { v: `Radera: ${l.titel}`, cls: "fara" })}</div>`);
const laxorVy = (S) => {
  const L = laxor(S.klass), v = (nr) => `<ul class="rader">${L.filter((l) => l.vecka === nr).map((l) => laxrad(S, l)).join("")}</ul>`;
  return `${rubrik(S, "Läxor", I.laxNya())}
    ${VECKOR.map((w) => `<section><h2>${w.namn} <span class="svag">${w.spann}</span></h2>${v(w.nr)}</section>`).join("")}
    <div class="delar">${del(S, "del:forra", FORRA.namn, FORRA.spann, () => v(FORRA.nr))}
    ${del(S, "del:aldre", "Äldre läxor", `${I.ALDRE.length} läxor`, () => `<ul class="rader aldre">${I.ALDRE.map((t) => `<li><span>${t}</span><span class="svag">december</span></li>`).join("")}</ul>`)}</div>`;
};

export function rita(S) {
  const p = panel(S);
  return `<div class="ram ${p ? "medpanel" : ""}"><div class="mobil"><button type="button" class="ikonknapp" ${act("meny")} aria-expanded="${S.meny}" aria-controls="meny" aria-label="Meny">${ikon("menu", 24)}</button><b>Pluggporten</b><span class="vaxer"></span>${popup(S, "mobilklass", `<span class="klassval-ord">Klass</span><b>${S.klass}</b>${ikon("chev", 18)}`, klassRader(S), { cls: "mobilklass", namn: `Vald klass: ${S.klass}. Byt klass`, lista: "hoger" })}</div>
    ${meny(S)}${S.meny ? `<div class="skarm" ${act("meny")}></div>` : ""}<main class="yta sida-${S.sida}" tabindex="-1">${{ hem, elever, ser, laxor: laxorVy }[S.sida](S)}</main>${p}</div>`;
}
