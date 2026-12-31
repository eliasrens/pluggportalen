// ============================================================================
// Lärarsidans byggstenar (#993): hur de fungerar. Detaljytan (stängd från början,
// byter innehåll, Stäng och Esc, fokus tillbaka), ihopfällbara delar som inte rör
// varandra, reglage som hoppar tillbaka, osparat, menyn ⋯, flikar och bekräftelse.
// Körs i mini-DOM:en; utseendet och riktiga tangenter: preview/larare-ui.html.
// Ren Node: node --test test/larare-ui-delar.test.js
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { El, Handelse, installeraDom } from "./helpers/prov-mini-dom.js";

let ui, dom, doc, smalt = false;
const klick = (el, detail = 1) => el.dispatchEvent(new Handelse("click", { detail }));
/** Tangenten når först elementet och sedan dokumentet, som i webbläsaren. */
const tryck = (key, el = doc.activeElement) => {
  const e = new Handelse("keydown", { key });
  el.dispatchEvent(e);
  for (const fn of [...(doc._ls.keydown || [])]) fn(e);
  return e;
};
const lugn = () => new Promise((r) => setTimeout(r, 0));
const paSidan = (el) => { doc.body.replaceChildren(el); return el; };

before(async () => {
  installeraFirebaseStubbe();
  dom = installeraDom();
  doc = dom.doc;
  Object.defineProperty(El.prototype, "isConnected", { configurable: true, get() { return doc.body.contains(this); } });
  El.prototype.scrollIntoView = () => {};
  Object.assign(globalThis.window, { scrollY: 0, scrollTo() {} });
  Object.assign(globalThis, { matchMedia: () => ({ matches: smalt }), innerHeight: 900 });
  installeraWebbStubbe();
  ui = await import("../src/larare-ui/index.js");
});
after(() => dom.avinstallera());
beforeEach(() => { smalt = false; doc.body.replaceChildren(); doc.activeElement = null; });

describe("detaljytan", () => {
  function yta(o = {}) {
    const bytt = [];
    const y = ui.detaljyta({
      lista: ui.rader(["schack", "quiz"].map((id) => ui.rad({ id, namn: id }))), sidnamn: "Vad eleverna ser",
      visa: (id) => (id === "borta" ? null : { rubrik: `Om ${id}`, innehall: ui.h("p", {}, id) }), onByt: (id) => bytt.push(id), ...o,
    });
    paSidan(y.el);
    const [lista, detalj] = [y.el.querySelector(".lu-lista"), y.el.querySelector(".lu-detalj")];
    return { y, bytt, lista, detalj, rad: (id) => lista.querySelector(`[data-lu-valj="${id}"]`) };
  }
  it("är stängd från början, öppnas av en rad och låter listan ligga kvar", () => {
    const { y, lista, detalj, rad } = yta();
    assert.equal(detalj.hidden, true);
    klick(rad("schack"));
    assert.equal(detalj.hidden, false);
    assert.equal(y.vald, "schack");
    assert.equal(lista.querySelectorAll("[data-lu-valj]").length, 2);
    assert.equal(rad("schack").getAttribute("aria-current"), "true");
  });
  it("visar en sak i taget: en annan rad byter innehållet", () => {
    const { bytt, detalj, rad } = yta();
    klick(rad("schack"));
    klick(rad("quiz"));
    assert.equal(detalj.querySelectorAll(".lu-detaljrubrik").length, 1);
    assert.match(detalj.textContent, /Om quiz/);
    assert.doesNotMatch(detalj.textContent, /schack/);
    assert.equal(rad("schack").getAttribute("aria-current"), null);
    assert.deepEqual(bytt, ["schack", "quiz"]);
  });
  it("Stäng och Esc stänger, och fokus går tillbaka till raden", () => {
    const { bytt, detalj, rad } = yta();
    for (const stang of [() => klick(detalj.querySelector(".lu-stang")), () => tryck("Escape", detalj)]) {
      klick(rad("quiz"), 0);
      assert.equal(doc.activeElement, detalj.querySelector(".lu-detaljrubrik"), "tangentbordet följer med in");
      stang();
      assert.equal(detalj.hidden, true);
      assert.equal(doc.activeElement, rad("quiz"));
    }
    assert.deepEqual(bytt, ["quiz", null, "quiz", null]);
    assert.equal(doc._ls.keydown.length, 0, "inget lyssnar kvar");
  });
  it("smal skärm: fokus till rubriken, och vägen tillbaka säger vart", () => {
    smalt = true;
    const { detalj, rad } = yta();
    klick(rad("schack"));
    assert.equal(doc.activeElement, detalj.querySelector(".lu-detaljrubrik"));
    const tillbaka = detalj.querySelector(".lu-tillbaka");
    assert.equal(tillbaka.textContent, "Tillbaka till Vad eleverna ser");
    klick(tillbaka);
    assert.equal(doc.activeElement, rad("schack"));
  });
  it("osparade ändringar håller kvar raden", () => {
    let far = false;
    const { y, rad } = yta({ farLamna: () => far });
    klick(rad("schack"));
    klick(rad("quiz"));
    tryck("Escape", rad("schack"));
    assert.equal(y.vald, "schack");
    far = true;
    klick(rad("quiz"));
    assert.equal(y.vald, "quiz");
  });
  it("en rad som inte finns längre lämnar ytan stängd", () => {
    const { y, detalj, rad } = yta();
    klick(rad("schack"));
    assert.equal(y.oppna("borta"), false);
    assert.equal(detalj.hidden, true);
    assert.equal(y.vald, null);
  });
  it("Esc i en öppen meny stänger bara menyn", () => {
    const { y, detalj, rad } = yta({ visa: () => ({ rubrik: "x", efter: ui.meny({ namn: "Fler val", val: [{ text: "A" }] }) }) });
    klick(rad("schack"));
    klick(detalj.querySelector(".lu-ikonknapp"));
    tryck("Escape");
    assert.equal(detalj.querySelector(".lu-menylista").hidden, true);
    assert.equal(y.vald, "schack");
    tryck("Escape");
    assert.equal(y.vald, null);
  });
});

