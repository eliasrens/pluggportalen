// Testarens prov av djuren i 3D-rummet (#1018): hela elever genom allt man kan göra, det värsta fallet för ritanropen, och krockar.
// Kör: node --test test/rum3d-djur-hela.test.js
import "./helpers/gard-pa.js"; // gården påslagen: skörden matar djuren. Gömd gård: gard-djur.test.js (#1027)
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { matRum } from "../admin/qa-rum3d/matrum.mjs";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg;
before(async () => { rigg = await skapaSidRigg(); });
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const DYGN = 86400000;
const pet = (id, o = {}) => ({ id, name: null, eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 1, feedCount: 0, pos: { x: 40, y: 80 }, stowed: false, ...o });
const djur = (uid, id, i = 0) => ({ uid, id, name: null, pos: { x: 20 + i, y: 80 }, stowed: i % 2 === 1 });
const drake = { id: "d", level: 15, name: "Bråkis", pos: { x: 33, y: 77 }, stowed: true, room: 1 };
const gard = {
  gardenTier: 1, barnLevel: 1, inventoryHarvest: { crop_carrot: 9, crop_clover: 9, crop_berries: 9 },
  animals: [{ uid: "animal_horse#1", id: "animal_horse", name: null, trivsel: 90 }, { uid: "animal_cow#1", id: "animal_cow", name: null, trivsel: 90 }],
  placedAnimals: [{ petId: "animal_horse#1", location: "paddock" }, { petId: "animal_cow#1", location: "barn" }, { petId: "hund#0", location: "room:2" }],
};
/** n djur: häst, ko, drake, husdjur och ägg först, sedan vanliga djur. */
function elev(n) {
  const sd = {
    ownedItems: ["soffa", "rum-2"], ownedCounts: {}, coins: 10, xp: 0, appleCount: 5, floorApples: [], pets: [], roomAnimals: [],
    farm: { ...structuredClone(gard), animals: [], placedAnimals: [] }, room: { placements: { soffa: { x: 30, y: 70 } } }, extraRooms: { 0: { placements: {} } },
  };
  if (n) {
    sd.farm = structuredClone(gard);
    sd.pets = [pet("p1"), pet("e1", { speciesId: null, eggSpecies: "pumpis", hatchedAt: null, stage: 0, eggBoughtAt: Date.now() - DYGN / 2 })];
    sd.brakdrake = structuredClone(drake);
    sd.roomAnimals = Array.from({ length: n - 5 }, (_, i) => djur(`hund#${i}`, i % 2 ? "katt" : "hund", i));
  }
  return sd;
}
const platser = (sd) => JSON.stringify([
  sd.pets.map((p) => [p.id, p.pos, p.stowed]), sd.roomAnimals.map((a) => [a.uid, a.pos, a.stowed]), sd.farm.placedAnimals,
  sd.brakdrake && [sd.brakdrake.pos, sd.brakdrake.room, sd.brakdrake.stowed], sd.room.placements, sd.extraRooms[0].placements,
]);
const panel = (s) => s.rot.querySelector(".rum3d-djur");
const besked = (s) => s.rot.querySelector(".rum3d-besked").textContent;
const vald = (s) => s.rot.querySelector(".rum3d-vald").textContent;
const iLadan = (s) => s.rot.querySelectorAll("[data-sak]").filter((k) => k.dataset.sak.startsWith("djur:"));
const klicka = async (k) => { k.dispatchEvent(new rigg.Handelse("click", { detail: 1 })); await rigg.vanta(); };
async function klar(villkor, vad = "det") {
  for (let i = 0; i < 300 && !villkor(); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(villkor(), `${vad} hände aldrig`);
  await rigg.vanta();
}
async function skot(s, namn) {
  s.yta.focus();
  for (let i = 0; i < 60 && !vald(s).startsWith(namn); i++) await s.tangent("ArrowRight");
  assert.ok(vald(s).startsWith(namn), `${namn} gick inte att välja: ${vald(s)}`);
  await s.knapp("Sköt om");
}
async function dop(s, namn) {
  const form = panel(s).querySelector("form");
  form.querySelector("input").value = namn;
  form.dispatchEvent(new rigg.Handelse("submit"));
  await klar(() => besked(s).startsWith(`${namn} –`), `namnet ${namn}`);
}
/** Panelens knappar är låsta medan servern svarar. */
const ledig = (s) => klar(() => panel(s).querySelectorAll("button").every((b) => !b.disabled), "upplåsningen");
const flik = (s) => s.knapp("Djur", s.rot.querySelector(".rum3d-flikar"));
/** Så många hjärtan som stiger från djuret. De sitter på dess namnskylt, som ska synas. */
function hjartan(s, namn) {
  const skyltar = s.rot.querySelectorAll(".rum3d-skylt").filter((e) => e.children[0].textContent.includes(namn));
  assert.equal(skyltar.length, 1, `en skylt med ${namn}`);
  return skyltar[0].hidden ? 0 : skyltar[0].querySelectorAll(".rum3d-hjartan").reduce((n, e) => n + e.children.length, 0);
}

test("0, 5, 6 och 30 djur: ut, mata, döp, gåva, kläck, byt rum, i lådan och ladda om. 2D-platserna är identiska", async () => {
  for (const n of [0, 5, 6, 30]) {
    const sd = elev(n), s = await rigg.oppna(structuredClone(sd), { uid: `elev-${n}` });
    if (n) {
      await flik(s);
      assert.equal(iLadan(s).length, n);
      const ta = (id) => klicka(iLadan(s).find((k) => k.dataset.sak === `djur:${id}`));
      for (const id of ["animal_horse~1", "animal_cow~1", "p1", "e1", "brakdraken"]) await ta(id);
      if (n > 5) {
        await klicka(iLadan(s)[0]);
        assert.match(besked(s), /Det får plats 5 djur/);
      }
      await skot(s, "Häst");
      await s.knapp("Morot");
      await klar(() => /\+25 trivsel/.test(besked(s)), "maten");
      await ledig(s);
      await dop(s, "Pärlan");
      await ledig(s);
      await s.knapp("dagens gåva");
      await klar(() => s.sd().coins === 18, "gåvan");
      await ledig(s);
      await skot(s, "Ko");
      await s.knapp("Klöver");
      await klar(() => /\+25 trivsel/.test(besked(s)), "maten till kon");
      await ledig(s);
      await dop(s, "Rosa");
      await skot(s, "Electrofox");
      await s.knapp("Magiskt bär");
      await klar(() => s.sd().pets[0].feedCount === 1, "bäret");
      await ledig(s);
      await s.knapp("Mysterymat");
      for (let i = 0; i < 80 && s.sd().pets[0].feedCount < 2; i++) await s.steg(0.5);
      assert.equal(s.sd().pets[0].feedCount, 2);
      await ledig(s);
      await s.knapp("Lägg i lådan", panel(s));
      if (n > 5) { // ett vanligt djur till rum 2
        await s.knapp("2", s.titel);
        await flik(s);
        await klicka(iLadan(s).find((k) => /djur:hund~/.test(k.dataset.sak)));
      }
    }
    await s.steg(10);
    await s.stang();
    assert.equal(platser(s.sd()), platser(sd), `${n} djur, före omladdning`);
    const sparat = s.sd();
    if (n) sparat.pets[1].eggBoughtAt -= DYGN; // ett dygn senare är ägget klart
    const t = await rigg.oppna(sparat, { uid: `elev-${n}` });
    if (n) {
      await klar(() => t.sd().pets[1].hatchedAt, "kläckningen");
      await klar(() => t.objekt("djur:e1").vands, "bilden av det kläckta djuret");
      assert.equal(t.sd().farm.animals[0].name, "Pärlan");
      assert.ok(t.objekt("djur:animal_horse~1") && t.objekt("djur:animal_cow~1"));
    }
    await t.steg(2);
    await t.stang();
    assert.equal(platser(t.sd()), platser(sd), `${n} djur, efter omladdning`);
    if (!n) continue;
    const igen = await rigg.oppna(t.sd(), { uid: `elev-${n}` });
    assert.ok(igen.objekt("djur:e1").vands, "det kläckta ägget är ett djur efter ännu en omladdning");
    await igen.stang();
  }
});

test("det värsta fallet: 40 saker, fem olika djur med hjärtan samtidigt, mat, kväll, möblering och inne i rummet", async (t) => {
  const rum = matRum({ antal: 40 }), ids = Object.keys(rum.saker).map((n) => n.split("#")[0]);
  const sd = {
    ownedItems: [...new Set(ids)], ownedCounts: Object.fromEntries([...new Set(ids)].map((id) => [id, ids.filter((x) => x === id).length])),
    farm: structuredClone(gard), brakdrake: drake, roomAnimals: [djur("hund#1", "hund"), djur("katt#1", "katt")], pets: [pet("p1", { stage: 3, feedCount: 25 })],
    floorApples: Array.from({ length: 12 }, (_, i) => ({ id: `a${i}`, x: 8 * i, y: 80 })),
    room: { placements: {}, tre: { v: 1, saker: rum.saker, djur: { "animal_horse#1": { x: -2, z: 0 }, "animal_cow#1": { x: -1, z: 0 }, p1: { x: 0, z: 0 }, "hund#1": { x: 1, z: 0 }, "katt#1": { x: 2, z: 0 } } } },
  };
  const s = await rigg.oppna(sd);
  assert.equal(s.scen.tre.saker.alla().length, 45);
  const skuggor = () => { let n = 0; s.scen.tre.scen.traverseVisible((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
  const DJUREN = ["Häst", "Ko", "Electrofox", "Hund", "Katt"];
  const matt = async (varv) => {
    let mest = 0;
    for (let i = 0; i < varv; i++) {
      const klappas = i % 20 === 0; // var femte sekund: då har mysterydjuret rest sig igen
      if (klappas) for (const namn of DJUREN) await skot(s, namn);
      await s.steg(0.25);
      if (klappas) assert.deepEqual(DJUREN.map((namn) => hjartan(s, namn)), [3, 3, 3, 3, 3], "alla fem har hjärtan samtidigt");
      s.scen.snurra(0.3);
      mest = Math.max(mest, s.ritanrop());
    }
    return [mest, mest + skuggor()];
  };
  const dag = await matt(40);
  await s.knapp("Kväll");
  const kvall = await matt(20);
  await s.gaIn();
  let inne = 0;
  for (let i = 0; i < 24; i++) {
    await s.hall(i % 3 ? "a" : "w", 0.3);
    inne = Math.max(inne, s.ritanrop());
  }
  const alla = { dag, kvall, inne: [inne, inne + skuggor()] };
  t.diagnostic(`ritanrop [utan skugga, med]: ${JSON.stringify(alla)}`);
  for (const [vad, [, med]] of Object.entries(alla)) assert.ok(med <= 112, `${vad}: ${med} ritanrop`);
});

test("glädjen syns för varje slags djur, också med minskad rörelse", async () => {
  for (const stilla of [false, true]) {
    const hund = `hund#${stilla ? "b" : "a"}`; // ett djur tuggar i åtta sekunder, också i nästa rum
    const s = await rigg.oppna({ ownedItems: [], ownedCounts: {}, coins: 1, appleCount: 1, floorApples: [], farm: structuredClone(gard), pets: [pet("p1")], roomAnimals: [djur(hund, "hund")],
      room: { placements: {}, tre: { v: 1, saker: {}, djur: { "animal_horse#1": { x: -2, z: 0 }, p1: { x: 0, z: 0 }, [hund]: { x: 2, z: 0 } } } } }, { stilla });
    for (const [namn, mat] of [["Häst", "Morot"], ["Electrofox", "Magiskt bär"], ["Hund", "Morot"]]) {
      await skot(s, namn);
      await s.steg(0.3);
      assert.ok(hjartan(s, namn) === (stilla ? 1 : 3), `${namn} klappad, stilla=${stilla}`);
      await s.steg(5);
      assert.equal(hjartan(s, namn), 0);
      await s.knapp(mat);
      await ledig(s);
      await s.steg(0.3);
      assert.ok(hjartan(s, namn) === (stilla ? 1 : 3), `${namn} matad, stilla=${stilla}: ${besked(s)}`);
    }
    await s.stang();
  }
});

test("mata direkt efter en flytt, och ångra efter maten: flytten sparas och maten är kvar", async () => {
  const s = await rigg.oppna({ ownedItems: ["soffa"], ownedCounts: {}, coins: 1, farm: structuredClone(gard), pets: [pet("p1")], roomAnimals: [], room: { placements: {}, tre: { v: 1, saker: {}, djur: { p1: { x: 0, z: 0 } } } } });
  await klicka(s.rot.querySelector('[data-sak="soffa"]')); // sparas först om en stund
  await skot(s, "Electrofox");
  await s.knapp("Magiskt bär");
  await klar(() => s.sd().pets[0].feedCount === 1, "bäret");
  assert.ok(s.objekt("soffa"), "soffan står kvar fast eleven lästes om");
  await s.knapp("Ångra");
  assert.equal(s.objekt("soffa"), undefined);
  await s.stang();
  assert.deepEqual([s.sd().pets[0].feedCount, s.sd().farm.inventoryHarvest.crop_berries, Object.keys(s.sd().room.tre.saker)], [1, 8, []]);
});

test("två tryck på gåvan direkt efter varandra ger mynten en gång", async () => {
  const s = await rigg.oppna({ ownedItems: [], ownedCounts: {}, coins: 10, farm: structuredClone(gard), pets: [], roomAnimals: [], room: { placements: {}, tre: { v: 1, saker: {}, djur: { "animal_horse#1": { x: 0, z: 0 } } } } }, { uid: "elev-gava" });
  await skot(s, "Häst");
  const k = panel(s).querySelectorAll("button").find((b) => b.textContent.includes("dagens gåva"));
  for (let i = 0; i < 2; i++) k.dispatchEvent(new rigg.Handelse("click", { detail: 1 }));
  await klar(() => s.sd().coins > 10, "gåvan");
  await s.steg(1);
  assert.equal(s.sd().coins, 18);
});

test("raderna som ingen annan provar: tom på Mysterymat, nedräkningen går medan panelen är öppen, och ett djur byter rum genom lådan", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "Date"], now: Date.now() });
  const s = await rigg.oppna({ ownedItems: ["rum-2"], ownedCounts: {}, coins: 1, appleCount: 0, floorApples: [], farm: { animals: [], placedAnimals: [], inventoryHarvest: {} }, roomAnimals: [],
    pets: [pet("p1"), pet("e1", { speciesId: null, hatchedAt: null, stage: 0, eggBoughtAt: Date.now() - DYGN / 2 })],
    room: { placements: {}, tre: { v: 1, saker: {}, djur: { p1: { x: 0, z: 0 }, e1: { x: 2, z: 0 } } } }, extraRooms: { 0: { placements: {} } } });
  await skot(s, "Electrofox");
  assert.match(panel(s).textContent, /Du har ingen Mysterymat/);
  await skot(s, "Ägg");
  assert.match(panel(s).textContent, /~12 timmar/);
  t.mock.timers.tick(2 * 3600000);
  await rigg.vanta();
  assert.match(panel(s).textContent, /~10 timmar/);
  await skot(s, "Electrofox");
  await s.knapp("Lägg i lådan", panel(s));
  await s.knapp("2", s.titel);
  await flik(s);
  await klicka(iLadan(s).find((k) => k.dataset.sak === "djur:p1"));
  await s.stang();
  assert.deepEqual([Object.keys(s.sd().room.tre.djur), Object.keys(s.sd().extraRooms[0].tre.djur)], [["e1"], ["p1"]]);
});
