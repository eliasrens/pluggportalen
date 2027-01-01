// Förhandsvisningen av lärarsidans byggstenar (#993): läget och bredden i adressen,
// en sida som i skissen M2 överst och sedan varje del för sig. Påhittad data.
import {
  avsnitt, bekrafta, detaljyta, fakta, fallbar, flikar, h, knapp, knapprad, laddaLarareUi, meny, osparat,
  rad, rader, reglage, reglagerad, sidhuvud, tabell, tomtLage,
} from "/src/larare-ui/index.js";
import { ELEVER, OMRADEN, OVNINGAR, SPEL } from "./data.js";

const BREDDER = { 1920: 1080, 1366: 768, 820: 1180, 375: 667 };
const rot = document.getElementById("visning");
const q = () => new URLSearchParams(location.hash.slice(1));
const adress = (o) => { const n = q(); for (const [k, v] of Object.entries(o)) v ? n.set(k, v) : n.delete(k); return `#${n}`; };
const iRam = window.parent !== window;
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const pa = new Set(["Plugga", "Läsresan", "Schack", "Quiz", "Para ihop"]);

// --- Sidan som i M2: spelen och eleverna, med detaljytan till höger ---------------
const spelrad = ([bild, namn]) => rad({ id: `spel:${namn}`, bild, namn, reglage: reglage({ namn: `${namn} för 4B`, pa: pa.has(namn), spara: async (ny) => {
  await vanta(250);
  if (namn === "Memory") throw new Error("Så här ser det ut när nätet är borta.");
  if (ny) pa.add(namn); else pa.delete(namn);
  yta.uppdatera();
} }) });
const elevmeny = (e) => meny({ namn: `Fler val för ${e.namn}`, val: [{ text: "Ändra namn och avatar", ikon: "pencil" }, { text: "Skriv ut kort", ikon: "printer" }, { text: "Ta bort konto", ikon: "trash", tabort: true }] });
const spelflik = () => h("div", { class: "lu-spalter" },
  h("section", {}, avsnitt("Elevernas meny", `${SPEL.length} delar`), rader(SPEL.map(spelrad))),
  h("section", {}, avsnitt("Övningar i Plugga", `${OVNINGAR.length} övningar`), rader(OVNINGAR.map(spelrad))));
const elevflik = () => tabell({ namn: "Elever i 4B", rader: ELEVER, radId: (e) => `elev:${e.id}`, valbar: true, kolumner: [
  { namn: "Namn", varde: (e) => e.namn, sortera: true },
  { namn: "Användarnamn", varde: (e) => e.anv, doljSmal: true },
  { namn: "Stjärnor", varde: (e) => e.stjarnor, tal: true, sortera: true, doljSmal: true },
  { namn: "Mynt", varde: (e) => e.mynt, tal: true, sortera: true },
  { namn: "Fler val", varde: () => "", cell: elevmeny, tal: true },
] });

