// Äggen, gårdsdjuren och draken i 3D-rummet (#1018), på den riktiga sidan. Det som sparas jämförs med appens egna funktioner.
// Kör: node --test test/rum3d-djur-klack.test.js
import "./helpers/gard-pa.js"; // gården påslagen: skörden matar djuren. Gömd gård: gard-djur.test.js (#1027)
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { utan3d } from "./helpers/rum3d-elev.js";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, petData, gard;
before(async () => {
  rigg = await skapaSidRigg();
  petData = await import("../src/data-pet.js");
  gard = await import("../src/data-farm.js");
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const DYGN = 86400000, PLATS = { x: 0, z: 0 };
const agg = (id, sedan, o = {}) => ({ id, name: null, eggBoughtAt: Date.now() - sedan, speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: { x: 60, y: 80 }, ...o });
const elev = (djur, o = {}) => ({ ownedItems: ["soffa"], ownedCounts: {}, coins: 10, xp: 0, room: { placements: {}, tre: { v: 1, saker: {}, djur } }, ...o });
const panel = (s) => s.rot.querySelector(".rum3d-djur");
const besked = (s) => s.rot.querySelector(".rum3d-besked").textContent;
async function skot(s) {
  await s.tangent("ArrowRight");
  await s.knapp("Sköt om");
}
async function klar(villkor) {
  for (let i = 0; i < 200 && !villkor(); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(villkor(), "det hände aldrig");
  await rigg.vanta();
}
const jamfor = (sd) => JSON.parse(JSON.stringify(utan3d(sd), (n, v) => (["lastFedAt", "hatchedAt", "lastGiftAt"].includes(n) && v ? "tid" : v)));
async function facit(sd, gor) {
  rigg.data.satt("facit", structuredClone(sd));
  await gor("facit");
  return jamfor(rigg.data.las("facit"));
}

test("ett ägg ser likadant ut tills det kläcks: ruvar, nedräkning, värmelampan och vem som bor där", async () => {
  const s = await rigg.oppna(elev({ e1: PLATS }, { pets: [agg("e1", DYGN / 2)] }));
  await skot(s);
  assert.match(panel(s).textContent, /Ett ägg ruvar… 🥚.*kläcks om ~12 timmar.*Ingen vet/s);
  assert.ok(!/Klappa|Byt namn|Mata/.test(panel(s).textContent));
  await s.steg(30);
  assert.deepEqual(s.objekt("djur:e1").grupp.position.toArray(), [0, 0, 0], "ett ägg går inte omkring");
  await s.stang();
  const t = await rigg.oppna(elev({ e1: PLATS }, { ownedItems: ["varmelampa"], pets: [agg("e1", 60000, { eggSpecies: "pumpis" })] }));
  await skot(t);
  assert.match(panel(t).textContent, /Ett pumpaägg ruvar.*~9 minuter.*värmelampa.*liten Pumpis/is);
});

test("ägget har sin egen form i rummet, efter sorten, och blir en platt bild när det kläcks", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: Date.now() });
  const { AGG } = await import("../src/rum3d/recept/agg.js");
  const s = await rigg.oppna(elev({ e1: PLATS, e2: { x: 2, z: 1 }, e3: { x: -2, z: 1 } }, { pets: [
    agg("e1", DYGN - 20000, { eggSpecies: "electrofox" }), agg("e2", 0, { eggSpecies: "pumpis" }), agg("e3", 0, { eggSpecies: "finns-inte" })] }));
  const delar = (n) => s.objekt(`djur:${n}`).recept.delar;
  assert.deepEqual([delar("e1") === AGG["mystery-egg"].delar, delar("e2") === AGG["hw-pumpaagg"].delar, delar("e3") === AGG["mystery-egg"].delar], [true, true, true]);
  assert.equal(s.objekt("djur:e1").vands, null);
  t.mock.timers.tick(30000);
  await klar(() => s.sd().pets[0].hatchedAt);
  await klar(() => s.objekt("djur:e1").vands);
  assert.equal(delar("e1"), undefined);
  assert.ok(delar("e2"), "de andra är kvar som ägg");
  await s.steg(5);
});

test("ett ägg som är klart kläcks när rummet öppnas, frågar efter namn, och är ett djur efter omladdning", async () => {
  const sd = elev({ e1: { x: 1, z: 1 } }, { pets: [agg("e1", 2 * DYGN, { eggSpecies: "electrofox" }), agg("e2", 1000)] });
  const s = await rigg.oppna(structuredClone(sd));
  await klar(() => s.sd().pets[0].hatchedAt);
  await klar(() => !panel(s).hidden);
  assert.match(besked(s), /Ett ägg har kläckts i ditt rum! 🎉/);
  assert.match(panel(s).textContent, /Ägget har kläckts! 🎉.*Ur ägget kom en.*Vad ska ditt djur heta/s);
  assert.deepEqual(jamfor(s.sd()), await facit(sd, (uid) => petData.hatchReadyPets(uid)));
  const form = panel(s).querySelector("form");
  form.querySelector("input").value = "Blixten";
  form.dispatchEvent(new rigg.Handelse("submit"));
  await klar(() => s.sd().pets[0].name === "Blixten");
  await klar(() => panel(s).children[0].textContent === "Blixten");
  let bort = 0;
  await s.tangent("Escape");
  await s.tangent("Escape");
  for (let i = 0; i < 60; i++) {
    await s.steg(1);
    bort = Math.max(bort, Math.hypot(s.objekt("djur:e1").grupp.position.x - 1, s.objekt("djur:e1").grupp.position.z - 1));
  }
  assert.ok(bort > 0.4, "går omkring som de andra");
  const sparat = s.sd();
  await s.stang();
  const t = await rigg.oppna(sparat);
  assert.ok(t.objekt("djur:e1"));
  await skot(t);
  assert.equal(panel(t).children[0].textContent, "Blixten");
});

