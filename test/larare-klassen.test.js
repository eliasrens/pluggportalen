// ============================================================================
// Sidorna under Klassen (#995): adressen till en öppen detalj, varningen för osparade
// ändringar, och val som sparas direkt. Körs i mini-DOM:en; hela sidorna:
// preview/preview-hem.html.
// Ren Node: node --test test/larare-klassen.test.js
// ============================================================================

import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { installera, lugn, paSidan } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { ui } = await installera();
const { klassHash, startVal } = await import("../src/teacher-mina-val.js");
const { adressPaPlats } = await import("../src/larare-ram/klassadress.js");
const { farLamna, harOsparat, vaktaSidan } = await import("../src/larare-klassen/vakt.js");
const { direktval } = await import("../src/larare-klassen/direktval.js");
const { stickerUt } = await import("../src/larare-klassen/oversikt.js");
const { iTur, nyaModuler } = await import("../src/larare-klassen/moduler.js");

const val = (sida, q) => startVal([{ id: "4a", name: "4A" }], { sida, query: new URLSearchParams(q) });

describe("adressen till en öppen detalj", () => {
  it("elev och oppen följer med i adressen och läses tillbaka", () => {
    assert.equal(klassHash("4a", "elever", { elev: "e1" }), "#/larare/klassen/elever?klass=4a&elev=e1");
    assert.equal(val("elever", "klass=4a&elev=e1").elev, "e1");
    assert.equal(val("elever", "klass=4a&oppen=klassen").oppen, "klassen");
  });
  it("en sida som inte kan öppna eleven eller nyckeln bryr sig inte om den", () => {
    assert.equal("elev" in val("schema", "klass=4a&elev=e1"), false);
    assert.equal(val("elever", "klass=4a&oppen=toString").oppen, null);
  });
  it("detaljen följer inte med till en annan klass", () => {
    assert.equal(adressPaPlats("#/larare/klassen/elever?klass=4a&elev=e1", "4b"), "#/larare/klassen/elever?klass=4b");
    assert.equal(adressPaPlats("#/larare/klassen/ser?klass=4a&del=spel&oppen=schack", "4b"), "#/larare/klassen/ser?klass=4b&del=spel");
  });
});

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

describe("ett val som sparas direkt", () => {
  function falt(spara) {
    const st = { visat: 4 }, sparat = [], el = paSidan(ui.h("div"));
    const v = direktval(el, { las: () => st.visat, satt: (n) => (st.visat = n), spara: async (n) => { sparat.push(n); return spara?.(n); } });
    return { st, sparat, v, valj: (n, tangent) => { el.dispatchEvent(new Handelse(tangent ? "keydown" : "pointerdown")); st.visat = n; el.dispatchEvent(new Handelse("change")); } };
  }
  it("med musen: en skrivning genast", async () => {
    const f = falt();
    f.valj(6);
    await lugn();
    assert.deepEqual(f.sparat, [6]);
    assert.match(f.v.kvitto.textContent, /Sparat/);
  });
  it("med piltangenterna: en skrivning när man stannat, eller när ytan stängs", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    try {
      const f = falt();
      for (const n of [5, 6, 7]) f.valj(n, true);
      assert.deepEqual(f.sparat, []);
      mock.timers.tick(701);
      assert.deepEqual(f.sparat, [7]);
      const g = falt();
      g.valj(5, true);
      g.v.spola();
      assert.deepEqual(g.sparat, [5]);
      g.v.spola();
      assert.deepEqual(g.sparat, [5]);
    } finally { mock.timers.reset(); }
  });
  it("går det fel hoppar valet tillbaka och felet förklaras", async () => {
    const f = falt(() => { throw new Error("nej"); });
    f.valj(9);
    await lugn();
    assert.equal(f.st.visat, 4);
    assert.match(f.v.fel.textContent, /Det gick inte att spara/);
    f.v.spola();
    assert.deepEqual(f.sparat, [9]);
  });
  it("ett nytt val medan det förra sparas tas efteråt, ett i taget", async () => {
    let slapp; const f = falt((n) => n === 5 && new Promise((r) => (slapp = r)));
    f.valj(5);
    f.valj(8);
    assert.deepEqual(f.sparat, [5]);
    slapp();
    await lugn();
    assert.deepEqual(f.sparat, [5, 8]);
  });
});

