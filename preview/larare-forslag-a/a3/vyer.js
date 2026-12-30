// ============================================================================
// Lärarsidan, förslag A3 – Varm (#989): hur sidorna ser ut. Innehållet är samma
// som i förslag A (../../larare-forslag/), så att bara upplägget skiljer.
//   Hem: det som pågår i ett grönt band, sedan Att göra och klasserna bredvid.
//   Elever: 12 + 12 elever i två spalter. Vad eleverna ser: brickor i två
//   spalter, en flik i taget. Läxor: veckorna bredvid varandra.
// ============================================================================

import { FORRA, IDAG, KLASSER, LARARE, OMRADEN, SNABBVAL, VECKOR, elev, klass, klassOmraden, laxor } from "../../larare-forslag/data.js";
import { GRUPPER } from "../../larare-forslag/sidor.js";
import { act, esc, flikar, fokusPa, ikon, klassMarken, knapp, lank, oritad, profil, skiss, sok, sparat, stapel } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { DELAR, LIVESPEL, SPEL, lage } from "../../larare-forslag/spel.js";
import { GAMEMODES } from "../../../src/gamemode-visibility.js";

// --- Färgerna -------------------------------------------------------------------
// Ämnena har elevkortens färger (SUBJECT_COLORS i src/plugga-framsteg.js) och spelen
// sina egna (GAMEMODES). Delarna i menyn får färgen av ämnet de hör till.
const AMNESFARG = { SO: "bla", Matte: "orange", NO: "gron", Svenska: "lila", Engelska: "rosa" };
const DELFARG = { lasresan: "lila", hittaratt: "bla", ekvationsresan: "orange", brakresan: "orange" };
const spelfarg = (x) => (x.spel ? (x.aventyr ? "orange" : GAMEMODES.find((g) => g.id === x.id)?.color || "bla") : DELFARG[x.id] || "gron");
const omradesTagg = (o) => `<span class="farg" data-farg="${AMNESFARG[o.amne]}">${o.namn}</span>`;
const ava = (e) => `<span class="ava" aria-hidden="true">${esc(e.namn.split(" ").map((d) => d[0]).join(""))}</span>`;

// --- Menyn ------------------------------------------------------------------------
const klassNu = (S) => `<button type="button" class="klassnu" ${act("meny", "klass")} aria-label="Vald klass: ${S.klass}. Byt klass" aria-expanded="${S.meny}">${S.klass}</button>`;
const klassval = (S) => `<div class="klassval" role="group" aria-label="Välj klass">${KLASSER.map((k) =>
  `<button type="button" class="klassknapp" ${act("klass", k.id)} aria-pressed="${k.id === S.klass}" aria-label="${k.id}${fokusPa(S, k.id) ? ", fokusläget är på" : ""}${k.schema ? ", veckoschemat är på" : ""}">${k.id}<span class="marken">${klassMarken(S, k)}</span></button>`).join("")}</div>`;
const menyrad = (S, s) => lank(s.id, `${ikon(s.ikon, 18)}<span class="namn">${s.namn}</span>${s.marke ? `<span class="antal"><span class="sr">, </span>${s.marke}<span class="sr"> att rätta</span></span>` : ""}`, "val-sida", s.id === S.sida);
const meny = (S) => `<nav class="meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="meny">
  <div class="meny-topp"><span class="logga" title="Pluggporten">${ikon("school", 22)}</span>${sok()}</div>
  <button type="button" class="ikonknapp sokknapp" ${act("meny", "sok")} aria-label="Sök">${ikon("search", 20)}</button>${klassNu(S)}
  <div class="meny-lista">${GRUPPER.map((g) => `<div class="grupp grupp-${g.id}" role="group" aria-label="${g.namn || "Start"}">${g.namn ? `<h2>${g.namn}</h2>` : ""}
    ${g.id === "klassen" ? klassval(S) : ""}${g.sidor.map((s) => menyrad(S, s)).join("")}</div>`).join("")}</div>
  ${profil(S, "profil", "upp")}</nav>`;

