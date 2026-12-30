// ============================================================================
// Variant A2 – Kompakt (#988). Samma stomme på alla sidor: en tät lista till
// vänster och detaljer till höger, så att sidan aldrig behöver rulla. På smala
// skärmar (S.inne) fälls detaljerna ut under raden i stället.
// ============================================================================

import { DAGAR, ELEVER, FORRA, IDAG, LARARE, SNABBVAL, VECKOR, inteKlara, klass, laxor } from "../../larare-forslag/data.js";
import { GRUPPER } from "../../larare-forslag/sidor.js";
import { act, esc, flikar, fokusPa, ikon, klassMarken, klassRader, knapp, lank, oritad, popup, profil, skiss, sok, sparat, stapel } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { DELAR, LIVESPEL, SPEL, hittaSpel, lage } from "../../larare-forslag/spel.js";

// --- Stommen -------------------------------------------------------------------
const meny = (S) => `<nav class="meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="meny">
  <div class="menylista" data-rull="meny">${GRUPPER.map((g) => `<div class="grupp" role="group" aria-label="${g.namn || "Start"}">${g.namn ? `<h2>${g.namn}</h2>` : ""}
    ${g.id === "klassen" ? popup(S, "klass", `<b>${S.klass}</b><span class="svag elevantal">24 elever</span>${klassMarken(S, S.k)}${ikon("chev", 16)}`, klassRader(S), { cls: "klassval", namn: `Vald klass: ${S.klass}. Byt klass`, lista: "bred" }) : ""}
    ${g.sidor.map((s) => lank(s.id, `${ikon(s.ikon, 16)}<span class="namn">${s.namn}</span>${s.marke ? `<span class="antal"><span class="sr">, </span>${s.marke}<span class="sr"> att rätta</span></span>` : ""}`, "menyval", s.id === S.sida)).join("")}</div>`).join("")}</div>
  ${profil(S, "profil", "upp")}</nav>`;

const topp = (S) => `<div class="topp"><button type="button" class="hoppa knapp" ${act("hoppa")}>Till innehållet</button>
  <button type="button" class="ikonknapp menyknapp" ${act("meny")} aria-expanded="${S.meny}" aria-controls="meny" aria-label="Meny">${ikon("menu", 22)}</button>
  <span class="logga">${ikon("school", 20)}<b>Pluggporten</b></span>${sok()}<span class="klasstagg toppklass">${S.klass}</span></div>`;

const huvud = (rubrik, svag, mitt = "", hoger = "") => `<header class="sidhuvud"><h1>${rubrik}${svag ? ` <span class="svag">${svag}</span>` : ""}</h1>${mitt}${hoger ? `<div class="knappar hoger">${hoger}</div>` : ""}</header>`;

/** Listan till vänster och detaljerna till höger. `nyckel` håller isär rullningen när valet byts. */
const dela = (S, cls, listor, detalj, nyckel) => `<div class="dela ${cls}">${listor}${S.inne || !detalj ? "" : `<div class="detalj" role="region" aria-label="Detaljer" data-rull="detalj-${esc(nyckel)}">${detalj}</div>`}</div>`;

/** En rad i en lista. Valet visas till höger, eller under raden på smala skärmar. */
const rad = (S, { a, id, vald, inre, efter = "", cls = "", detalj }) => `<li class="post ${vald ? "vald" : ""}"><div class="rad ${cls}">
  <button type="button" class="radknapp" ${act(a, id)} ${S.inne ? `aria-expanded="${vald}"` : vald ? 'aria-current="true"' : ""}>${inre}</button>${efter}</div>${vald && S.inne ? `<div class="inne">${detalj()}</div>` : ""}</li>`;

const rubrik = (text, cls = "") => `<h2 id="detalj-h" class="${cls}" tabindex="-1">${text}</h2>`;
const fakta = (rader) => `<dl class="fakta">${rader.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>`;

// --- Hem --------------------------------------------------------------------------
/** Det valda på Hem: en rad i Att göra eller en klass ("k:4A"). Försvinner raden väljs den första. */
const hemVal = (S) => {
  const alla = [...I.attGora(S).map((r) => r.id), ...I.synliga(S).map((k) => `k:${k.id}`)];
  return alla.includes(S.hem) ? S.hem : S.inne ? null : alla[0];
};
const klassFakta = (S, k) => `${fakta([
  ["Övat den här veckan", `<b>${k.ovat} av 24</b>${stapel(k.ovat)}`],
  ["Jobbar med", I.jobbarMed(k)],
  ["Fokusläge", fokusPa(S, k.id) ? `${k.fokus.mal} till ${k.fokus.till}` : "Av"],
  ["Veckoschema", k.schema ? "På" : "Av"],
])}<div class="knappar">${[["hur", "Hur går det?", "chart"], ["elever", "Elever", "users"], ["ser", "Vad eleverna ser", "eye"], ["laxor", "Läxor", "bag"]].map(([s, namn, ik]) =>
  knapp(namn, "tillsida", `${k.id}|${s}`, { ik, attr: `aria-label="${namn}, ${k.id}"` })).join("")}</div>`;
