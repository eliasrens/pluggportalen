// ============================================================================
// Skiss L3 – Luftig med en sak i taget (#1001): menyn och sidorna.
// Utseendet är A1:s. Skillnaden är hur man arbetar: en menygrupp, en del av
// sidan och en rad är öppen åt gången. Det som är stängt har kvar sitt namn och
// en ledtråd om vad som finns där. Data och spel kommer från ../../larare-forslag/.
// ============================================================================

import { FORRA, IDAG, KLASSER, LARARE, SNABBVAL, VECKOR, inteKlara, klass, laxor } from "../../larare-forslag/data.js";
import { GRUPPER, sida } from "../../larare-forslag/sidor.js";
import { act, esc, fokusPa, ikon, klassMarken, klassRader, knapp, lank, popRad, popup, profil, reglage, skiss, sok, sparat, stapel } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { DELAR, LIVESPEL, SPEL, arPa, lage } from "../../larare-forslag/spel.js";
import { panel } from "./panel.js";

/** En rad som fälls ut på plats. `fore` = till vänster, `hoger` = svag text till höger, `efter` = utanför knappen. */
export function veck(S, nyckel, { titel, text = "", fore = "", hoger = "", efter = "" }, inre) {
  const oppen = S.oppna.has(nyckel);
  return `<li class="veck ${oppen ? "oppen" : ""}"><div class="veck-rad"><button type="button" class="veck-knapp" ${act("veck", nyckel)} aria-expanded="${oppen}">
    ${fore}<span class="vaxer"><b>${titel}</b>${text ? `<span class="svag">${text}</span>` : ""}</span>${hoger ? `<span class="lage svag">${hoger}</span>` : ""}${ikon("chev", 18)}</button>${efter}</div>
    ${oppen ? `<div class="veck-inre">${inre()}</div>` : ""}</li>`;
}
/** En hel del av sidan som fälls ut: rubriken är knappen. `ledtrad` säger vad som finns där medan delen är stängd. */
function del(S, nyckel, titel, ledtrad, inre) {
  const oppen = S.oppna.has(nyckel);
  return `<section class="del ${oppen ? "oppen" : ""}"><h2><button type="button" class="del-knapp" ${act("veck", nyckel)} aria-expanded="${oppen}"><span class="del-ord"><span class="del-namn">${titel}</span> <span class="svag">${ledtrad}</span></span>${ikon("chev", 20)}</button></h2>${oppen ? `<div class="del-inre">${inre()}</div>` : ""}</section>`;
}
/** Klassen står liten bredvid rubriken, med ikon. Rubriken är sidans namn. */
const rubrik = (S, namn, knappar = "", iKlass = true) => `<header class="huvud"><h1 tabindex="-1">${namn}${iKlass ? ` <span class="iklass">${ikon("users", 16)}${S.klass}</span>` : ""}</h1>${knappar ? `<div class="knappar">${knappar}</div>` : ""}</header>`;
const och = (L) => (L.length < 2 ? L.join("") : `${L.slice(0, -1).join(", ")} och ${L.at(-1)}`);

