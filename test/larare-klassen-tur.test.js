// ============================================================================
// Klassen (#995): klassens listor och kartor skrivs hela, så sparningarna går i tur och ordning.
// Körs mot förhandsvisningarnas minnes-Firestore med 20 ms per svar; i webbläsaren:
// admin/qa-mina-klasser-e2e.mjs.
// Ren Node: node --test test/larare-klassen-tur.test.js
// ============================================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";

const fs = await installeraMinnesFirestore();
const { allaSparade, folj, iTur, narSparat, sparar, vantaMed, vantar } = await import("../src/larare-klassen/tur.js");
const { sparaAnpassning, sparaElevModuler } = await import("../src/matchdagen/md-inst-data.js");
const { andraKlassensElever } = await import("../src/teacher-class-accounts.js");

const MD = ["matchdagen"];
const klass = async (falt) => {
  await fs.setDoc(fs.doc(fs.db, "classes/tur"), falt);
  return { id: "tur", ...structuredClone(falt) };
};

describe("två sparningar samtidigt", () => {
  before(() => (globalThis.__ppStub.fordrojning = 20));
  it("Matchdagen för en elev och för valda elever: båda finns kvar", async () => {
    const cls = await klass({ studentIds: ["hugo", "ines", "jonas"] });
    await Promise.all([
      iTur(cls, () => sparaAnpassning(cls, "hugo", { pa: true, inst: null })),
      iTur(cls, () => sparaElevModuler(cls, ["ines", "jonas"], true)),
    ]);
    assert.deepEqual(fs.las("classes/tur").elevModuler, { hugo: MD, ines: MD, jonas: MD });
    assert.deepEqual(cls.elevModuler, { hugo: MD, ines: MD, jonas: MD });
  });
  it("två elever tas ur klassen och en läggs till: listan stämmer", async () => {
    const cls = await klass({ studentIds: ["a", "b", "c"] });
    const utan = (x) => (ids) => ids.filter((id) => id !== x);
    await Promise.all([andraKlassensElever(cls, utan("a")), andraKlassensElever(cls, utan("b")), andraKlassensElever(cls, (ids) => [...ids, "d"])]);
    assert.deepEqual(fs.las("classes/tur").studentIds, ["c", "d"]);
    assert.deepEqual(cls.studentIds, ["c", "d"]);
  });
  it("går en sparning fel körs nästa ändå, på det som faktiskt är sparat", async () => {
    const cls = await klass({ studentIds: ["a", "b"] });
    const [fel] = await Promise.allSettled([andraKlassensElever(cls, () => { throw new Error("nej"); }), andraKlassensElever(cls, (ids) => ids.filter((id) => id !== "b"))]);
    assert.equal(fel.status, "rejected");
    assert.deepEqual(fs.las("classes/tur").studentIds, ["a"]);
  });
});

describe("läraren går och kommer tillbaka medan det sparas", () => {
  const FORDROJNING = 40;
  before(() => (globalThis.__ppStub.fordrojning = FORDROJNING));
  const pa = (cls, uid) => iTur(cls, () => sparaElevModuler(cls, [uid], true));
  const las = async () => ({ id: "tur", ...(await fs.getDoc(fs.doc(fs.db, "classes/tur"))).data() });

  it("inget väntar: ingen väntan. Annars tills allt är klart, också när något gick fel", async () => {
    assert.equal(vantar(), false);
    const cls = await klass({ studentIds: ["a", "b"] }), borjan = Date.now();
    const sparningar = Promise.allSettled([pa(cls, "a"), iTur(cls, async () => { throw new Error("nej"); }), pa(cls, "b")]);
    assert.deepEqual([vantar(), vantar("tur"), vantar("annan")], [true, true, false]);
    await allaSparade(5000);
    assert.deepEqual([vantar(), Date.now() - borjan < 2000], [false, true]);
    assert.deepEqual(Object.keys((await las()).elevModuler), ["a", "b"]);
    await sparningar;
  });
  it("tiden tar slut: sidan slipper vänta mer, och det som väntar sparas ändå", async () => {
    const cls = await klass({ studentIds: ["a"] });
    let slapp;
    const sen = iTur(cls, () => new Promise((r) => (slapp = r))), borjan = Date.now();
    await allaSparade(60);
    assert.equal(vantar("tur"), true);
    assert.ok(Date.now() - borjan < 1500);
    slapp();
    await sen;
    assert.equal(vantar("tur"), false);
  });
  it("sidan öppnades före den sena sparningen: den får veta det, och nästa ändring skriver inte över den", async () => {
    const forr = await klass({ studentIds: ["a", "b", "c"] });
    const sent = Promise.all([pa(forr, "a"), pa(forr, "b")]);
    const ny = await las(); // läst innan något var sparat
    assert.equal(ny.elevModuler, undefined);
    const fick = [], sluta = narSparat((id, nytt) => { fick.push(id); Object.assign(ny, nytt); });
    await Promise.all([sent, pa(ny, "c")]);
    sluta();
    assert.deepEqual(fs.las("classes/tur").elevModuler, { a: MD, b: MD, c: MD });
    assert.deepEqual(ny.elevModuler, { a: MD, b: MD, c: MD });
    assert.deepEqual(fick, ["tur", "tur", "tur"]);
  });
  it("två olika listor i samma kö rör inte varandra, och en ny kö börjar från det som är läst", async () => {
    const forr = await klass({ studentIds: ["a", "b"] }), ny = await las();
    await Promise.all([andraKlassensElever(forr, () => ["a"]), pa(ny, "a")]);
    assert.deepEqual([fs.las("classes/tur").studentIds, fs.las("classes/tur").elevModuler], [["a"], { a: MD }]);
    const senare = await klass({ studentIds: ["x"] });
    await andraKlassensElever(senare, (ids) => [...ids, "y"]);
    assert.deepEqual(fs.las("classes/tur").studentIds, ["x", "y"]);
  });
  it("en sen sparning som går fel ändrar inget, och nästa körs ändå", async () => {
    const forr = await klass({ studentIds: ["a", "b"] });
    const fel = iTur(forr, async () => { throw new Error("nej"); }).catch((e) => e.message);
    const ny = await las();
    await pa(ny, "b");
    assert.equal(await fel, "nej");
    assert.deepEqual(fs.las("classes/tur").elevModuler, { b: MD });
  });
});

