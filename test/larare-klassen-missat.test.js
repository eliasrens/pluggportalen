// ============================================================================
// Klassen (#995): det här sparades inte. Rutan längst ned säger vilket val det var när läraren
// inte ser det längre, och sidornas listor följer det som är sparat (synka).
// Ren Node: node --test test/larare-klassen-missat.test.js
// ============================================================================

import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { installera, klick, lugn, paSidan, tryck } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { ui, doc } = await installera();
doc.getElementById = () => null;
Object.assign(globalThis.window, { addEventListener() {}, removeEventListener() {} });
const { iTur } = await import("../src/larare-klassen/tur.js");
const { kryssform } = await import("../src/larare-klassen/kryss.js");
const { direktval } = await import("../src/larare-klassen/direktval.js");

const cls = { id: "4a", name: "4A" };
const nej = async () => { throw new Error("Nätet är borta."); };
const ruta = () => doc.body.querySelector(".kl-missat");
const stang = () => ruta().querySelector("button");

describe("ett val som inte sparades", () => {
  afterEach(() => { if (ruta()) klick(stang()); });
  it("läraren är kvar: sidan säger det själv, och ingen ruta visas", async () => {
    const knapp = paSidan(ui.h("button", {}, "Slå på"));
    await assert.rejects(iTur(cls, nej, { vad: "Matchdagen för Alva", vid: knapp }), /Nätet/);
    assert.equal(ruta(), null);
  });
  it("läraren har gått: rutan säger vilket val, i vilken klass och varför, tills den stängs", async () => {
    const knapp = paSidan(ui.h("button", {}, "Slå på")), missar = [];
    for (const vad of ["Matchdagen för Alva", "Shoppen av"]) missar.push(iTur(cls, nej, { vad, vid: knapp }).catch(() => {}));
    const kvar = ui.h("button", {}, "Hem");
    paSidan(kvar);
    await Promise.all(missar);
    assert.equal(ruta().querySelector("[role=alert]").querySelectorAll("p").length, 2);
    assert.match(ruta().textContent, /Sparades inte för 4A: Matchdagen för Alva\. .*Nätet är borta.*Sparades inte för 4A: Shoppen av\./);
    ruta().dispatchEvent(new Handelse("focusin", { relatedTarget: kvar }));
    stang().focus();
    klick(stang());
    assert.equal(ruta(), null);
    assert.equal(doc.activeElement, kvar);
  });
  it("valet finns kvar på sidan men syns inte: rutan visas. Esc stänger den", async () => {
    const knapp = paSidan(ui.h("button", {}, "Slå på"));
    knapp.getClientRects = () => [];
    await iTur(cls, nej, { vad: "Områden", vid: knapp }).catch(() => {});
    assert.match(ruta().textContent, /Områden/);
    stang().focus();
    assert.equal(tryck("Escape", ruta()).defaultPrevented, true);
    assert.equal(ruta(), null);
  });
});

describe("något sparades från en sida som läraren har lämnat", () => {
  const grupp = () => {
    const rutor = ["a", "b"].map((v) => ui.h("input", { type: "checkbox", value: v }));
    rutor.forEach((r) => (r.checked = false));
    const lista = ui.h("div", {}, rutor), form = kryssform(lista, { spara: async () => {} });
    paSidan(ui.h("div", {}, lista, form.el));
    return { rutor, form, kryssa: (i, ja) => { rutor[i].checked = ja; lista.dispatchEvent(new Handelse("change")); }, kryss: () => rutor.map((r) => r.checked) };
  };
  it("kryssen följer med när läraren inte har ändrat något", () => {
    const g = grupp();
    g.form.synka((r) => r === g.rutor[1]);
    assert.deepEqual([g.kryss(), g.form.osparat()], [[false, true], false]);
  });
  it("har läraren ändrat står kryssen kvar som osparade, och Ångra ger det som är sparat", async () => {
    const g = grupp();
    g.kryssa(0, true);
    g.form.synka((r) => r === g.rutor[1]);
    assert.deepEqual([g.kryss(), g.form.osparat()], [[true, false], true]);
    klick([...g.form.el.querySelectorAll("button")].find((b) => /Ångra/.test(b.textContent)));
    await lugn();
    assert.deepEqual([g.kryss(), g.form.osparat()], [[false, true], false]);
  });
  it("ett val som just sparas ligger kvar, och går det fel visas det som är sparat", async () => {
    let visat = 4, avsluta;
    const falt = paSidan(ui.h("div")), sparade = [];
    const v = direktval(falt, { las: () => visat, satt: (n) => (visat = n), spara: (n) => { sparade.push(n); return new Promise((ja, fel) => (avsluta = { ja, fel })); } });
    v.satt(5);
    assert.equal(visat, 5);
    visat = 7;
    falt.dispatchEvent(new Handelse("change"));
    v.satt(6);
    assert.equal(visat, 7);
    avsluta.fel(new Error("nej"));
    await lugn();
    assert.deepEqual([visat, sparade], [6, [7]]);
  });
});
