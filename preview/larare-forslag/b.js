// ============================================================================
// Förslag B – Översikten först. Smal ikonmeny med fem grupper, en rad överst med
// klass och sök, och brickor sida vid sida så att allt ryms utan att rulla.
// Välj till vänster, ändra till höger: på Elever och på Vad eleverna ser.
// ============================================================================

import { DAGAR, FORRA, IDAG, LARARE, SNABBVAL, VECKOR, laxor } from "./data.js";
import { GRUPPER, sida } from "./sidor.js";
import { act, flikar, ikon, klassMarken, klassRader, lank, oritad, popup, profil, skiss, sok, sparat, stapel } from "./delar.js";
import * as I from "./innehall.js";
import { DELAR, LIVESPEL, SPEL, hittaSpel, lage } from "./spel.js";

const list = (S) => `<nav class="b-list" aria-label="Lärarsidan"><span class="b-logga" aria-hidden="true">${ikon("school", 22)}</span>${GRUPPER.map((g) => {
  const har = g.sidor.some((s) => s.id === S.sida);
  if (g.id === "start") return lank("hem", `${ikon("home", 22)}<span>Hem</span>`, `b-grupp ${har ? "aktiv" : ""}`, har);
  const marke = g.sidor.reduce((n, s) => n + (s.marke || 0), 0);
  return popup(S, `b-${g.id}`, `${ikon(g.ikon, 22)}<span>${g.namn}</span>${marke ? `<span class="antal">${marke}<span class="sr"> prov att rätta</span></span>` : ""}`,
    `<span class="pop-rubrik">${g.namn}</span>${g.sidor.map((s) => lank(s.id, `${ikon(s.ikon, 18)}<span>${s.namn}</span>${s.marke ? `<span class="antal">${s.marke}<span class="sr"> att rätta</span></span>` : ""}`, "pop-rad", s.id === S.sida)).join("")}`,
    { cls: `b-grupp ${har ? "aktiv" : ""}`, lista: "ut" });
}).join("")}</nav>`;

const topp = (S) => `<div class="b-topp">${popup(S, "klass", `<span class="svag b-klassord">Klass</span><b>${S.klass}</b>${klassMarken(S, S.k)}${ikon("chev", 16)}`, klassRader(S), { cls: "b-klassval", namn: `Vald klass: ${S.klass}. Byt klass`, lista: "bred" })}
  <span class="b-plats svag">${sida(S.sida).namn}</span><span class="vaxer"></span>${sok()}${profil(S, "profil", "hoger")}</div>`;

const attrad = (r, huvud) => `<li class="b-att"><span class="klasstagg">${r.klass}</span><span class="vaxer"><b>${r.titel}</b><span class="svag">${r.text}</span></span>${I.attKnapp(r, huvud)}</li>`;
const hem = (S) => {
  const alla = I.attGora(S), pagar = alla.filter((r) => r.pagar), gora = alla.filter((r) => !r.pagar);
  return `<header class="huvud"><div><h1>Hej ${LARARE.namn.split(" ")[0]}!</h1><p class="svag">${IDAG}</p></div><div class="snabbval" role="group" aria-label="Snabbval">${SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon })).join("")}</div></header>
  <div class="b-hem"><section class="bricka pagar"><h2>Pågår nu</h2>${pagar.length ? `<ul>${pagar.map((r) => attrad(r)).join("")}</ul>` : `<p class="svag">Inget pågår just nu.</p>`}</section>
  <section class="bricka"><h2>Att göra</h2><ul>${gora.map((r, i) => attrad(r, i === 0)).join("")}</ul></section>
  <section class="bricka b-klasser"><h2>Klasserna</h2><table class="tabell"><thead><tr><th>Klass</th><th>Övat den här veckan</th><th class="omr">Jobbar med</th><th class="nu">Just nu</th><th><span class="sr">Fler val</span></th></tr></thead><tbody>${I.synliga(S).map((k) => `<tr>
    <td><button type="button" class="elevnamn" ${act("tillklass", k.id)}>${k.id}</button><span class="svag">24 elever</span></td><td><span class="b-ovat">${stapel(k.ovat)}<span class="tal">${k.ovat} av 24</span></span></td>
    <td class="omr">${I.jobbarMed(k)}</td><td class="nu">${k.fokus && !S.fokusAv.has(k.id) ? `<span class="tagg varn">${ikon("lock", 13)}Fokusläge till ${k.fokus.till}</span>` : ""}${k.schema ? `<span class="tagg">${ikon("calendar", 13)}Veckoschema</span>` : ""}</td><td class="sist">${I.klassMeny(S, k)}</td></tr>`).join("")}</tbody></table>${I.doldaRad(S)}</section></div>`;
};

