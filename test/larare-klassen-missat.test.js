// ============================================================================
// Klassen (#995): det här sparades inte. Rutan längst ned säger vilket val det var när läraren
// inte ser det längre, och sidornas listor följer det som är sparat (synka).
// Ren Node: node --test test/larare-klassen-missat.test.js
// ============================================================================

import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { installera, klick, lugn, paSidan, tryck } from "./helpers/larare-ui-dom.js";
import { bytKonto } from "./helpers/firebase-stub-loader.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { ui, doc } = await installera();
doc.getElementById = () => null;
Object.assign(globalThis.window, { addEventListener() {}, removeEventListener() {} });
const { iTur } = await import("../src/larare-klassen/tur.js");
const { kryssform } = await import("../src/larare-klassen/kryss.js");
const { direktval } = await import("../src/larare-klassen/direktval.js");
const { signOutCurrent } = await import("../src/auth.js");
await bytKonto(null); // uppstarten
await bytKonto({ uid: "larare-1" });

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
  it("en nivå som sparas utan kön: rutan säger vilken nivå och vilken elev", async () => {
    const falt = paSidan(ui.h("div"));
    let visat = 4, avsluta;
    direktval(falt, { las: () => visat, satt: (n) => (visat = n), cls, vad: (n) => `nivå ${n} i Läsresan för Alva`, spara: () => new Promise((_, fel) => (avsluta = fel)) });
    visat = 5;
    falt.dispatchEvent(new Handelse("change"));
    paSidan(ui.h("p"));
    avsluta(new Error("Nätet är borta."));
    await lugn();
    assert.match(ruta().textContent, /Sparades inte för 4A: nivå 5 i Läsresan för Alva\. .*Nätet är borta/);
  });
});

describe("läraren loggar ut (#999)", () => {
  const missa = () => iTur(cls, nej, { vad: "Matchdagen för Alva", vid: null }).catch(() => {});
  it("rutan som står framme försvinner", async () => {
    await missa();
    assert.ok(ruta());
    signOutCurrent();
    assert.equal(ruta(), null);
    await bytKonto({ uid: "larare-1" });
  });
  it("en sparning som misslyckas sedan visas inte, varken på inloggningen eller för nästa lärare", async () => {
    for (const nasta of [null, { uid: "larare-2" }]) {
      const miss = missa();
      signOutCurrent();
      if (nasta) await bytKonto(nasta);
      await miss;
      assert.equal(ruta(), null);
      await bytKonto({ uid: "larare-1" });
    }
  });
  it("det som är kvar i kön skrivs inte som nästa lärare", async () => {
    const skrivna = [];
    let slapp;
    const forsta = iTur(cls, () => new Promise((r) => (slapp = r)));
    const andra = iTur(cls, async () => skrivna.push("andra")).catch((e) => e.message);
    await lugn();
    signOutCurrent();
    await bytKonto({ uid: "larare-2" });
    const ny = iTur(cls, async () => skrivna.push("ny")); // väntar inte på den förra lärarens kö
    await ny;
    slapp();
    await forsta;
    assert.match(await andra, /loggat ut/);
    assert.deepEqual(skrivna, ["ny"]);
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
