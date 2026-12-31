// #804 tester: kantfall för sidorna under Klassen (ren logik, utan webbläsare).
import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { KLASSEN_BASE, klassHash, laddningar, startVal } from "../src/teacher-mina-val.js";
import { filtreraKlasser, hittaKlass, saveClass } from "../src/teacher-classes-store.js";

const KL = [{ id: "a1", name: "4A", order: 1 }, { id: "b2", name: "4B", order: 2 }, { id: "c3", order: 3 }, { id: "d4", name: null, order: 4 }];
const q = (s) => new URLSearchParams(s);
let statsAv;
before(async () => {
  installeraFirebaseStubbe();
  installeraWebbStubbe();
  statsAv = await import("../src/teacher-stats-av.js");
});

describe("startVal – konstiga indata", () => {
  it("tom/blank/okänd ?klass= och sparad klass som inte finns → första klassen", () => {
    for (const k of ["", "%", "NOPE", "4"]) {
      saveClass("borta");
      assert.equal(startVal(KL, { sida: "hur", query: q(`klass=${k}`) }).id, "a1", k);
    }
    saveClass(null);
  });
  // #804 F2: blankt ?klass=%20 matchade en klass utan namn – nu ignoreras det (sparad → första).
  it("blankt ?klass= ignoreras även när en klass saknar namn", () => {
    assert.equal(startVal(KL, { sida: "hur", query: q("klass=%20") }).id, "a1");
    saveClass("b2");
    assert.equal(startVal(KL, { sida: "hur", query: q("klass=%20%20") }).id, "b2");
    saveClass(null);
    assert.equal(startVal(KL, { sida: "hur", query: q("klass=%204B%20") }).id, "b2");
    assert.equal(hittaKlass(KL, "   "), null);
  });
  it("okänd ?del= ignoreras, och ?oppen= gäller bara Avancerat på Vad eleverna ser", () => {
    for (const del of ["__proto__", "constructor", "live"]) assert.equal(startVal(KL, { sida: "ser", query: q(`del=${del}`) }).del, null, del);
    assert.equal(startVal(KL, { sida: "ser", query: q("oppen=toString") }).oppen, null);
    assert.equal(startVal(KL, { sida: "hur", query: q("oppen=lagen") }).oppen, null);
    assert.deepEqual(startVal(KL, { sida: "ser", query: q("del=omraden&oppen=lagen") }), { id: "a1", del: "omraden", oppen: "lagen" });
  });
  it("del: URL slår sparad underflik; ingen klass → id null utan krasch", () => {
    assert.equal(startVal(KL, { sida: "hur", query: q("del=live"), statsSaved: "prov" }).del, "live");
    assert.equal(startVal(KL, { sida: "hur", statsSaved: "prov" }).del, "prov");
    assert.deepEqual(startVal([], { sida: "ser", query: q("klass=x") }), { id: null, del: null, oppen: null });
  });
  it("klass utan namn kan väljas på id och sökas", () => {
    assert.equal(hittaKlass(KL, "c3").id, "c3");
    assert.deepEqual(filtreraKlasser(KL, "c3").map((c) => c.id), ["c3"]);
    assert.equal(filtreraKlasser(KL, "  ").length, 4);
  });
});

describe("klassHash", () => {
  it("kodar id med specialtecken och tål tillbaka-tolkning", () => {
    const id = "klass å&=? 1";
    const h = klassHash(id, "hur", { del: "live" });
    assert.ok(h.startsWith(`${KLASSEN_BASE}/hur?`));
    assert.equal(new URLSearchParams(h.split("?")[1]).get("klass"), id);
    assert.equal(startVal([{ id, name: "x" }], { sida: "hur", query: new URLSearchParams(h.split("?")[1]) }).id, id);
  });
  it("en underflik hör bara till Hur går det?; utan klass ingen ?klass=", () => {
    assert.ok(!klassHash("a1", "ser", { del: "live" }).includes("del="));
    assert.equal(klassHash(null, "hur", { del: "live" }), `${KLASSEN_BASE}/hur?del=live`);
  });
});

describe("laddningen av en sida under Klassen", () => {
  it("klassen byts i menyn medan sidan laddar: adressen ändras, och laddningen gäller ändå", () => {
    let adress = "#/larare/klassen/hur?klass=4b";
    const galler = laddningar(() => adress)();
    adress = "#/larare/klassen/hur?klass=5d";
    assert.equal(galler(), true);
  });
  it("två laddningar: bara den senaste monteras, även när man gått ut och in på samma sida", () => {
    let adress = "#/larare/klassen/hur";
    const ny = laddningar(() => adress);
    const forsta = ny();
    adress = "#/larare/hem";
    assert.equal(forsta(), false, "man har lämnat Klassen");
    adress = "#/larare/klassen/hur";
    const andra = ny();
    assert.deepEqual([forsta(), andra()], [false, true]);
  });
  it("en annan sida under Klassen, utan ny laddning: den gamla skriver inte över adminbeskedet", () => {
    let adress = "#/larare/klassen/hur?klass=4b";
    const galler = laddningar(() => adress)();
    adress = "#/larare/klassen/klasscentret";
    assert.equal(galler(), false);
  });
});

describe("modulAv", () => {
  it("opt-in (schack, Ekvationsresan) = av utan enabledModules; hidden slår enabled; skräp tolereras", () => {
    for (const id of ["schack", "ekvationsresan", "hittaratt"]) {
      assert.equal(statsAv.modulAv({}, id), true, id);
      assert.equal(statsAv.modulAv({ enabledModules: [id] }, id), false, id);
      assert.equal(statsAv.modulAv({ enabledModules: [id], hiddenModules: [id] }, id), true, id);
    }
    assert.equal(statsAv.modulAv({ hiddenModules: "x", enabledModules: null }, "plugga"), false);
    assert.equal(statsAv.modulAv({ hiddenModules: ["brakresan"] }, "brakresan"), true);
    assert.equal(statsAv.modulAv(undefined, "brakresan"), false);
    assert.equal(statsAv.modulAv({}, "finns-inte"), false);
    assert.equal(statsAv.modulAv({}, "prov"), false);
  });
});