const elever = (S) => `<header class="huvud"><h1>Elever <span class="svag">${S.klass}</span></h1>${skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" })}</header>
  <div class="b-dela ${S.elev ? "medpanel" : ""}"><div class="bricka">${I.elevVerktyg(S)}<table class="tabell tat"><thead><tr>${S.valjer ? `<th><span class="sr">Välj</span></th>` : ""}<th>Namn</th><th class="anv">Användarnamn</th><th>Lösenord</th><th class="mynt">Mynt</th><th><span class="sr">Fler val</span></th></tr></thead>
  <tbody>${I.elevLista(S).map((e) => `<tr class="${S.elev === e.id ? "vald" : ""}">${S.valjer ? `<td>${I.elevKryss(S, e)}</td>` : ""}<td><button type="button" class="elevnamn" ${act("elev", e.id)} aria-expanded="${S.elev === e.id}">${e.namn}</button>${I.harMatchdagen(S, e) ? `<span class="tagg">Matchdagen</span>` : ""}</td>
    <td class="anv svag">${e.anv}</td><td>${I.losen(S, e)}</td><td class="mynt">${I.mynt(S, e)}</td><td class="sist">${I.elevMeny(S, e)}</td></tr>`).join("")}</tbody></table></div>${I.elevPanel(S)}</div>`;

const detalj = (S, x) => `<div class="b-detalj"><header><h2 id="detalj-h" tabindex="-1">${I.spelNamn(x)}${x.namn}</h2>${sparat(S, x.id)}</header><p class="svag">${x.text}</p>${I.spelInst(S, x.id)}</div>`;
const rad = (S, x) => {
  const vald = S.spel === x.id;
  return `<li class="b-spel ${vald ? "vald" : ""}"><div class="b-spelrad"><button type="button" class="b-spelknapp" ${act("spel", x.id)} aria-expanded="${vald}">${I.spelNamn(x)}<b>${x.namn}</b><span class="svag lage">${x.spel ? lage(S, x).replace("Syns på ", "") : ""}</span></button>${I.spelReglage(S, x)}</div>${vald ? `<div class="b-inne">${detalj(S, x)}</div>` : ""}</li>`;
};
const ser = (S) => {
  const x = S.spel && hittaSpel(S.spel);
  return `<header class="huvud"><h1>Vad eleverna ser <span class="svag">${S.klass}</span></h1>${flikar(S, "flik", [["spel", "Spel och delar"], ["omraden", "Områden"]], "Vad eleverna ser")}</header>
  ${S.flik === "omraden" ? `<div class="bricka">${I.omradenVy(S)}</div>` : `<div class="b-ser"><section class="bricka"><h2>Delar i menyn</h2><ul>${DELAR.map((d) => rad(S, d)).join("")}</ul>${I.byar(S)}</section>
  <section class="bricka"><h2>Spel i Plugga</h2><ul>${SPEL.map((d) => rad(S, d)).join("")}</ul></section>
  <section class="bricka b-hoger" aria-label="Inställningar">${x ? detalj(S, x) : `<p class="svag">Välj ett spel till vänster för att se inställningarna.</p>`}</section></div>
  <p class="svag livespel">${LIVESPEL.join(", ")} startar du under ${lank("live", "Live", "textlank")}.</p>`}`;
};

const kort = (S, l) => `<article class="b-laxa"><header><span class="tagg">${l.amne}</span>${I.laxMeny(S, l)}</header><h3>${l.titel}</h3><p class="svag">${l.bilagor.join(", ")}</p>${l.syns ? "" : stapel(l.klara)}${I.klaraKnapp(S, l)}${I.klaraLista(S, l)}<div class="knappar">${I.laxKnappar(l)}</div></article>`;
const laxorVy = (S) => {
  const L = laxor(S.klass);
  return `<header class="huvud"><h1>Läxor <span class="svag">${S.klass}</span></h1><div class="knappar">${I.laxNya()}</div></header>
  ${VECKOR.map((w) => `<section class="b-vecka"><h2>${w.namn} <span class="svag">${w.spann}</span></h2><div class="b-dagar">${DAGAR.map((d, i) => {
    const har = L.filter((l) => l.vecka === w.nr && l.dag === i), idag = w.nr === 3 && i === 2;
    return `<div class="b-dag ${har.length ? "" : "tom"} ${idag ? "idag" : ""}"><h3>${d} ${w.dagar[i]}${idag ? " <span>i dag</span>" : ""}</h3>${har.map((l) => kort(S, l)).join("")}</div>`;
  }).join("")}</div></section>`).join("")}
  <section class="bricka">${I.aldre(`<div class="b-forra"><p class="svag">${FORRA.namn}, ${FORRA.spann}</p>${L.filter((l) => l.vecka === 2).map((l) => `<div class="b-forrarad"><span class="vaxer"><b>${l.titel}</b><span class="svag">${l.amne} · ${l.datum} · ${l.bilagor.join(", ")}</span></span>${I.klaraKnapp(S, l)}${I.laxMeny(S, l)}</div>${I.klaraLista(S, l)}`).join("")}</div>`)}</section>`;
};

export function rita(S) {
  const vy = { hem, elever, ser, laxor: laxorVy }[S.sida] || oritad;
  return `<div class="b-ram">${list(S)}<div class="b-kropp">${topp(S)}<main class="yta b-yta sida-${S.sida}" tabindex="-1">${vy(S)}</main></div></div>`;
}