// --- Hem ----------------------------------------------------------------------------
/** "17 av 24 har lämnat in" → en stapel. Andra rader har ingen. */
const andel = (text) => { const m = text.match(/(\d+) av (\d+)/); return m ? stapel(+m[1], +m[2]) : ""; };
const ring = (k) => `<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" /><circle class="fylld" cx="24" cy="24" r="21" pathLength="24" stroke-dasharray="${k.ovat} 24" /></svg>`;
const hem = (S) => {
  const rader = I.attGora(S), nu = rader.filter((r) => r.pagar), gora = rader.filter((r) => !r.pagar);
  return `<header class="huvud"><div><h1>Hej ${LARARE.namn.split(" ")[0]}!</h1><p class="svag datum">${IDAG}</p></div>
    <div class="snabbval" role="group" aria-label="Snabbval">${SNABBVAL.map((x) => skiss(x.namn, { ik: x.ikon })).join("")}</div></header>
  <section class="nu"><h2>Just nu</h2>${nu.length ? `<ul>${nu.map((r) => `<li><p class="nu-klass">${ikon(r.ikon, 18)}<b>${r.klass}</b></p>
    <h3>${r.titel}</h3><p class="nu-text">${r.text}</p>${andel(r.text)}${I.attKnapp(r)}</li>`).join("")}</ul>` : `<p class="nu-text">Inget pågår just nu.</p>`}</section>
  <div class="hem-delar"><section class="yta"><h2>Att göra</h2>${gora.length ? `<ul class="rader">${gora.map((r, i) => `<li class="att">
    <span class="bricka ${r.typ}">${ikon(r.ikon, 18)}</span><span class="vaxer"><b>${r.titel}</b><span class="svag">${r.klass} · ${r.text}</span></span>${I.attKnapp(r, i === 0)}</li>`).join("")}</ul>` : `<p class="svag">Allt är klart.</p>`}</section>
  <section class="yta"><h2>Klasserna</h2><ul class="rader">${I.synliga(S).map((k) => `<li class="klassrad">
    <button type="button" class="klassring" ${act("tillklass", k.id)} aria-label="${k.id}, se hur det går">${ring(k)}<b>${k.id}</b></button>
    <div class="vaxer"><p><b>${k.ovat} av 24</b> har övat i veckan ${klassMarken(S, k)}</p><p class="fargrad"><span class="sr">Jobbar med </span>${klassOmraden(k.id).map(omradesTagg).join(" ")}</p></div>${I.klassMeny(S, k)}</li>`).join("")}</ul>${I.doldaRad(S)}</section></div>`;
};

// --- Elever ---------------------------------------------------------------------------
const hemligt = (S, sort, e, namn) => (S[sort].has(e.id) ? (sort === "losen" ? `<code>${e.losen}</code>` : `<span class="tal">${e.mynt} mynt</span>`)
  : knapp(namn, sort, e.id, { cls: "lankknapp", attr: `aria-label="${namn}: visa för ${esc(e.namn)}"` }));
const elever = (S) => {
  const lista = I.elevLista(S);
  return `<header class="huvud"><h1>Elever <span class="svag">${S.klass}</span></h1>${skiss("Lägg till elev", { ik: "plus", cls: "huvudknapp" })}</header>
  ${I.elevVerktyg(S)}
  <section class="yta elever" aria-label="Elever i ${S.klass}">${lista.length ? `<ul style="--rader:${Math.ceil(lista.length / 2)}">${lista.map((e) => `<li class="elev ${S.elev === e.id ? "vald" : ""}">
    ${S.valjer ? I.elevKryss(S, e) : ava(e)}<span class="vem"><button type="button" class="elevnamn" ${act("elev", e.id)} aria-expanded="${S.elev === e.id}">${e.namn}</button><span class="svag">${e.anv}${I.harMatchdagen(S, e) ? ` <span class="farg" data-farg="gron">Matchdagen</span>` : ""}</span></span>
    <span class="hemligt">${hemligt(S, "losen", e, "Lösenord")}</span><span class="hemligt mynt">${hemligt(S, "mynt", e, "Mynt")}</span>${I.elevMeny(S, e)}</li>`).join("")}</ul>`
    : `<p class="svag">Ingen elev i ${S.klass} heter så.</p>`}</section>`;
};
/** Samma panel som i förslag A, med elevens initialer i rubriken. */
const panel = (S) => {
  const e = S.elev && elev(S.klass, S.elev);
  return e ? `<div class="skarm panelskarm" ${act("stang")}></div>${I.elevPanel(S).replace('<header class="panel-topp">', `$&${ava(e)}`)}` : "";
};