function speldetalj(namn) {
  const bild = [...SPEL, ...OVNINGAR].find((s) => s[1] === namn)[0];
  return { rubrik: namn, bild, under: `${pa.has(namn) ? "På" : "Av"} i 4B`, innehall: [
    h("section", {}, reglagerad({ namn: "Visa topplistan för eleverna", hjalp: "Bara elever i samma klass syns", pa: true, spara: () => vanta(250) }), reglagerad({ namn: "Lugnt läge", spara: () => vanta(250) })),
    h("section", {}, h("h3", { class: "lu-underrubrik" }, "Pågående partier"), h("p", { class: "lu-brod" }, "Alva mot Hugo"), h("p", { class: "lu-brod" }, "Leo mot Saga")),
    knapprad(knapp({ text: "Se resultat", typ: "lank" }), knapp({ text: "Prova själv", typ: "lank" })),
  ] };
}
function elevdetalj(id) {
  const e = ELEVER.find((x) => x.id === id), plats = h("div");
  const niva = h("select", { class: "lu-inmatning" }, Array.from({ length: 10 }, (_, i) => h("option", {}, `Nivå ${i + 1}`)));
  return { rubrik: e.namn, under: "Elev i 4B", efter: elevmeny(e), innehall: [
    h("section", {}, h("h3", { class: "lu-underrubrik" }, "Inloggning och mynt"), fakta([["Användarnamn", e.anv], ["Mynt", String(e.mynt)]]),
      knapprad(knapp({ text: "Byt lösenord" }), knapp({ text: "Ge mynt" }), knapp({ text: "Ta ur klassen", typ: "tabort", onClick: () =>
        bekrafta(plats, { text: `Ta ${e.namn} ur 4B? Mynten och resultaten finns kvar.`, knapp: "Ta ur klassen", onJa: () => vanta(400) }) })), plats),
    h("section", {}, h("h3", { class: "lu-underrubrik" }, "Nivåer i resorna"), h("label", { class: "lu-falt" }, h("span", { class: "lu-vaxer" }, "Läsresan"), niva)),
  ] };
}
let yta;
function sidan() {
  const f = flikar({ namn: "Vad eleverna ser", val: [{ id: "spel", text: "Spel och delar" }, { id: "elever", text: "Elever" }], rita: (id) => (id === "spel" ? spelflik() : elevflik()),
    onByt: () => yta.stang() });
  yta = detaljyta({
    lista: [sidhuvud({ rubrik: "Vad eleverna ser", klass: "4B", knappar: [knapp({ text: "Lägg till elev", ikon: "plus", typ: "huvud" })] }), f.el],
    sidnamn: "Vad eleverna ser",
    visa: (id) => { const [typ, nyckel] = id.split(":"); return typ === "spel" ? speldetalj(nyckel) : elevdetalj(nyckel); },
  });
  return h("div", { class: "vis-sida" }, yta.el);
}

// --- Delarna var för sig -------------------------------------------------------------
const FARGER = [["bakgrund", "Sidans bakgrund"], ["yta", "Menyer ovanpå sidan"], ["linje", "Linjer mellan rader"], ["kant", "Fält och reglage"], ["text", "Text"], ["text-svag", "Svag text"], ["markering", "Länkar och det valda"],
  ["knapp", "Huvudknapp"], ["hovring", "Under pekaren"], ["uppmarksamhet", "Kräver uppmärksamhet"], ["ta-bort", "Ta bort"]];
const del = (rubrik, ...inre) => h("section", {}, avsnitt(rubrik), ...inre);

