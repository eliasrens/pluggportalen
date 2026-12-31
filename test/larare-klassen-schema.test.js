// ============================================================================
// Klassen → Schema och fokus (#995): fokusläget och veckoschemat i mini-DOM:en, med
// Firebase som stubbe. Den rena logiken: klass-schema-larare.test.mjs, class-lock.test.js.
// Ren Node: node --test test/larare-klassen-schema.test.js
// ============================================================================

import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { installera, lugn, paSidan } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { doc } = await installera();
doc.getElementById = () => null; // skalets element (ui-grund.js) finns inte i mini-DOM:en
const { klassensVeckoschema } = await import("../src/teacher-class-schema.js");
const { klassensFokuslage } = await import("../src/teacher-class-lock.js");
const { farLamna } = await import("../src/larare-klassen/vakt.js");

const BIB = [{ id: "ma", name: "Matte", areas: [{ id: "tal", name: "Tal", exerciseTypes: ["quiz"], quiz: [{ q: "?", options: ["a", "b"], answer: 0 }] }] }, { id: "so", name: "SO", areas: [] }];
const delar = new Set(); // delarna med klockor som ska stanna, också när ett test faller
afterEach(() => { delar.forEach((d) => d.stada()); delar.clear(); });
const knappen = (rot, text) => [...rot.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
const vantaTills = async (klart) => { for (let i = 0; i < 50 && !klart(); i++) await lugn(); };

describe("veckoschemat", () => {
  const oppna = async (schema) => {
    const cls = { id: "4a", name: "4A", studentIds: [], ...(schema && { schema }) }, stangd = { n: 0 };
    const vy = { cls, nu: { oppen: null }, oppnad() {} };
    let n = 0;
    const s = await klassensVeckoschema(vy, BIB, { stang: () => stangd.n++, onChange: () => n++ });
    delar.add(s);
    const visa = (id) => { vy.nu.oppen = id; const p = s.panel(id); return p && paSidan(p.innehall[0]); };
    return { cls, s, visa, stangd, skrivningar: () => n };
  };
  const LEKTION = { id: "abc", dag: 2, start: "08:00", slut: "09:00", amne: "ma" };

  it("Lägg till: en lektion per dag i en skrivning, och nästa börjar där den slutade", async () => {
    const o = await oppna();
    const form = o.visa("ny");
    form.dispatchEvent(new Handelse("submit"));
    await vantaTills(() => o.stangd.n);
    assert.deepEqual(o.cls.schema.lektioner.map((l) => [l.dag, l.start, l.slut, l.amne]), [1, 2, 3, 4, 5].map((d) => [d, "08:00", "09:00", "ma"]));
    assert.deepEqual([o.skrivningar(), o.stangd.n], [1, 1]);
    assert.equal(o.s.el.querySelectorAll(".kl-lektion").length, 5);
    assert.deepEqual([...o.visa("ny").querySelectorAll("input")].slice(0, 2).map((i) => i.value), ["09:00", "10:00"]);
  });
  it("en krock sparas inte: formuläret är kvar med förklaringen", async () => {
    const o = await oppna({ pa: true, lektioner: [LEKTION], koppling: {} });
    const form = o.visa("ny");
    form.dispatchEvent(new Handelse("submit"));
    await vantaTills(() => form.querySelector(".lu-fel").textContent);
    assert.match(form.querySelector(".lu-fel").textContent, /krockar med Matte 8\.00–9\.00 på tisdag/);
    assert.deepEqual([o.skrivningar(), o.stangd.n, o.cls.schema.lektioner.length], [0, 0, 1]);
  });
  it("Ta bort tar bara den lektionen; en lektion som inte finns öppnas inte", async () => {
    const o = await oppna({ pa: true, lektioner: [LEKTION, { ...LEKTION, id: "def", dag: 3 }], koppling: {} });
    assert.equal(o.s.panel("borta"), null);
    knappen(o.visa("abc"), "Ta bort").click();
    await vantaTills(() => o.stangd.n);
    assert.deepEqual(o.cls.schema.lektioner.map((l) => l.id), ["def"]);
    assert.equal(o.cls.schema.pa, true);
  });
  it("ändrat men inte sparat: man får inte gå vidare förrän man sparar eller avbryter", async () => {
    const o = await oppna({ pa: true, lektioner: [LEKTION], koppling: {} });
    const form = o.visa("abc"), rot = paSidan(form);
    const rot2 = rot.parentNode;
    assert.equal(farLamna(rot2), true);
    form.querySelectorAll("input")[1].value = "09:30";
    form.dispatchEvent(new Handelse("input"));
    assert.equal(farLamna(rot2), false);
    assert.match(form.querySelector(".lu-fel").textContent, /Spara eller avbryt innan du går vidare/);
    knappen(form, "Avbryt").click();
    assert.equal(farLamna(rot2), true);
    assert.equal(o.skrivningar(), 0);
  });
});

describe("fokusläget", () => {
  it("Lås klassen, Uppdatera låset och Lås upp nu; läget just nu följer med", async () => {
    const cls = { id: "4a", name: "4A", studentIds: [] };
    let n = 0;
    const f = await klassensFokuslage(cls, BIB, { onChange: () => n++ });
    delar.add(f);
    paSidan(f.el);
    const nu = () => f.el.querySelector(".kl-nu-text").textContent;
    assert.equal(nu(), "Klassen är inte låst");
    const till = new Date(Date.now() + 3600000);
    if (till.getDate() !== new Date().getDate()) return; // sista timmen på dygnet: inget senare klockslag i dag
    f.el.querySelector("select").value = "omrade:ma/tal";
    f.el.querySelector("input").value = till.toTimeString().slice(0, 5);
    knappen(f.el, "Lås klassen").click();
    await vantaTills(() => cls.lock);
    await lugn();
    assert.deepEqual([cls.lock.mal.typ, cls.lock.mal.id, n], ["omrade", "ma/tal", 1]);
    assert.match(nu(), /^Låst till Tal till \d\d:\d\d$/);
    assert.ok(knappen(f.el, "Uppdatera låset"));
    knappen(f.el, "Lås upp nu").click();
    await vantaTills(() => !cls.lock);
    await lugn();
    assert.deepEqual([nu(), n], ["Klassen är inte låst", 2]);
  });
});