const namnen = (r) => r.text.split(/, | och /).map((n) => ELEVER[r.klass].find((e) => e.namn.split(" ")[0] === n)).filter(Boolean);

function hemDetalj(S, val) {
  if (!val) return `<p class="svag">Alla klasser är dolda på Hem.</p>`;
  if (val.startsWith("k:")) {
    const k = klass(val.slice(2)), rader = I.attGora(S).filter((r) => r.klass === k.id);
    return `<header>${rubrik(`${k.id} <span class="svag">24 elever</span>`)}</header>${klassFakta(S, k)}
      <section><h3>Att göra i ${k.id}</h3>${rader.length ? `<ul class="smalista">${rader.map((r) => `<li><span class="vaxer"><b>${r.titel}</b><span class="svag">${r.text}</span></span>${I.attKnapp(r)}</li>`).join("")}</ul>` : `<p class="svag">Inget just nu.</p>`}</section>`;
  }
  const r = I.attGora(S).find((x) => x.id === val);
  return `<header>${rubrik(r.titel)}<span class="klasstagg">${r.klass}</span></header>${r.typ === "inaktiva"
    ? `<ul class="smalista">${namnen(r).map((e) => `<li><b class="vaxer">${e.namn}</b>${knapp("Öppna", "tillelev", `${r.klass}|${e.id}`, { attr: `aria-label="Öppna ${e.namn}"` })}</li>`).join("")}</ul>`
    : `<p class="svag">${r.text}</p><div class="knappar">${I.attKnapp(r, true)}</div>`}
    <section><h3>Klassen ${r.klass}</h3>${klassFakta(S, klass(r.klass))}</section>`;
}
const hem = (S) => {
  const val = hemVal(S), detalj = () => hemDetalj(S, val), gora = I.attGora(S);
  return huvud(`Hej ${LARARE.namn.split(" ")[0]}!`, IDAG, "", SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon })).join(""))
    + dela(S, "tva", `<div class="lista" data-rull="lista"><section><h2 class="remsa">Att göra <span class="svag">${gora.length}</span></h2><ul>${gora.map((r) => rad(S, {
      a: "hem", id: r.id, vald: val === r.id, cls: "hemrad", detalj, efter: `<span class="klasstagg">${r.klass}</span>${I.attKnapp(r)}`,
      inre: `<span class="lage-ik ${r.pagar ? "pagar" : ""}">${ikon(r.ikon, 16)}</span><b>${r.titel}</b><span class="svag kapa">${r.text}</span>`,
    })).join("")}</ul></section>
    <section><h2 class="remsa">Klasserna <span class="svag">övat den här veckan</span></h2><ul>${I.synliga(S).map((k) => rad(S, {
      a: "hem", id: `k:${k.id}`, vald: val === `k:${k.id}`, cls: "klassrad", detalj, efter: I.klassMeny(S, k),
      inre: `<b>${k.id}</b>${stapel(k.ovat)}<span class="tal">${k.ovat} av 24</span><span class="marken">${klassMarken(S, k)}</span><span class="svag kapa">${I.jobbarMed(k)}</span>`,
    })).join("")}</ul>${I.doldaRad(S)}</section></div>`, detalj(), val);
};

// --- Elever -------------------------------------------------------------------------
const elever = (S) => `${huvud("Elever", S.klass, I.elevVerktyg(S), skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" }))}
  <div class="dela ${S.elev ? "elevdela" : "en"}"><div class="lista" data-rull="lista"><table class="tabell"><thead><tr>${S.valjer ? `<th class="valj"><span class="sr">Välj</span></th>` : ""}<th>Namn</th><th class="anv">Användarnamn</th><th>Lösenord</th><th class="mynt">Mynt</th><th class="sist"><span class="sr">Fler val</span></th></tr></thead>
  <tbody>${I.elevLista(S).map((e) => `<tr class="${S.elev === e.id ? "vald" : ""}" data-radelev="${e.id}">${S.valjer ? `<td class="valj">${I.elevKryss(S, e)}</td>` : ""}
    <td><button type="button" class="elevnamn" ${act("elev", e.id)} aria-expanded="${S.elev === e.id}">${e.namn}</button>${I.harMatchdagen(S, e) ? `<span class="tagg">Matchdagen</span>` : ""}</td>
    <td class="anv svag">${e.anv}</td><td>${I.losen(S, e)}</td><td class="mynt">${I.mynt(S, e)}</td><td class="sist">${I.elevMeny(S, e)}</td></tr>`).join("")}</tbody></table>
    ${I.elevLista(S).length ? "" : `<p class="svag tomt">Ingen elev i ${S.klass} heter så.</p>`}</div>
    ${S.elev ? `<div class="detalj" data-rull="detalj-${S.elev}">${I.elevPanel(S)}</div>` : ""}</div>`;