it("ihopfällbara delar: aria-expanded följer med, och att öppna en stänger aldrig en annan", () => {
  const delar = ["A", "B", "C"].map((rubrik) => ui.fallbar({ rubrik, innehall: rubrik }));
  paSidan(ui.h("div", {}, delar));
  const [a, b, c] = delar.map((d) => d.querySelector("button"));
  const lage = () => [a, b, c].map((k) => k.getAttribute("aria-expanded"));
  klick(a); klick(b);
  assert.deepEqual(lage(), ["true", "true", "false"]);
  klick(a);
  assert.deepEqual(lage(), ["false", "true", "false"]);
  const yta = delar[1].querySelector(".lu-fallinnehall");
  assert.equal(yta.hidden, false);
  assert.equal(b.getAttribute("aria-controls"), yta.getAttribute("id"));
});

describe("reglaget", () => {
  it("slår om direkt, sparar en gång och visar Sparat", async () => {
    const sparade = [];
    const r = ui.reglage({ namn: "Schack", spara: async (v) => { sparade.push(v); } });
    assert.equal(r.knapp.getAttribute("role"), "switch");
    klick(r.knapp); klick(r.knapp); // det andra klicket kommer innan det första är sparat
    assert.equal(r.knapp.getAttribute("aria-checked"), "true");
    await lugn();
    assert.deepEqual(sparade, [true]);
    assert.match(r.sparat.textContent, /Sparat/);
  });
  it("hoppar tillbaka och förklarar när det inte gick", async () => {
    const r = ui.reglage({ namn: "Schack", pa: true, spara: async () => { throw new Error("Nätet är borta."); } });
    klick(r.knapp);
    assert.equal(r.knapp.getAttribute("aria-checked"), "false");
    await lugn();
    assert.equal(r.knapp.getAttribute("aria-checked"), "true");
    assert.match(r.fel.textContent, /gick inte att spara.*Nätet är borta/);
    assert.equal(r.sparat.textContent, "");
  });
});

describe("osparade ändringar", () => {
  const knappar = (o) => o.el.querySelectorAll("button");
  it("raden syns bara när något är ändrat, och Spara tar bort den", async () => {
    let sparat = 0;
    const o = ui.osparat({ onSpara: async () => { sparat++; }, onAngra() {} });
    paSidan(o.el);
    const rad = o.el.querySelector(".lu-osparat");
    assert.equal(rad.hidden, true);
    assert.equal(o.farLamna(), true);
    o.andrat(true);
    assert.match(rad.textContent, /^Du har ändringar som inte är sparadeSparaÅngra$/);
    assert.equal(o.farLamna(), false);
    assert.equal(doc.activeElement, knappar(o)[0], "fokus på Spara");
    klick(knappar(o)[0]);
    await lugn();
    assert.equal(sparat, 1);
    assert.equal(rad.hidden, true);
    assert.match(o.el.textContent, /Sparat/);
  });
  it("ett fel lämnar raden kvar, och Ångra ångrar", async () => {
    let angrat = 0;
    const o = ui.osparat({ onSpara: async () => { throw new Error("Nej"); }, onAngra: () => { angrat++; } });
    paSidan(o.el);
    o.andrat(true);
    klick(knappar(o)[0]);
    await lugn();
    assert.equal(o.farLamna(), false);
    assert.match(o.el.textContent, /gick inte att spara/);
    klick(knappar(o)[1]);
    assert.equal(angrat, 1);
    assert.equal(o.farLamna(), true);
  });
});

