// ============================================================================
// Lärarsidans detaljyta (#993): stängd från början, byter innehåll, Stäng och Esc,
// rader som försvinner, och var fokus hamnar. Körs i mini-DOM:en; utseendet och
// riktiga tangenter: preview/larare-ui.html. Övriga delar: larare-ui-delar.test.js.
// Ren Node: node --test test/larare-ui-detaljyta.test.js
// ============================================================================

import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { installera, klick, lage, paSidan, tryck } from "./helpers/larare-ui-dom.js";

let ui, doc;
installera();
before(() => ({ ui, doc } = lage));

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
    lage.smalt = true;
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
  /** En lista där rader kan försvinna: ta(id) tar bort raden och dess detaljer. */
  function levande() {
    const finns = new Set(["a", "b", "c"]);
    const lista = ui.h("div");
    const rita = () => lista.replaceChildren(ui.avsnitt("Elever"), ui.rader([...finns].map((id) => ui.rad({ id, namn: id }))));
    rita();
    const t = yta({ lista, visa: (id) => (finns.has(id) ? { rubrik: id, innehall: [ui.knapp({ text: "Spara" }), ui.knapp({ text: `Ge ${id} mynt` })] } : null) });
    return { ...t, ta: (id) => { finns.delete(id); rita(); } };
  }
  it("försvinner den valda raden vid uppdatera() städas det som vid Stäng, och nästa Esc är fri", () => {
    const { y, bytt, detalj, ta } = levande();
    y.oppna("a");
    ta("a");
    y.uppdatera();
    assert.equal(detalj.hidden, true);
    assert.deepEqual(bytt, ["a", null]);
    assert.equal(doc._ls.keydown.length, 0, "inget lyssnar kvar");
    assert.equal(tryck("Escape", doc.body).defaultPrevented, false);
    y.uppdatera();
    assert.deepEqual(bytt, ["a", null], "bara en gång");
  });
  it("oppna() på en rad som saknas stänger den öppna på samma sätt", () => {
    const { y, bytt, detalj, rad } = levande();
    y.oppna("a");
    detalj.querySelector(".lu-stang").focus();
    assert.equal(y.oppna("borta"), false);
    assert.deepEqual(bytt, ["a", null]);
    assert.equal(doc._ls.keydown.length, 0, "inget lyssnar kvar");
    assert.equal(tryck("Escape", doc.body).defaultPrevented, false);
    assert.equal(doc.activeElement, rad("a"));
    assert.equal(y.oppna("borta"), false);
    assert.deepEqual(bytt, ["a", null], "en stängd yta har inget att stänga");
  });
  it("uppdatera() behåller fokus: samma knapp, annars rubriken, och aldrig om fokus stod utanför", () => {
    const { y, detalj, rad } = levande();
    const knapp = (text) => detalj.querySelectorAll("button").find((b) => b.textContent === text);
    y.oppna("a");
    const fore = knapp("Ge a mynt");
    fore.focus();
    y.uppdatera();
    assert.notEqual(doc.activeElement, fore);
    assert.equal(doc.activeElement, knapp("Ge a mynt"));
    y.oppna("b");
    assert.equal(doc.activeElement, detalj.querySelector(".lu-detaljrubrik"), "knappen finns inte för b");
    rad("c").focus();
    y.uppdatera();
    assert.equal(doc.activeElement, rad("c"));
  });
  it("uppdatera() när knappen man stod på är borta: fokus till rubriken", () => {
    let med = true;
    const { y, detalj, rad } = yta({ visa: () => ({ rubrik: "x", innehall: med && ui.knapp({ text: "Avsluta" }) }) });
    klick(rad("schack"));
    detalj.querySelectorAll("button").find((b) => b.textContent === "Avsluta").focus();
    med = false;
    y.uppdatera();
    assert.equal(doc.activeElement, detalj.querySelector(".lu-detaljrubrik"));
  });
  it("är raden borta går fokus till raden som tog dess plats, och till rubriken när listan är tom", () => {
    const { y, detalj, lista, rad, ta } = levande();
    for (const [bort, sedan] of [["b", "c"], ["c", "a"]]) {
      y.oppna(bort);
      detalj.querySelector(".lu-stang").focus();
      ta(bort);
      y.uppdatera();
      assert.equal(doc.activeElement, rad(sedan), `${bort} togs bort`);
    }
    y.oppna("a");
    detalj.querySelector(".lu-stang").focus();
    ta("a");
    y.uppdatera();
    assert.equal(doc.activeElement, lista.querySelector(".lu-avsnitt"));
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