function omraden() {
  let sparade = new Set(["Vikingatiden"]);
  const lista = h("div"), rutor = OMRADEN.map((o) => h("input", { type: "checkbox", class: "lu-kryss", value: o }));
  const satt = () => rutor.forEach((r) => { r.checked = sparade.has(r.value); });
  const nu = () => rutor.filter((r) => r.checked).map((r) => r.value);
  const rad = osparat({ onSpara: async () => { await vanta(400); sparade = new Set(nu()); }, onAngra: satt });
  lista.append(...rutor.map((r) => h("label", { class: "lu-falt" }, r, r.value)), rad.el);
  lista.addEventListener("change", () => rad.andrat(nu().join() !== [...sparade].join()));
  satt();
  return lista;
}
function bekraftelse() {
  const plats = h("div");
  const fraga = (o) => () => bekrafta(plats, o);
  return h("div", {}, knapprad(
    knapp({ text: "Ta bort klassen", typ: "tabort", onClick: fraga({ text: "Ta bort 5C? Klassen är tom. Det går inte att ångra.", knapp: "Ta bort 5C", onJa: () => vanta(400) }) }),
    knapp({ text: "Ge klassen mynt", onClick: fraga({ text: "Ge 10 mynt till alla 24 elever i 4B?", knapp: "Ge mynt", tabort: false, onJa: () => vanta(400) }) }),
    knapp({ text: "Prova ett fel", onClick: fraga({ text: "Så här ser det ut när det inte går.", knapp: "Försök", tabort: false, onJa: async () => { throw new Error("Nätet är borta."); } }) })), plats);
}
const delarna = () => h("div", { class: "vis-delar" },
  del("Knappar", knapprad(knapp({ text: "Ny läxa", ikon: "plus", typ: "huvud" }), knapp({ text: "Läsläxa", ikon: "book" }), knapp({ text: "Avbryt", typ: "tyst" }), knapp({ text: "Öppna", typ: "lank" }), knapp({ text: "Ta bort", typ: "tabort" })),
    knapprad(avstangd("Spara", "huvud"), avstangd("Skriv ut", "vanlig"))),
  del("Reglage", reglagerad({ namn: "Fokusläge", hjalp: "Eleverna ser bara det du valt", spara: () => vanta(300) }), reglagerad({ namn: "Veckoschema", pa: true, spara: () => vanta(300) }),
    reglagerad({ namn: "Det här går inte att spara", hjalp: "Visar hur ett fel ser ut", spara: async () => { await vanta(300); throw new Error("Nätet är borta."); } })),
  del("Ihopfällbara delar", fallbar({ rubrik: "Byar att besöka", info: "3 av 3 på", innehall: h("p", { class: "lu-brod" }, "Byn i 4A, byn i 5A och byn i 5B.") }),
    fallbar({ rubrik: "Dolda övningslägen", info: "2", innehall: h("p", { class: "lu-brod" }, "Memory och Kunskapsjakt.") }), fallbar({ rubrik: "Äldre läxor", info: "3 läxor", oppen: true, innehall: h("p", { class: "lu-brod" }, "Läsläxa kapitel 1, Glosor: At school och Gångertabellen 5.") })),
  del("Osparade ändringar", omraden()),
  del("Bekräftelse", bekraftelse()),
  del("Menyn ⋯", h("div", { class: "vis-prov" }, h("span", { class: "lu-vaxer" }, "Läsläxa: kapitel 3"), meny({ namn: "Fler val för Läsläxa: kapitel 3", val: [{ text: "Kopiera till annan klass", ikon: "copy" }, { text: "Arkivera", ikon: "inbox" }, { text: "Radera", ikon: "trash", tabort: true }] }))),
  del("Tomt läge", tomtLage({ ikon: "bag", rubrik: "Inga läxor än", text: "Lägg upp den första, så syns den för eleverna direkt.", knapp: knapp({ text: "Ny läxa", ikon: "plus" }) })),
  del("Text", ...[6, 5, 4, 3, 2, 1].map((n) => { const p = h("p", { class: "lu-brod" }, `Storlek ${n}`); p.style.fontSize = `var(--lu-text-${n})`; return p; }), h("p", { class: "lu-pagar" }, "Pågår nu")),
  del("Färger", ...FARGER.map(([namn, text]) => { const f = h("span", { class: "vis-farg" }); f.style.background = `var(--lu-${namn})`; return h("div", { class: "vis-prov" }, f, h("span", {}, text), h("span", { class: "lu-svag" }, `--lu-${namn}`)); })));
function avstangd(text, typ) { const b = knapp({ text, typ }); b.disabled = true; return b; }

// --- Läget och bredden ------------------------------------------------------------------
let ritadBredd;
function rita() {
  const tema = q().get("tema") === "ljus" ? "ljus" : "mork", bredd = iRam ? null : BREDDER[q().get("bredd")] ? q().get("bredd") : null;
  rot.dataset.tema = tema;
  const val = (text, o, vald) => { const b = knapp({ text, onClick: () => { location.hash = adress(o); } }); b.setAttribute("aria-pressed", String(vald)); return b; };
  topp.replaceChildren(val("Mörkt", { tema: "mork" }, tema === "mork"), val("Ljust", { tema: "ljus" }, tema === "ljus"), h("span", { class: "lu-svag" }, "Bredd"),
    val("Hela fönstret", { bredd: "" }, !bredd), ...Object.keys(BREDDER).reverse().map((b) => val(`${b} px`, { bredd: b }, bredd === b)));
  if (bredd !== ritadBredd) innehall.replaceChildren(...(bredd ? [h("div", { class: "vis-ram" }, h("iframe", { title: `${bredd} px brett`, width: bredd, height: BREDDER[bredd] }))] : [sidan(), delarna()]));
  ritadBredd = bredd;
  const ram = innehall.querySelector("iframe");
  if (ram) ram.src = `${location.pathname}#tema=${tema}`;
}
const topp = h("div", { class: "vis-topp", role: "group", "aria-label": "Förhandsvisningen", hidden: iRam }), innehall = h("div");
await laddaLarareUi();
rot.append(topp, innehall);
addEventListener("hashchange", rita);
rita();