it("menyn ⋯: pilar, Esc och klick utanför, med fokus tillbaka", () => {
  const valt = [];
  const m = paSidan(ui.meny({ namn: "Fler val för Alva", val: [{ text: "Byt namn", onClick: () => valt.push("namn") }, { text: "Ta bort", tabort: true, onClick: () => valt.push("bort") }] }));
  const mer = m.querySelector(".lu-ikonknapp"), lista = m.querySelector(".lu-menylista"), [namn, bort] = m.querySelectorAll(".lu-menyval");
  assert.equal(mer.getAttribute("aria-label"), "Fler val för Alva");
  klick(mer);
  assert.equal(mer.getAttribute("aria-expanded"), "true");
  assert.equal(doc.activeElement, namn);
  tryck("ArrowDown");
  assert.equal(doc.activeElement, bort);
  tryck("ArrowDown");
  assert.equal(doc.activeElement, namn);
  tryck("Escape");
  assert.equal(lista.hidden, true);
  assert.equal(doc.activeElement, mer);
  klick(mer); klick(bort);
  assert.deepEqual(valt, ["bort"]);
  klick(mer);
  doc.skicka("click", { target: doc.body });
  assert.equal(lista.hidden, true);
  assert.equal(doc._ls.click.length, 0, "inget lyssnar kvar");
});

it("flikar: pilarna byter flik, bara den valda är i tabbordningen, och farByta kan säga nej", () => {
  let far = true;
  const f = ui.flikar({ namn: "Prov", val: [{ id: "mina", text: "Mina prov" }, { id: "till", text: "Provtillfällen" }], rita: (id) => ui.h("p", {}, id), farByta: () => far });
  paSidan(f.el);
  const [a, b] = f.el.querySelectorAll("[role=tab]");
  a.focus();
  tryck("ArrowRight");
  assert.equal(doc.activeElement, b);
  assert.equal(b.getAttribute("aria-selected"), "true");
  assert.deepEqual([a, b].map((x) => x.getAttribute("tabindex")), ["-1", "0"]);
  assert.equal(f.panel.textContent, "till");
  assert.equal(f.panel.getAttribute("aria-labelledby"), b.getAttribute("id"));
  far = false;
  klick(a);
  assert.equal(f.panel.textContent, "till");
});

describe("bekräftelsen", () => {
  it("fokus på Avbryt, Esc avbryter och fokus går tillbaka", () => {
    let ja = 0, nej = 0;
    const knapp = ui.knapp({ text: "Ta bort" }), plats = ui.h("div");
    paSidan(ui.h("div", {}, knapp, plats));
    knapp.focus();
    ui.bekrafta(plats, { text: "Ta bort 5C?", knapp: "Ta bort 5C", onJa: () => { ja++; }, onAvbryt: () => { nej++; } });
    assert.equal(doc.activeElement.textContent, "Avbryt");
    tryck("Escape");
    assert.deepEqual([ja, nej], [0, 1]);
    assert.equal(plats.children.length, 0);
    assert.equal(doc.activeElement, knapp);
  });
  it("ett fel visas i rutan, och det går att försöka igen", async () => {
    let gang = 0;
    const plats = paSidan(ui.h("div"));
    const ruta = ui.bekrafta(plats, { text: "?", knapp: "Ja", onJa: async () => { if (!gang++) throw new Error("Nätet är borta."); } });
    klick(ruta.querySelector("button"));
    await lugn();
    assert.match(ruta.textContent, /Nätet är borta/);
    klick(ruta.querySelector("button"));
    await lugn();
    assert.equal(plats.children.length, 0);
  });
});

it("tabellen: valbar första kolumn, sortering med aria-sort, och värdet noll syns", () => {
  const t = ui.tabell({ namn: "Elever", rader: [{ id: "a", namn: "Öst", mynt: 0 }, { id: "b", namn: "Alva", mynt: 20 }], radId: (r) => r.id, valbar: true,
    kolumner: [{ namn: "Namn", varde: (r) => r.namn, sortera: true }, { namn: "Mynt", varde: (r) => r.mynt, tal: true, sortera: true }] });
  const ordning = () => t.querySelectorAll("[data-lu-valj]").map((b) => b.dataset.luValj).join("");
  const [namn, mynt] = t.querySelectorAll(".lu-kolumn");
  assert.equal(ordning(), "ab");
  klick(namn.querySelector("button"));
  assert.equal(ordning(), "ba");
  assert.equal(namn.getAttribute("aria-sort"), "ascending");
  klick(mynt.querySelector("button")); klick(mynt.querySelector("button"));
  assert.equal(ordning(), "ba");
  assert.equal(mynt.getAttribute("aria-sort"), "descending");
  assert.equal(namn.getAttribute("aria-sort"), null);
  assert.match(t.textContent, /Öst0/);
});

it("text läggs in som text, aldrig som HTML", () => {
  assert.equal(ui.rad({ id: "x", namn: "<img onerror=1>" }).querySelectorAll("img").length, 0);
});