describe("utloggning och stängd flik medan något sparas (#999)", () => {
  const vila = (ms) => new Promise((r) => setTimeout(r, ms));
  const FLIKEN = { lyssnar: 0, addEventListener: (t) => t === "beforeunload" && (FLIKEN.lyssnar = 1), removeEventListener: (t) => t === "beforeunload" && (FLIKEN.lyssnar = 0) };
  let forr;
  before(() => { globalThis.__ppStub.fordrojning = 40; forr = globalThis.window; globalThis.window = FLIKEN; });
  after(() => { globalThis.window = forr; });

  it("fyra snabba val i kön: utloggningen väntar tills alla har kommit fram", async () => {
    const { sparaKlart } = await import("../src/larare-ram/utloggning.js");
    const cls = await klass({ studentIds: ["a", "b", "c", "d"] });
    const val = ["a", "b", "c", "d"].map((uid) => iTur(cls, () => sparaElevModuler(cls, [uid], true)));
    await sparaKlart({ spara() {}, vantaPaSkrivningar: () => allaSparade(3000), tak: 3000 });
    assert.deepEqual(Object.keys(fs.las("classes/tur").elevModuler), ["a", "b", "c", "d"]);
    await Promise.all(val);
  });
  it("menyn väntar på kön innan den frågar databasen", () => {
    const kod = readFileSync(new URL("../src/larare-ram/ram.js", import.meta.url), "utf8");
    assert.match(kod, /await allaSparade\(TAK_MS\);[^\n]*\n\s*await firestore\.waitForPendingWrites/);
  });
  it("det som sparas utan kön väntas också in, och ett val som väntar på nästa tangent sparas genast", async () => {
    let klart = 0, sluta;
    folj(vila(60).then(() => klart++));
    sluta = vantaMed(() => { sluta(); folj(vila(30).then(() => klart++)); });
    await allaSparade(3000);
    assert.deepEqual([klart, sparar()], [2, false]);
  });
  it("webbläsaren varnar bara så länge något sparas, också när det går fel", async () => {
    const cls = await klass({ studentIds: ["a"] });
    assert.equal(FLIKEN.lyssnar, 0);
    const val = iTur(cls, async () => { throw new Error("nej"); }).catch(() => {});
    assert.equal(FLIKEN.lyssnar, 1);
    await val;
    await vila(0);
    assert.equal(FLIKEN.lyssnar, 0);
    const annat = folj(vila(10));
    assert.equal(FLIKEN.lyssnar, 1);
    await annat;
    await vila(0);
    assert.equal(FLIKEN.lyssnar, 0);
  });
});

it("ingen under Klassen skriver klassens listor eller schemat utanför kön", () => {
  const src = new URL("../src/", import.meta.url);
  const filer = [...["", "larare-klassen/", "matchdagen/larare/"].flatMap((d) => readdirSync(new URL(d, src)).filter((f) => f.endsWith(".js")).map((f) => d + f))]
    .filter((f) => !/^data|^teacher-classes-create/.test(f)); // Admin → Skapa klass: klassen finns inte än
  for (const f of filer) {
    readFileSync(new URL(f, src), "utf8").split("\n").forEach((rad, i, alla) => {
      if (/\b(sparaAnpassning|sparaElevModuler|sparaKlassPa|sparaKlass|setClassStudents|setClassAssignments|setClassAreaModes|setClassHiddenVillages|setClassHiddenModules|setClassSchema)\(/.test(rad) && !/^\s*(\/\/|\*)/.test(rad)) {
        assert.match(alla.slice(Math.max(0, i - 4), i + 1).join("\n"), /iTur\(cls|klassensTur\(cls/, `${f}:${i + 1}`);
      }
    });
  }
});