// --- Menyn ------------------------------------------------------------------------
const marke = (n) => (n ? `<span class="antal">${n} att rätta</span>` : "");
const val = (S, s) => lank(s.id, `${ikon(s.ikon, 18)}<span class="namn">${s.namn}</span>${marke(s.marke)}`, "val", s.id === S.sida);
/** Rubriken är en knapp. Är gruppen stängd står det som väntar i den kvar på rubriken. */
function grupp(S, g) {
  if (!g.namn) return `<div class="grupp">${g.sidor.map((s) => val(S, s)).join("")}</div>`;
  const oppen = S.grupp === g.id, har = g.sidor.some((s) => s.id === S.sida);
  return `<div class="grupp ${oppen ? "oppen" : ""} ${har ? "har" : ""}"><h2><button type="button" class="gruppknapp" ${act("grupp", g.id)} aria-expanded="${oppen}"><span class="namn">${g.namn}${har && !oppen ? `<span class="sr">, du är här</span>` : ""}</span>${oppen ? "" : marke(g.sidor.reduce((n, s) => n + (s.marke || 0), 0))}${ikon("chev", 16)}</button></h2>
    ${oppen ? `<div class="gruppsidor" role="group" aria-label="${g.namn}">${g.sidor.map((s) => val(S, s)).join("")}</div>` : ""}</div>`;
}
const klassnamn = (S) => `Vald klass: ${S.klass}${fokusPa(S, S.klass) ? ", fokusläget är på" : ""}${S.k.schema ? ", veckoschemat är på" : ""}. Byt klass`;
/** Klassraden ligger utanför grupperna, så att vald klass alltid syns. Samma textstorlek som menyns rader. */
const klassval = (S) => popup(S, "klass", `${ikon("users", 18)}<span class="klassval-ord">Klass</span><b>${S.klass}</b>${klassMarken(S, S.k)}<span class="byt">Byt</span>${ikon("chev", 16)}`, klassRader(S), { cls: "klassval", namn: klassnamn(S), lista: "bred" });
const meny = (S) => `<nav class="meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="meny">
  ${sok()}<button type="button" class="sokknapp ikonknapp" ${act("meny", "sok")} aria-label="Sök">${ikon("search", 20)}</button>
  ${klassval(S)}<div class="menylista">${GRUPPER.map((g) => grupp(S, g)).join("")}</div>
  ${profil(S, "profil", "upp")}</nav>`;

// --- Hem: en sak överst, resten i namngivna delar ------------------------------------
const attRad = (r) => `<li class="att"><span class="vaxer"><b>${r.titel}</b><span class="svag">${r.klass} · ${r.text}</span></span>${I.attKnapp(r)}</li>`;
const attLista = (L) => `<ul class="rader">${L.map(attRad).join("")}</ul>`;
const PAGAR = { oppet: "prov", fokus: "fokusläge", live: "Live" };
const merOrd = (L) => och([...new Set(L.map((r) => (r.typ === "inaktiva" ? "elever som inte har övat" : `${r.titel} i ${r.klass}`)))]);
const klassRad = (S, k) => veck(S, `klass:${k.id}`, {
  fore: `<b class="klassnamn">${k.id}</b>`, titel: `${k.ovat} av 24 har övat den här veckan`, hoger: `${klassMarken(S, k)}${stapel(k.ovat)}`,
}, () => `<p class="svag">Jobbar med ${I.jobbarMed(k)}.</p><div class="knappar">${knapp("Elever", "tillklass", `${k.id}|elever`)}${knapp("Vad eleverna ser", "tillklass", `${k.id}|ser`)}${knapp("Läxor", "tillklass", `${k.id}|laxor`)}${knapp("Dölj på Hem", "doljklass", k.id, { cls: "tyst" })}</div>`);
const hem = (S) => {
  const alla = I.attGora(S), forst = alla.find((r) => !r.pagar) || alla[0], rest = alla.filter((r) => r !== forst);
  const pagar = rest.filter((r) => r.pagar), mer = rest.filter((r) => !r.pagar);
  return `<header class="huvud"><div><h1 tabindex="-1">Hej ${LARARE.namn.split(" ")[0]}!</h1><p class="ingress">${IDAG}</p></div></header>
  <section class="forst"><div class="vaxer"><h2>Viktigast nu</h2>${forst ? `<p class="forst-titel">${forst.titel}</p><p class="ingress">${forst.klass} · ${forst.text}</p>` : `<p class="forst-titel">Inget väntar på dig</p>`}</div>${forst ? I.attKnapp(forst, true) : ""}</section>
  <div class="delar">
    ${pagar.length ? del(S, "del:pagar", `Pågår nu <span class="antal">${pagar.length}</span>`, och(pagar.map((r) => `${PAGAR[r.typ]} i ${r.klass}`)), () => attLista(pagar)) : ""}
    ${mer.length ? del(S, "del:mer", `Mer att göra <span class="antal">${mer.length}</span>`, merOrd(mer), () => attLista(mer)) : ""}
    ${del(S, "del:nytt", "Starta något nytt", "läxa, Live, fråga, prov eller fokusläge", () => `<div class="knappar">${SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon })).join("")}</div>`)}
    ${del(S, "del:klasser", "Klasserna", `så har de övat den här veckan${S.doldaKlasser.size ? ` · ${S.doldaKlasser.size} dolda` : ""}`, () => `<ul class="rader">${I.synliga(S).map((k) => klassRad(S, k)).join("")}</ul>${I.doldaRad(S)}`)}</div>`;
};