test("ett ägg kläcks medan rummet är öppet, också i lådan, och servern frågas inte innan det är klart", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: Date.now() });
  const s = await rigg.oppna(elev({}, { pets: [agg("e1", DYGN - 20000)] }));
  const fore = rigg.data.skrivningar(), las = () => rigg.data.fs.rakna.las;
  const lasta = las();
  t.mock.timers.tick(15000);
  await rigg.vanta(20);
  assert.deepEqual([rigg.data.skrivningar(), las()], [fore, lasta]);
  t.mock.timers.tick(15000);
  await klar(() => s.sd().pets[0].hatchedAt);
  await klar(() => /Ett av dina ägg har kläckts! 🎉/.test(besked(s)));
  assert.equal(panel(s).hidden, true);
  assert.equal(s.sd().room.tre.djur.e1, undefined, "ligger kvar i lådan");
});

const GARD = (o = {}) => ({
  gardenTier: 1, barnLevel: 1, inventoryHarvest: { crop_carrot: 2, crop_clover: 1 },
  animals: [{ uid: "animal_horse#1", id: "animal_horse", name: "Pärlan", trivsel: 40, ...o }], placedAnimals: [{ petId: "animal_horse#1", location: "paddock" }],
});

test("hästen i hagen: fel mat dras inte, rätt mat ger trivsel en gång om dagen, som på gården", async () => {
  const sd = elev({ "animal_horse#1": PLATS }, { farm: GARD() }), s = await rigg.oppna(structuredClone(sd));
  await skot(s);
  assert.match(panel(s).textContent, /Trivsel 40 av 100.*Pärlan älskar morot 🥕/s);
  assert.match(panel(s).textContent, /Morot \(2\) ⭐/);
  await s.knapp("Klöver");
  await klar(() => /vill helst ha morot/.test(besked(s)));
  assert.deepEqual(jamfor(s.sd()), jamfor(sd));
  await s.knapp("Morot (2)");
  await klar(() => /\+25 trivsel/.test(besked(s)));
  assert.match(panel(s).textContent, /Trivsel 65 av 100/);
  await s.knapp("Morot (1)");
  await klar(() => /magen är nöjd/.test(besked(s)));
  assert.deepEqual(jamfor(s.sd()), await facit(sd, async (uid) => {
    await gard.feedFarmAnimal("animal_horse#1", "crop_clover", uid);
    await gard.feedFarmAnimal("animal_horse#1", "crop_carrot", uid);
    await gard.feedFarmAnimal("animal_horse#1", "crop_carrot", uid);
  }));
});

test("dagens gåva: åtta mynt en gång, samma fält som på gården, och ett nytt namn", async () => {
  const sd = elev({ "animal_horse#1": PLATS }, { farm: GARD({ trivsel: 90 }) }), s = await rigg.oppna(structuredClone(sd));
  await skot(s);
  await s.knapp("Hämta dagens gåva (+8 mynt)");
  await klar(() => /Pärlan ger dig en gåva: \+8 mynt/.test(besked(s)));
  assert.equal(s.sd().coins, 18);
  assert.match(panel(s).textContent, /Dagens gåva är hämtad/);
  await s.knapp("Byt namn");
  const form = panel(s).querySelector("form");
  form.querySelector("input").value = "Stjärna";
  form.dispatchEvent(new rigg.Handelse("submit"));
  await klar(() => s.sd().farm.animals[0].name === "Stjärna");
  assert.deepEqual(jamfor(s.sd()), await facit(sd, async (uid) => {
    await gard.claimFarmAnimalGift("animal_horse#1", uid);
    await gard.saveFarmAnimalName("animal_horse#1", "Stjärna", uid);
  }));
  assert.deepEqual(s.sd().farm.placedAnimals, sd.farm.placedAnimals);
});

test("ett djur i lådan har det lika bra som ett ute: samma trivsel, mat och namn", async () => {
  const farm = GARD({ trivsel: 90 }), s = await rigg.oppna(elev({ "animal_horse#1": PLATS }, { farm }));
  await skot(s);
  await s.knapp("Lägg i lådan", panel(s));
  await s.stang();
  assert.deepEqual(s.sd().farm, farm);
  assert.deepEqual(s.sd().room.tre.djur, {});
});

test("draken: Bråkresans panel, draken går att lägga i lådan därifrån, och 2D-platsen rörs inte", async () => {
  const drake = { id: "d", level: 9, name: "Bråkis", pos: { x: 40, y: 80 }, stowed: false, room: 0 };
  const s = await rigg.oppna(elev({ brakdraken: PLATS }, { brakdrake: drake }));
  const { doc } = rigg.rig, skapa = doc.createElement;
  let dialog = null;
  doc.createElement = (t) => {
    const e = skapa(t);
    if (t === "dialog") Object.assign((dialog = e), { showModal() { e.open = true; }, close() { e.open = false; e.dispatchEvent(new rigg.Handelse("close")); } });
    return e;
  };
  try {
    await skot(s);
    await klar(() => dialog?.open && dialog.querySelector("svg")); // stängs den före det tickar drakens egna rörelser vidare
    await rigg.vanta(20);
    assert.equal(panel(s).hidden, true, "inte två paneler");
    await s.knapp("Låt draken vila i lådan", dialog);
    assert.equal(s.objekt("djur:brakdraken"), undefined);
  } finally {
    doc.createElement = skapa;
  }
  await s.stang();
  assert.deepEqual(s.sd().brakdrake, drake);
  assert.deepEqual(s.sd().room.tre.djur, {});
});
