// ============================================================================
// Lärarsidans byggstenar (#993): hur de fungerar. Ihopfällbara delar som inte rör
// varandra, reglage som hoppar tillbaka, osparat, menyn ⋯, flikar och bekräftelse.
// Körs i mini-DOM:en; utseendet och riktiga tangenter: preview/larare-ui.html.
// Detaljytan: larare-ui-detaljyta.test.js.
// Ren Node: node --test test/larare-ui-delar.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { installera, klick, lugn, paSidan, tryck } from "./helpers/larare-ui-dom.js";

const { ui, doc } = await installera();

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

it("rubriken och infotexten läses som skilda ord", () => {
  assert.equal(ui.avsnitt("Klasserna", "den här veckan").textContent, "Klasserna den här veckan");
  assert.equal(ui.avsnitt("Klasserna").textContent, "Klasserna");
  const text = (o) => ui.fallbar({ innehall: "", ...o }).querySelector(".lu-falltext").textContent;
  assert.equal(text({ rubrik: "Kollegors prov", info: "2 prov" }), "Kollegors prov 2 prov");
  assert.equal(text({ rubrik: "Historik" }), "Historik");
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
  const medan = (pa) => {
    let svar;
    const r = ui.reglage({ namn: "Schack", pa, spara: () => new Promise((ja, nej) => (svar = { ja, nej: () => nej(new Error("nej")) })) });
    klick(r.knapp);
    return { r, svar, visar: () => r.knapp.getAttribute("aria-checked") };
  };
  it("satt() medan det sparas rör inte det man valde", async () => {
    const { r, svar, visar } = medan(false);
    r.satt(false); // något annat på sidan sparades först
    assert.equal(visar(), "true");
    svar.ja();
    await lugn();
    assert.equal(visar(), "true");
    r.satt(false);
    assert.equal(visar(), "false");
  });
  it("går det fel visas det som senast sparades, också när det ändrades under tiden", async () => {
    for (const sparat of [false, true]) {
      const { r, svar, visar } = medan(false);
      r.satt(sparat);
      svar.nej();
      await lugn();
      assert.equal(visar(), String(sparat));
    }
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
  /** Rubrik, en knapp som öppnar frågan och platsen för den. */
  function fraga(onJa) {
    const knapp = ui.knapp({ text: "Ta bort" }), plats = ui.h("div"), rubrik = ui.avsnitt("Klass 5C"), del = ui.h("section", {}, rubrik, knapp, plats);
    paSidan(ui.h("div", {}, ui.avsnitt("Klasser"), del));
    knapp.focus();
    const ruta = ui.bekrafta(plats, { text: "Ta bort?", knapp: "Ja", onJa: () => onJa({ knapp, del }) });
    klick(ruta.querySelector("button"));
    return { rubrik };
  }
  it("tar onJa bort knappen som öppnade frågan går fokus till närmaste rubrik som finns kvar", async () => {
    const { rubrik } = fraga(({ knapp }) => knapp.remove());
    await lugn();
    assert.equal(doc.activeElement, rubrik);
    assert.equal(rubrik.getAttribute("tabindex"), "-1");
    fraga(({ del }) => del.remove());
    await lugn();
    assert.equal(doc.activeElement.textContent, "Klasser", "hela avsnittet togs bort");
  });
  it("har onJa själv flyttat fokus stannar det där", async () => {
    const annan = ui.knapp({ text: "Nästa" });
    fraga(({ del }) => { del.append(annan); annan.focus(); });
    await lugn();
    assert.equal(doc.activeElement, annan);
  });
  it("ett fel visas i rutan, och det går att försöka igen", async () => {
    let gang = 0;
    const plats = paSidan(ui.h("div"));
    const ruta = ui.bekrafta(plats, { text: "?", knapp: "Ja", onJa: async () => { if (!gang++) throw new Error("Nätet är borta."); } });
    klick(ruta.querySelector("button"));
    await lugn();
    assert.match(ruta.textContent, /Nätet är borta/);
    assert.equal(doc.activeElement.textContent, "Avbryt", "Enter en gång till ska inte försöka igen (#999)");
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