// --- Elever: listan är bara namn. Allt om en elev står i panelen -----------------------
const namnknapp = (S, e) => `<button type="button" class="elevnamn" ${act("elev", e.id)} aria-expanded="${S.elev === e.id}">${esc(e.namn)}</button>${I.harMatchdagen(S, e) ? `<span class="tagg">Matchdagen</span>` : ""}`;
const namnlista = (S, E) => `<ul class="namnlista" style="--rader:${Math.ceil(E.length / 2)}">${E.map((e) => `<li class="${S.elev === e.id ? "vald" : ""}">${I.elevKryss(S, e)}<span class="vaxer">${namnknapp(S, e)}</span></li>`).join("")}</ul>`;
const tabell = (S, E) => `<table class="tabell"><thead><tr>${S.valjer ? `<th><span class="sr">Välj</span></th>` : ""}<th>Namn</th><th class="anv">Användarnamn</th><th>Lösenord</th><th class="mynt">Mynt</th></tr></thead>
  <tbody>${E.map((e) => `<tr class="${S.elev === e.id ? "vald" : ""}">${S.valjer ? `<td>${I.elevKryss(S, e)}</td>` : ""}<td>${namnknapp(S, e)}</td><td class="anv svag">${e.anv}</td><td>${I.losen(S, e)}</td><td class="mynt">${I.mynt(S, e)}</td></tr>`).join("")}</tbody></table>`;
const helaKlassen = (S) => popup(S, "helaklassen", `<span>Hela klassen</span>${ikon("chev", 16)}`,
  popRad(S.tabell ? "Visa bara namn" : "Visa inloggning och mynt", { a: "tabell", v: "", ik: "key" }) + popRad("Välj flera elever", { a: "valjer", v: "", ik: "check" })
  + popRad("Skriv ut inloggningskort", { ik: "printer" }) + popRad("Anpassa hela klassen", { ik: "users" }) + popRad("Ge klassen mynt", { ik: "plus" }), { cls: "knapp", lista: "hoger" });
const elever = (S) => {
  const E = I.elevLista(S);
  const verktyg = S.valjer ? I.elevVerktyg(S) : `<div class="verktyg"><label class="filter">${ikon("search", 18)}<input id="filter" type="text" autocomplete="off" value="${esc(S.filter)}" placeholder="Sök elev i ${S.klass}" aria-label="Sök elev i ${S.klass}" /></label>${helaKlassen(S)}</div>`;
  return `${rubrik(S, "Elever", skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" }))}${verktyg}
    ${E.length ? (S.tabell ? tabell : namnlista)(S, E) : `<p class="svag">Ingen elev i ${S.klass} heter så.</p>`}`;
};

// --- Vad eleverna ser: fem delar i stället för flikar med delar i ------------------------
const spelrad = (S, x) => veck(S, `spel:${x.id}`, {
  fore: I.spelNamn(x), titel: x.namn, hoger: lage(S, x), efter: `${sparat(S, x.id)}${I.spelReglage(S, x)}`,
}, () => `<p class="svag">${x.text}.</p>${I.spelInst(S, x.id)}`);
const spellista = (S, L) => `<ul class="rader spel">${L.map((x) => spelrad(S, x)).join("")}</ul>`;
const paAntal = (S, L) => { const n = L.filter((x) => arPa(S, x.id)).length; return n === L.length ? `alla ${n} på` : `${n} av ${L.length} på`; };
const byrad = (S, k) => {
  const n = `${S.klass}/by${k.id}`;
  return `<li class="falt pa-rad"><span>Byn i ${k.id}</span>${sparat(S, n)}${reglage(S.val[n] ?? true, "val", `${n}|1`, `Byn i ${k.id}`)}</li>`;
};
const ser = (S) => {
  const byar = KLASSER.filter((k) => k.id !== S.klass), ovn = SPEL.filter((x) => !x.aventyr), av = SPEL.filter((x) => x.aventyr), omr = klass(S.klass).omraden.length;
  return `${rubrik(S, "Vad eleverna ser")}<div class="delar">
    ${del(S, "del:meny", "Elevernas meny", paAntal(S, DELAR), () => spellista(S, DELAR))}
    ${del(S, "del:omraden", "Områden", S.utkast ? `<span class="pagar">ändringar som inte är sparade</span>` : omr ? `${omr} valda` : "alla syns", () => I.omradenVy(S))}
    ${del(S, "del:ovningar", "Övningar i Plugga", paAntal(S, ovn), () => spellista(S, ovn))}
    ${del(S, "del:aventyr", "Äventyr i Plugga", paAntal(S, av), () => spellista(S, av))}
    ${del(S, "del:byar", "Byar att besöka", `${byar.filter((k) => S.val[`${S.klass}/by${k.id}`] ?? true).length} av ${byar.length} på`, () => `<ul class="rader">${byar.map((k) => byrad(S, k)).join("")}</ul>`)}</div>
    <p class="svag livespel">${och(LIVESPEL)} startar du under ${lank("live", "Live", "textlank")}.</p>`;
};