describe("det som sticker ut (Hur går det?)", () => {
  const NU = Date.UTC(2026, 11, 31), for_ = (d) => ({ seconds: (NU - d * 86_400_000) / 1000 });
  const spelat = (r, t, dagar, kat = "fakta") => ({ vikingar: { quiz: { stars: 2, completed: true, plays: 1, lastPlayed: for_(dagar), cat: { [kat]: { r, t } } } } });
  const klass = ["a", "b", "c", "d", "e"].map((id) => ({ id, namn: id.toUpperCase() }));
  it("elever som behöver hjälp, inte har spelat, inte har börjat eller kommit långt", () => {
    const u = stickerUt(klass, new Map([["a", spelat(8, 20, 1)], ["b", spelat(19, 20, 20, "analys")], ["c", spelat(1, 5, 2)], ["d", {}]]), NU);
    assert.deepEqual(u.rader.map((r) => [r.rubrik, r.elever.map((e) => `${e.id} ${e.info}`.trim())]), [
      ["Under 50 % rätt", ["a 40 %"]], // c har svarat på för få frågor
      ["Inte spelat på två veckor", ["b 20 dagar"]],
      ["Har inte börjat", ["d", "e"]],
      ["Minst 85 % rätt", ["b 95 %"]],
    ]);
    assert.deepEqual([u.aktiva, u.antal, u.svagast.pct], [2, 5, 36]);
  });
  it("ingenting att visa: inga rader", () => assert.deepEqual(stickerUt([], new Map(), NU).rader, []));
});

describe("slå på och av en del för klassen", () => {
  it("rör bara delen man ändrar; en del som är av som standard står i enabledModules", () => {
    const cls = { hiddenModules: ["shop"], enabledModules: ["ekvationsresan"] };
    assert.deepEqual(nyaModuler(cls, { lasresan: false }), { hidden: ["shop", "lasresan"], enabled: ["ekvationsresan"] });
    assert.deepEqual(nyaModuler(cls, { shop: true, schack: true }), { hidden: [], enabled: ["ekvationsresan", "schack"] });
    assert.deepEqual(nyaModuler(cls, { ekvationsresan: false }), { hidden: ["shop"], enabled: [] });
    assert.deepEqual(nyaModuler({ hiddenModules: ["schack"], enabledModules: ["schack"] }, { schack: true }), { hidden: [], enabled: ["schack"] });
  });
  it("snabba klick sparas i tur och ordning, också efter ett fel", async () => {
    const cls = { id: "k" }, ut = [];
    const steg = (n, fel) => () => new Promise((ja, nej) => setTimeout(() => { ut.push(n); fel ? nej(new Error(n)) : ja(n); }, 5 - n));
    const svar = await Promise.allSettled([iTur(cls, steg(1)), iTur(cls, steg(2, true)), iTur(cls, steg(3))]);
    assert.deepEqual([ut, svar.map((s) => s.status)], [[1, 2, 3], ["fulfilled", "rejected", "fulfilled"]]);
  });
});

describe("flikar med ett val bredvid", () => {
  it("ett id utanför raden: ingen flik är vald, men den första går att nå med Tab", () => {
    const f = ui.flikar({ namn: "Del", val: [{ id: "a", text: "A" }, { id: "b", text: "B" }], vald: "spel", rita: (id) => ui.h("p", {}, id) });
    const knappar = () => f.el.querySelectorAll("[role=tab]").map((k) => [k.getAttribute("aria-selected"), k.getAttribute("tabindex")]);
    assert.deepEqual(knappar(), [["false", "0"], ["false", "-1"]]);
    assert.equal(f.panel.textContent, "spel");
    f.byt("b");
    assert.deepEqual(knappar(), [["false", "-1"], ["true", "0"]]);
    assert.ok(f.panel.getAttribute("aria-labelledby"));
  });
});
