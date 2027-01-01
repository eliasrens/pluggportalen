// Besöket i 3D (#1020): bara elever i den egna klassen, och ett sent svar om klassen flyttar aldrig någon.
// Kör: node --test test/rum3d-besok-klass.test.js
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, fs, data, clearClassCache, pageElevKlasskamrat;
before(async () => {
  rigg = await skapaSidRigg();
  ({ fs } = rigg.data);
  data = await import("../src/data.js");
  ({ clearClassCache } = await import("../src/data-classes.js"));
  ({ pageElevKlasskamrat } = await import("../src/pages-klasskamrat.js"));
});
beforeEach(async () => {
  rigg.data.sparrLas = null;
  data.clearStudentDataCache();
  clearClassCache();
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bilal"] });
  await fs.setDoc(fs.doc(fs.db, "classes", "5b"), { name: "5B", studentIds: ["cleo"] });
  for (const [id, namn] of [["alva", "Alva"], ["bilal", "Bilal"], ["cleo", "Cleo"]]) {
    await fs.setDoc(fs.doc(fs.db, "students", id), { namn, username: id, classIds: [id === "cleo" ? "5b" : "4a"] });
    await rigg.data.satt(id, { avatarId: "fox", ownedItems: [], room: { placements: {}, tre: { v: 1, saker: {}, djur: {} } } });
  }
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

test("en elev i en annan klass: tillbaka till byn, och inget av hen läses", async () => {
  for (const fraga of ["?id=cleo", "?id=cleo&klass=5b"]) {
    await rigg.data.loggaIn("bilal");
    fs.nollstall();
    const b = await rigg.besok("bilal", fraga);
    assert.ok(!b.rot, "inget 3D-rum");
    assert.equal(window.location.hash, "#/elev/by", fraga);
    assert.deepEqual(fs.rakna.logg.filter((r) => r.includes("cleo")), []);
  }
});

test("den som går i två klasser kan besöka en kamrat i den andra klassen", async () => {
  await fs.setDoc(fs.doc(fs.db, "classes", "5b"), { name: "5B", studentIds: ["cleo", "bilal"] });
  clearClassCache();
  const b = await rigg.besok("bilal", "?id=cleo");
  assert.equal(b.app.querySelector("#vardens-namn").textContent, "Cleo");
  assert.match(b.app.querySelector("#ut-btn").textContent, /Till klassbyn/);
});

test("nekar reglerna både rummet och namnet, som för en elev i en annan klass, visas den vänliga rutan", async () => {
  rigg.data.sparrLas = async (ref) => { if (/\/alva$/.test(ref.path)) throw Object.assign(new Error("nej"), { code: "permission-denied" }); };
  const b = await rigg.besok("bilal", "?id=alva");
  assert.ok(!b.rot, "inget 3D-rum");
  assert.match(b.app.textContent, /Dörren verkar vara låst.*Huset är låst just nu, kika in en annan gång/s);
});

test("?klass= räknas inte när grannbyarna är dolda: en klasskamrat öppnas i 3D, och knappen leder till klassbyn", async () => {
  const b = await rigg.besok("bilal", "?id=alva&klass=5b");
  assert.ok(b.rot);
  assert.match(b.app.querySelector("#ut-btn").textContent, /Till klassbyn/);
  b.app.querySelector("#ut-btn").dispatchEvent(new rigg.Handelse("click"));
  assert.equal(window.location.hash, "#/elev/by");
});

test("eleven går vidare medan klassen läses: ett sent nej flyttar inte hen till byn", async () => {
  for (const id of ["cleo", "alva"]) {
    await rigg.data.loggaIn("bilal");
    clearClassCache();
    let slapp;
    const grind = new Promise((r) => { slapp = r; });
    rigg.data.sparrLas = async (ref) => { if (ref.path === "classes") await grind; };
    window.location.hash = `#/elev/klasskamrat?id=${id}`;
    const besoket = pageElevKlasskamrat();
    await rigg.vanta();
    assert.match(window.location.hash, /klasskamrat/, "klassen är inte läst än");
    window.location.hash = "#/elev/shop";
    rigg.app.textContent = "shoppen";
    slapp();
    await besoket;
    assert.equal(window.location.hash, "#/elev/shop", id);
    assert.equal(rigg.app.textContent, "shoppen", id);
  }
});
