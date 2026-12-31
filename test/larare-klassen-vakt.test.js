// ============================================================================
// Sidorna under Klassen (#995): varningen för osparade ändringar, historiken när bakåt
// stoppas, när Sparat får visas, och att sidan städas när läraren lämnar Klassen.
// Körs i mini-DOM:en; i webbläsaren: admin/qa-mina-klasser-e2e.mjs.
// Ren Node: node --test test/larare-klassen-vakt.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installera, klick, lugn, paSidan } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { ui, doc } = await installera();
doc.getElementById = () => null; // skalets element (ui-grund.js) finns inte i mini-DOM:en
const { egetFormular, farLamna, harOsparat, vaktaSidan } = await import("../src/larare-klassen/vakt.js");
const { kryssform } = await import("../src/larare-klassen/kryss.js");
const { vaktaMynt } = await import("../src/teacher-class-accounts.js");

describe("varningen för osparade ändringar", () => {
  const formular = () => {
    const rad = ui.osparat({ onSpara() {}, onAngra() {} });
    return { rad, rot: paSidan(ui.h("div", {}, rad.el)) };
  };
  const fonster = () => {
    const ls = {}, win = { location: { hash: "#/b" }, history: { state: 7, replaceState: (...a) => (win.bytt = a) }, addEventListener: (t, f) => (ls[t] = f), removeEventListener: (t) => delete ls[t], ls };
    return win;
  };
  it("sparat: fritt fram. Osparat: stanna, och raden säger varför", () => {
    const { rad, rot } = formular();
    assert.equal(farLamna(rot), true);
    rad.andrat(true);
    assert.equal(harOsparat(rot), true);
    assert.equal(farLamna(rot), false);
    assert.match(rot.textContent, /Spara eller ångra ändringarna innan du går vidare/);
    assert.match(document.activeElement.textContent, /Spara/);
    rad.andrat(false);
    assert.equal(farLamna(rot), true);
  });
  it("nya elevkonton stoppar tills de skapas eller avbryts, men inte när allt redan har gått fel", () => {
    const flash = ui.h("span", { class: "ae-flash" }), avbryt = ui.h("button", { class: "ae-cancel" });
    const rot = paSidan(ui.h("div", {}, ui.h("div", { class: "acct-editor" }, ui.h("button", { class: "ae-create" }), avbryt, flash)));
    avbryt.disabled = false;
    assert.equal(farLamna(rot), false);
    avbryt.disabled = true; // kontona skapas
    flash.replaceChildren("Skapar konton… 1/2");
    assert.equal(farLamna(rot), false);
    assert.equal(flash.textContent, "Skapar konton… 1/2");
    flash.replaceChildren(ui.h("span", { class: "gc-err" }, "Ett fel uppstod")); // Skapa och Avbryt är låsta
    assert.equal(farLamna(rot), true);
  });
  it("routern frågar: adressen läggs tillbaka, och en sida som är borta vaktar inget", () => {
    const { rad, rot } = formular(), win = fonster();
    vaktaSidan(rot, win);
    const e = { oldURL: "http://x/#/a", newURL: "http://x/#/b" };
    assert.equal(win.__ppLamnaVakt(e), false);
    rad.andrat(true);
    assert.equal(win.__ppLamnaVakt(e), true);
    assert.deepEqual(win.bytt, [7, "", "#/a"]);
    paSidan(ui.h("div"));
    assert.equal(win.__ppLamnaVakt(e), false);
  });
  it("bakåt som stoppas: webbläsaren går tillbaka till sidans eget steg, och stegen runt om är orörda", () => {
    const { rad, rot } = formular(), win = fonster(), gatt = [], lyssnar = {};
    win.navigation = { currentEntry: { key: "hem" }, traverseTo: (k) => (gatt.push(k), { finished: Promise.reject(new Error("avbröts")) }),
      addEventListener: (t, f) => (lyssnar[t] = f), removeEventListener: (t) => delete lyssnar[t] };
    const v = vaktaSidan(rot, win);
    const e = (oldURL, newURL) => ({ oldURL, newURL, stopp: 0, stopImmediatePropagation() { this.stopp++; } });
    rad.andrat(true);
    lyssnar.currententrychange({ from: { key: "sidan", index: 2, url: "http://x/#/a" } });
    const ut = e("http://x/#/a", "http://x/#/b");
    assert.equal(win.__ppLamnaVakt(ut), true);
    assert.deepEqual([gatt, win.bytt, ut.stopp], [["sidan"], undefined, 1]);
    // Ett steg till bakåt innan webbläsaren hann tillbaka: samma mål.
    win.location.hash = "#/c";
    lyssnar.currententrychange({ from: { key: "hem", index: 1, url: "http://x/#/b" } });
    assert.equal(win.__ppLamnaVakt(e("http://x/#/b", "http://x/#/c")), true);
    assert.deepEqual(gatt, ["sidan", "sidan"]);
    // Tillbaka på sidan: den ritas inte om, och varningen visas igen (rullningen har återställts). Sedan är inget osparat, och bakåt fungerar.
    document.activeElement = null;
    assert.equal(win.__ppLamnaVakt(e("http://x/#/c", "http://x/#/a")), true);
    assert.match(document.activeElement.textContent, /Spara/);
    rad.andrat(false);
    assert.equal(win.__ppLamnaVakt(e("http://x/#/a", "http://x/#/b")), false);
    v.stada();
    assert.deepEqual([win.__ppLamnaVakt, Object.keys(lyssnar), Object.keys(win.ls)], [null, [], []]);
  });
  it("sidan släpper förbi när den själv stänger en detalj, en gång, och när ingen är inloggad", () => {
    const { rad, rot } = formular(), win = fonster(), e = { oldURL: "http://x/#/a", newURL: "http://x/#/b" };
    let inne = true;
    const v = vaktaSidan(rot, win, () => inne);
    rad.andrat(true);
    v.slapp();
    assert.equal(win.__ppLamnaVakt(e), false);
    assert.equal(win.__ppLamnaVakt(e), true);
    inne = false;
    assert.equal(win.__ppLamnaVakt(e), false);
  });
  it("ett formulär med egna knappar stoppar så länge något är ifyllt, även när det är ihopfällt", () => {
    const falt = ui.h("input", {}), knapp = ui.h("button", {}, "Ge"), rensa = ui.h("button", {});
    const form = ui.h("div", {}, falt, knapp, rensa), rot = paSidan(ui.h("div", {}, ui.h("details", {}, form)));
    falt.value = "";
    const koll = egetFormular(form, { osparat: () => falt.value, knapp, rensa, text: "Ge mynten först." });
    assert.deepEqual([farLamna(rot), rensa.hidden], [true, true]);
    falt.value = "25";
    falt.dispatchEvent(new Handelse("input"));
    assert.deepEqual([harOsparat(rot), farLamna(rot), rensa.hidden], [true, false, false]);
    assert.match(form.textContent, /Ge mynten först/);
    assert.equal(document.activeElement, knapp);
    assert.equal(form.parentElement.open, true);
    falt.value = "";
    koll();
    assert.equal(farLamna(rot), true);
    assert.doesNotMatch(form.textContent, /Ge mynten först/);
  });
  it("under 1 100 px står beskedet i detaljerna som ligger framför, och knappen leder till ändringen", () => {
    const { rad } = formular(), falt = ui.h("input", {});
    const yta = ui.detaljyta({ lista: ui.h("div", {}, rad.el, ui.h("button", { "data-lu-valj": "shop" }, "Shoppen")), sidnamn: "Vad eleverna ser", visa: () => ({ rubrik: "Shoppen", innehall: falt }) });
    const rot = paSidan(yta.el), detalj = rot.querySelector(".lu-detalj");
    rot.querySelector(".lu-lista").getClientRects = () => (yta.vald ? [] : [1]);
    rad.andrat(true);
    yta.oppna("shop");
    falt.value = "halvskrivet";
    for (const _ of [1, 2]) assert.equal(farLamna(rot), false); // två försök: ett besked
    assert.equal(detalj.querySelectorAll(".kl-skymd").length, 1);
    assert.match(detalj.textContent, /inte är sparade på sidan bakom/);
    assert.deepEqual([document.activeElement.textContent, yta.vald, falt.value], ["Visa ändringarna", "shop", "halvskrivet"]);
    klick(document.activeElement);
    assert.equal(yta.vald, null);
    assert.match(document.activeElement.textContent, /Spara/);
  });
  it("är något osparat i detaljerna också säger de först vad det är", () => {
    const { rad } = formular(), falt = ui.h("input", {}), knapp = ui.h("button", {}, "Lägg till"), form = ui.h("div", {}, falt, knapp);
    const yta = ui.detaljyta({ lista: ui.h("div", {}, rad.el, ui.h("button", { "data-lu-valj": "ny" }, "Ny")), sidnamn: "Schema", visa: () => ({ rubrik: "Ny lektion", innehall: form }) });
    const rot = paSidan(yta.el);
    rot.querySelector(".lu-lista").getClientRects = () => [];
    rad.andrat(true);
    yta.oppna("ny");
    falt.value = "Matte";
    egetFormular(form, { osparat: () => falt.value, knapp, text: "Lägg till lektionen först." });
    assert.equal(farLamna(rot), false);
    assert.match(form.textContent, /Lägg till lektionen först/);
    assert.deepEqual([document.activeElement, rot.querySelectorAll(".kl-skymd").length], [knapp, 0]);
  });
  it("mynt som inte gick fram är inte givna, inte heller det föreslagna antalet", () => {
    const antal = ui.h("input", {}), knapp = ui.h("button", {}, "Ge");
    antal.value = "10";
    const ruta = ui.h("div", {}, antal, knapp), rot = paSidan(ui.h("div", {}, ruta));
    const given = vaktaMynt(ruta, antal, knapp);
    assert.equal(farLamna(rot), true);
    given(null);
    assert.equal(farLamna(rot), false);
    given(10);
    assert.equal(farLamna(rot), true);
  });
  it("att stänga fliken varnar bara när något är osparat", () => {
    const { rad, rot } = formular(), win = fonster();
    vaktaSidan(rot, win);
    let hindrad = 0;
    const e = { preventDefault: () => hindrad++ };
    win.ls.beforeunload(e);
    assert.equal(hindrad, 0);
    rad.andrat(true);
    win.ls.beforeunload(e);
    assert.equal(hindrad, 1);
  });
});