// --- Läxor: veckan som är nu, med läxan som är närmast ------------------------------------
const DAG = ["Mån", "Tis", "Ons", "Tors", "Fre"];
const laxrad = (S, l) => veck(S, `laxa:${l.id}`, {
  fore: `<span class="datum">${DAG[l.dag]} <span class="svag">${l.datum}</span></span>`, titel: l.titel, text: `${l.amne} · ${l.bilagor.join(", ")}`,
  hoger: l.syns || `${l.klara} av 24 klara`,
}, () => `<p>${l.syns ? `Eleverna ser läxan från ${l.syns.replace("Syns från ", "")}.` : l.klara === 24 ? "Alla är klara." : `<span class="svag">Inte klara än:</span> ${inteKlara(S.klass, l).join(", ")}`}</p>
  <div class="knappar">${I.laxKnappar(l)}${["Kopiera till annan klass", "Arkivera"].map((t) => skiss(t, { v: `${t}: ${l.titel}` })).join("")}${skiss("Radera", { v: `Radera: ${l.titel}`, cls: "fara" })}</div>`);
const laxorVy = (S) => {
  const vecka = (w) => {
    const L = laxor(S.klass).filter((l) => l.vecka === w.nr);
    return del(S, `del:v${w.nr}`, w.namn, `${w.spann} · ${L.length} läxor`, () => `<ul class="rader">${L.map((l) => laxrad(S, l)).join("")}</ul>`);
  };
  return `${rubrik(S, "Läxor", I.laxNya())}<div class="delar">${[...VECKOR, FORRA].map(vecka).join("")}
    ${del(S, "del:aldre", "Äldre läxor", `${I.ALDRE.length} läxor`, () => `<ul class="rader aldre">${I.ALDRE.map((t) => `<li><span>${t}</span><span class="svag">december</span></li>`).join("")}</ul>`)}</div>`;
};

/** Sidorna som inte är ritade säger vad som hamnar där, så att menyns ordning går att bedöma. */
const oritad = (S) => {
  const s = sida(S.sida);
  return `${rubrik(S, s.namn, "", ["klassen", "undervisning"].includes(s.grupp))}<section><p class="svag">Den här sidan är inte ritad i skissen. Här hamnar:</p><ul class="rader hamnar">${s.har.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></section>`;
};

export function rita(S) {
  const p = panel(S);
  return `<div class="ram ${p ? "medpanel" : ""}"><div class="mobil"><button type="button" class="ikonknapp" ${act("meny")} aria-expanded="${S.meny}" aria-controls="meny" aria-label="Meny">${ikon("menu", 24)}</button><span class="vaxer">Pluggporten</span>
      ${popup(S, "klass-mobil", `${ikon("users", 18)}<b>${S.klass}</b>${ikon("chev", 16)}`, klassRader(S), { cls: "mobilklass", namn: klassnamn(S), lista: "hoger" })}</div>
    ${meny(S)}${S.meny ? `<div class="skarm" ${act("meny")}></div>` : ""}<main class="yta sida-${S.sida}" tabindex="-1">${({ hem, elever, ser, laxor: laxorVy }[S.sida] || oritad)(S)}</main>${p}</div>`;
}