// --- Vad eleverna ser ------------------------------------------------------------------
const spelDetalj = (S, x) => `<header>${rubrik(`${I.spelNamn(x)}${x.namn}`)}${S.inne ? "" : sparat(S, x.id)}</header><p class="svag">${x.text}</p>${I.spelInst(S, x.id)}`;
const ser = (S) => {
  const val = S.spel || (S.inne ? null : "schack"), detalj = () => spelDetalj(S, hittaSpel(val));
  const lista = (L) => `<ul>${L.map((x) => rad(S, { a: "spel", id: x.id, vald: val === x.id, cls: "spelrad", detalj, efter: (S.inne ? sparat(S, x.id) : "") + I.spelReglage(S, x),
    inre: `${I.spelNamn(x)}<b>${x.namn}</b><span class="svag kapa text">${x.text}</span><span class="svag lage">${lage(S, x)}</span>` })).join("")}</ul>`;
  const flik = flikar(S, "flik", [["spel", "Spel och delar"], ["omraden", "Områden"]], "Vad eleverna ser");
  if (S.flik === "omraden") return `${huvud("Vad eleverna ser", S.klass, flik)}<div class="dela en"><div class="lista omrlista" data-rull="omraden">${I.omradenVy(S)}</div></div>`;
  return huvud("Vad eleverna ser", S.klass, flik) + dela(S, "tre", `<section class="lista" data-rull="delar"><h2 class="remsa">Delar i elevernas meny</h2>${lista(DELAR)}
    <div class="under">${I.byar(S)}<p class="svag">${LIVESPEL.join(", ")} startar du under ${lank("live", "Live", "textlank")}.</p></div></section>
    <section class="lista" data-rull="spel"><h2 class="remsa">Spel i Plugga</h2>${lista(SPEL)}</section>`, val && !S.inne ? detalj() : "", val);
};

// --- Läxor --------------------------------------------------------------------------------
function laxDetalj(S, l) {
  const kvar = l.syns ? [] : inteKlara(S.klass, l);
  return `<header>${rubrik(l.titel)}</header>${fakta([
    ["Ämne", l.amne], ["Klar till", `${DAGAR[l.dag].toLowerCase()} ${l.datum}`], ["Bilagor", l.bilagor.join(", ")],
    ["Klara", l.syns ? `${l.syns}` : `<b>${l.klara} av 24</b>${stapel(l.klara)}`]])}
    <div class="knappar">${I.laxKnappar(l)}${["Kopiera till annan klass", "Arkivera"].map((t) => skiss(t, { v: `${t}: ${l.titel}` })).join("")}${skiss("Radera", { v: `Radera: ${l.titel}`, cls: "fara" })}</div>
    ${l.syns ? "" : `<section><h3>Inte klara än${kvar.length ? ` <span class="svag">${kvar.length}</span>` : ""}</h3>${kvar.length ? `<ul class="namnlista">${kvar.map((n) => `<li>${n}</li>`).join("")}</ul>` : `<p class="svag">Alla är klara.</p>`}</section>`}`;
}
const laxorVy = (S) => {
  const L = laxor(S.klass), l = L.find((x) => x.id === S.laxa) || (S.inne ? null : L[0]), detalj = () => laxDetalj(S, l);
  const vecka = (w) => `<section><h2 class="remsa">${w.namn} <span class="svag">${w.spann}</span></h2><ul>${L.filter((x) => x.vecka === w.nr).map((x) => rad(S, {
    a: "laxa", id: x.id, vald: x === l, cls: "laxrad", detalj,
    inre: `<span class="svag tal dag">${DAGAR[x.dag].slice(0, 3).toLowerCase()} ${x.datum}</span><b>${x.titel}</b><span class="svag kapa amne">${x.amne} · ${x.bilagor.join(", ")}</span>${x.syns ? `<span class="svag syns">${x.syns}</span>` : `${stapel(x.klara)}<span class="tal">${x.klara} av 24<span class="sr"> klara</span></span>`}`,
  })).join("")}</ul></section>`;
  return huvud("Läxor", S.klass, "", I.laxNya())
    + dela(S, "tva", `<div class="lista" data-rull="lista">${[...VECKOR, FORRA].map(vecka).join("")}<div class="under">${I.aldre()}</div></div>`, l && !S.inne ? detalj() : "", l?.id);
};

const ovrig = (S) => `<div class="ovrig">${oritad(S)}</div>`;

export function rita(S) {
  const vy = { hem, elever, ser, laxor: laxorVy }[S.sida] || ovrig;
  return `<div class="a2">${topp(S)}${meny(S)}${S.meny ? `<div class="skarm" ${act("meny")}></div>` : ""}<main class="sida-${S.sida}" tabindex="-1">${vy(S)}</main></div>`;
}
/** Eleven vars panel är öppen från början: hen har Matchdagen, så alla anpassningar syns. */
export const forstaElev = (id) => ELEVER[id][4].id;