describe("när läraren lämnar Klassen", () => {
  it("sidan städas en gång när den har tagits bort, inte när något annat ändras", async () => {
    const { narBorta } = await import("../src/larare-klassen/sida.js");
    let ropa, kopplad = 0;
    globalThis.MutationObserver = class { constructor(f) { ropa = f; } observe(el, val) { kopplad++; assert.deepEqual(val, { childList: true }); } disconnect() { kopplad--; } };
    const sida = ui.h("div"), app = paSidan(ui.h("main", {}, sida));
    let stadat = 0;
    narBorta(sida, app, () => stadat++);
    ropa();
    assert.deepEqual([stadat, kopplad], [0, 1]);
    app.replaceChildren(ui.h("div"));
    ropa();
    assert.deepEqual([stadat, kopplad], [1, 0]);
  });
  it("vyn stänger den öppna sidan då, och alla fem sidorna har något att stänga med", () => {
    const las = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
    assert.match(las("teacher-mina-klasser.js"), /narBorta\(page, ctx\.app, \(\) => \{[^}]*oppnadSida\?\.stada\?\.\(\)/);
    for (const f of ["hur", "elever", "ser", "schema", "klasscentret"]) assert.match(las(`larare-klassen/${f}.js`), /\n {4}?stada(\(\) \{|:)|, stada: d\.stada \}/, f);
  });
});

describe("Sparat visas bara när allt i gruppen är sparat (F1)", () => {
  const grupp = (spara = async () => {}) => {
    const rutor = [ui.h("input", { type: "checkbox" }), ui.h("input", { type: "checkbox" })];
    rutor.forEach((r) => (r.checked = false));
    const lista = ui.h("div", {}, rutor), form = kryssform(lista, { spara });
    const kryssa = (i, ja) => { rutor[i].checked = ja; lista.dispatchEvent(new Handelse("change")); };
    const knapp = (text) => [...form.el.querySelectorAll("button")].find((b) => b.textContent.includes(text));
    return { rutor, form, el: ui.h("section", {}, lista, form.el), kryssa, tryck: async (t) => { knapp(t).dispatchEvent(new Handelse("click")); await lugn(); await lugn(); } };
  };
  const sparat = (g) => /Sparat/.test(g.form.el.textContent), osparat = (g) => /inte är sparade/.test(g.form.el.textContent);
  it("en ny ändring tar bort Sparat, och en grupp säger aldrig något om en annan", async () => {
    const a = grupp(), b = grupp(), rot = paSidan(ui.h("div", {}, a.el, b.el));
    a.kryssa(0, true);
    b.kryssa(1, true);
    await a.tryck("Spara");
    assert.deepEqual([sparat(a), osparat(a), sparat(b), osparat(b)], [true, false, false, true]);
    assert.equal(harOsparat(rot), true);
    a.kryssa(1, true);
    assert.deepEqual([sparat(a), osparat(a)], [false, true]);
    await b.tryck("Spara");
    assert.deepEqual([sparat(a), osparat(a), sparat(b), osparat(b)], [false, true, true, false]);
  });
  it("går det inte att spara står det inte Sparat, och ändringen ligger kvar", async () => {
    const g = grupp(async () => { throw new Error("nej"); });
    paSidan(g.el);
    g.kryssa(0, true);
    await g.tryck("Spara");
    assert.deepEqual([sparat(g), osparat(g), g.rutor[0].checked], [false, true, true]);
  });
  it("medan det sparas går inget att ändra, så att Sparat gäller det som syns", async () => {
    let klar;
    const g = grupp(() => new Promise((r) => (klar = r)));
    paSidan(g.el);
    g.kryssa(0, true);
    await g.tryck("Spara");
    assert.equal(g.rutor.every((r) => r.disabled), true);
    klar();
    await lugn();
    assert.deepEqual([g.rutor.some((r) => r.disabled), sparat(g)], [false, true]);
  });
});