// --- Vad eleverna ser --------------------------------------------------------------------
const spelkort = (S, x) => {
  const oppen = S.spel === x.id;
  return `<li class="spelkort ${oppen ? "oppen" : ""}"><button type="button" class="spelknapp" ${act("spel", x.id)} aria-expanded="${oppen}"${oppen ? ` aria-controls="installningar"` : ""}>
    <span class="spelbild" data-farg="${spelfarg(x)}">${I.spelNamn(x)}</span><span class="vaxer"><b>${x.namn}</b><span class="svag">${x.text}</span></span><span class="svag lage">${lage(S, x)}</span>${ikon("chev", 18)}</button>${sparat(S, x.id)}${I.spelReglage(S, x)}</li>`;
};
/** Brickor i spalter. Inställningarna ligger i full bredd direkt under raden, så att inga brickor flyttar sig. */
const brickor = (S, lista) => {
  const kol = S.smal ? 1 : 2;
  let ut = "";
  for (let i = 0; i < lista.length; i += kol) {
    const rad = lista.slice(i, i + kol), plats = rad.findIndex((x) => x.id === S.spel);
    ut += rad.map((x) => spelkort(S, x)).join("");
    if (plats >= 0) ut += `<li class="spelinst plats${plats}" id="installningar">${I.spelInst(S, S.spel)}</li>`;
  }
  return `<ul class="brickor">${ut}</ul>`;
};
const omraden = (S) => {
  const valda = S.utkast ?? klass(S.klass).omraden;
  return `<p class="svag">Eleverna i ${S.klass} ser bara områdena du kryssar i. Kryssar du inte i något ser de allt.</p>
    <div class="omraden">${Object.entries(AMNESFARG).map(([amne, farg]) => `<fieldset class="yta" data-farg="${farg}"><legend><span class="farg">${amne}</span></legend>${OMRADEN.filter((o) => o.amne === amne).map((o) =>
      `<label class="kryssrad"><input type="checkbox" class="kryss" name="omrade" data-omrade="${o.id}"${valda.includes(o.id) ? " checked" : ""} /><span>${o.namn}</span></label>`).join("")}</fieldset>`).join("")}</div>
    ${S.utkast ? `<div class="osparat" role="status"><span>Du har ändringar som inte är sparade</span>${knapp("Spara", "sparaomr", "", { cls: "huvudknapp" })}${knapp("Ångra", "angraomr", "", { cls: "tyst" })}</div>` : sparat(S, "omraden")}`;
};
const ser = (S) => `<header class="huvud"><h1>Vad eleverna ser <span class="svag">${S.klass}</span></h1>
  ${flikar(S, "flik", [["meny", "Elevernas meny"], ["spel", "Spel i Plugga"], ["omraden", "Områden"]], "Vad eleverna ser")}</header>
  ${{ meny: () => `<section aria-label="Elevernas meny">${brickor(S, DELAR)}</section><section class="yta bylada">${I.byar(S)}</section>`,
    spel: () => `<section aria-label="Spel i Plugga">${brickor(S, SPEL)}</section><p class="svag">${LIVESPEL.slice(0, -1).join(", ")} och ${LIVESPEL.at(-1)} startar du under ${lank("live", "Live", "textlank")}.</p>`,
    omraden: () => omraden(S) }[S.flik]()}`;

// --- Läxor -------------------------------------------------------------------------------
const VECKODAG = ["mån", "tis", "ons", "tors", "fre"];
const laxa = (S, l) => `<li class="laxa"><span class="datumlapp" data-farg="${AMNESFARG[l.amne]}"><span>${VECKODAG[l.dag]}</span><b>${l.datum.split(" ")[0]}</b><span class="sr">${l.datum.split(" ")[1]}</span></span>
  <div class="vaxer"><h3>${l.titel}</h3><p class="svag">${l.amne} · ${l.bilagor.join(", ")}</p>${l.syns ? "" : stapel(l.klara)}<div class="laxfot">${I.klaraKnapp(S, l)}<span class="knappar">${I.laxKnappar(l)}</span></div>${I.klaraLista(S, l)}</div>${I.laxMeny(S, l)}</li>`;
const laxorVy = (S) => {
  const vecka = (w, cls = "") => `<section class="yta vecka ${cls}"><h2>${w.namn} <span class="svag">${w.spann}</span></h2><ul class="rader">${laxor(S.klass).filter((l) => l.vecka === w.nr).map((l) => laxa(S, l)).join("")}</ul></section>`;
  return `<header class="huvud"><h1>Läxor <span class="svag">${S.klass}</span></h1><div class="knappar">${I.laxNya()}</div></header>
    <div class="veckor">${VECKOR.map((w) => vecka(w)).join("")}</div>${vecka(FORRA, "forra")}<section class="yta">${I.aldre()}</section>`;
};

export function rita(S) {
  const vy = { hem, elever, ser, laxor: laxorVy }[S.sida] || oritad, p = S.sida === "elever" ? panel(S) : "";
  return `<div class="ram"><div class="mobil"><button type="button" class="ikonknapp" ${act("meny")} aria-expanded="${S.meny}" aria-controls="meny" aria-label="Meny">${ikon("menu", 22)}</button><b>Pluggporten</b><span class="vaxer"></span>${klassNu(S)}</div>
    ${meny(S)}${S.meny ? `<div class="skarm menyskarm" ${act("meny")}></div>` : ""}<main class="sida-${S.sida} ${p ? "medpanel" : ""}" tabindex="-1">${vy(S)}</main>${p}</div>`;
}
