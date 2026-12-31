// Djuren i hela 3D-rummet (#1018): ut ur lådan, promenaderna, vilan och det som sparas. Den riktiga sidan i node.
// Kör: node --test test/rum3d-djur-sida.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { matRum } from "../admin/qa-rum3d/matrum.mjs";
import { djurFalt, slump, utan3d } from "./helpers/rum3d-elev.js";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, golvHinder;
before(async () => {
  rigg = await skapaSidRigg();
  ({ golvHinder } = await import("../src/rum3d/rum-ledigt.js"));
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const hund = (n) => ({ uid: `hund#${n}`, id: "hund", name: `Hund ${n}`, pos: { x: 20 + n, y: 80 }, stowed: n % 2 === 0 });
const GARD = {
  gardenTier: 1, barnLevel: 1, inventoryHarvest: { crop_carrot: 2 },
  animals: [{ uid: "animal_horse#1", id: "animal_horse", name: "Pärlan", trivsel: 80 }, { uid: "animal_cow#1", id: "animal_cow", trivsel: 50 }],
  placedAnimals: [{ petId: "animal_horse#1", location: "paddock" }, { petId: "animal_cow#1", location: "barn" }],
};
const elev = (o = {}) => ({ ownedItems: ["soffa"], ownedCounts: {}, room: { placements: { soffa: { x: 30, y: 70 } } }, ...o });
const framme = (djur, saker = {}) => ({ placements: {}, tre: { v: 1, saker, djur } });
const iScenen = (s) => s.scen.tre.saker.alla().map((o) => o.nyckel).filter((n) => n.startsWith("djur:"));
const flik = (s, namn) => s.knapp(namn, s.rot.querySelector(".rum3d-flikar"));
const djurIFliken = (s) => s.rot.querySelectorAll("[data-sak]").filter((k) => k.dataset.sak.startsWith("djur:"));
const klicka = async (k) => {
  k.dispatchEvent(new rigg.Handelse("click", { detail: 1 }));
  await rigg.vanta();
};
const skylt = (s, nyckel) => s.objekt(nyckel).grupp.children.find((c) => c.isSprite);

test("0, 5, 6 och 30 djur: fem får plats, det sjätte får en rad, och 2D är identiskt efteråt", async () => {
  for (const n of [0, 5, 6, 30]) {
    const sd = elev({ ...djurFalt(slump(n + 1), n), ownedItems: ["soffa"] });
    for (const p of sd.pets) if (!p.hatchedAt) p.eggBoughtAt = Date.now(); // ett äldre ägg kläcks direkt
    const s = await rigg.oppna(structuredClone(sd));
    if (n) await flik(s, "Djur");
    else assert.ok(!s.rot.querySelector(".rum3d-flikar").textContent.includes("Djur"));
    assert.equal(djurIFliken(s).length, n);
    for (let i = 0; i < Math.min(n, 5); i++) await klicka(djurIFliken(s)[0]);
    assert.equal(iScenen(s).length, Math.min(n, 5));
    if (n > 5) {
      await klicka(djurIFliken(s)[0]);
      assert.equal(iScenen(s).length, 5);
      assert.match(s.rot.querySelector(".rum3d-besked").textContent, /Det får plats 5 djur/);
    }
    await s.steg(20);
    await s.stang();
    const efter = s.sd();
    assert.equal(Object.keys(efter.room.tre?.djur ?? {}).length, Math.min(n, 5));
    assert.deepEqual(utan3d(efter), utan3d(sd), `${n} djur: stowed, placedAnimals, pos och draken är som före`);
  }
});

test("promenaderna sparas aldrig: bara platsen eleven valde skrivs, och där börjar djuret nästa gång", async () => {
  const s = await rigg.oppna(elev({ room: framme({ "hund#1": { x: 0, z: 0 } }), roomAnimals: [hund(1)] }));
  let bort = 0;
  for (let i = 0; i < 60; i++) {
    await s.steg(1);
    bort = Math.max(bort, s.objekt("djur:hund~1").grupp.position.length());
  }
  assert.ok(bort > 0.5, "hunden har gått");
  assert.equal(rigg.data.lista.length, 0, "inget skrevs");
  await s.stang();
  assert.deepEqual(s.sd().room.tre.djur, { "hund#1": { x: 0, z: 0 } });
});

test("rummet vilar när djuren vilar: under en bråkdel av bilderna, och på Låg ännu färre", async (t) => {
  const djur = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`hund#${n}`, { x: n - 3, z: 2 }]));
  const ritat = {};
  for (const niva of [2, 0]) {
    const s = await rigg.oppna(elev({ room: framme(djur), roomAnimals: [1, 2, 3, 4, 5].map(hund) }), { niva });
    await s.steg(20); // de första sekunderna ritas alla bilder (rum-scen.js)
    ritat[niva] = (await s.steg(600)) / 36000;
    await s.stang();
  }
  t.diagnostic(`fem djur, tio minuter: Hög ritar ${(ritat[2] * 100).toFixed(0)} % av bilderna, Låg ${(ritat[0] * 100).toFixed(0)} %`);
  assert.ok(ritat[2] < 0.72, `Hög: ${(ritat[2] * 100).toFixed(0)} % av bilderna`);
  assert.ok(ritat[0] < 0.2, `Låg: ${(ritat[0] * 100).toFixed(0)} % av bilderna`);
});

test("utan djur och med minskad rörelse ritas två bilder i sekunden, och djuren står still", async () => {
  const djur = { "hund#1": { x: 0, z: 0 }, "hund#2": { x: 2, z: 1 } };
  for (const [o, val] of [[{ room: framme({}) }, {}], [{ room: framme(djur), roomAnimals: [hund(1), hund(2)] }, { stilla: true }]]) {
    const s = await rigg.oppna(elev(o), val);
    await s.steg(20);
    const bilder = await s.steg(60);
    assert.ok(bilder <= 125, `${bilder} bilder på en minut`);
    if (val.stilla) assert.deepEqual([1, 2].map((n) => s.objekt(`djur:hund~${n}`).grupp.position.toArray()), [[0, 0, 0], [2, 0, 1]]);
    await s.stang();
  }
});

test("40 saker, fyra djur och ett ägg, med skyltar, mat på golvet och hjärtan: högst 120 ritanrop", async (t) => {
  const rum = matRum({ antal: 40 }), ids = Object.keys(rum.saker).map((n) => n.split("#")[0]);
  const s = await rigg.oppna(elev({
    ownedItems: [...new Set(ids)], ownedCounts: Object.fromEntries([...new Set(ids)].map((id) => [id, ids.filter((x) => x === id).length])),
    room: framme({ ...Object.fromEntries([1, 2, 3, 4].map((n) => [`hund#${n}`, { x: n - 3, z: 0 }])), agg: { x: 2, z: 0 } }, rum.saker), roomAnimals: [1, 2, 3, 4].map(hund),
    pets: [{ id: "agg", eggBoughtAt: Date.now(), hatchedAt: null, stage: 0 }], floorApples: Array.from({ length: 12 }, (_, i) => ({ id: `a${i}`, x: 8 * i, y: 80 })),
  }));
  assert.equal(s.scen.tre.saker.alla().length, 45);
  let mest = 0;
  s.yta.focus();
  while (!s.rot.querySelector(".rum3d-vald").textContent.startsWith("Hund")) await s.tangent("ArrowRight");
  for (let i = 0; i < 60; i++) {
    if (i % 4 === 0) await s.knapp(i ? "Klappa" : "Sköt om");
    await s.steg(0.5);
    s.scen.snurra(0.3);
    mest = Math.max(mest, s.ritanrop());
  }
  let skuggor = 0;
  s.scen.tre.scen.traverseVisible((o) => { if (o.isMesh && o.castShadow) skuggor++; });
  assert.ok(mest > 60 && mest + skuggor <= 120, `${mest} ritanrop, ${mest + skuggor} med skuggan`);
  t.diagnostic(`${mest} ritanrop, ${mest + skuggor} med skuggan`);
});

test("en häst i hagen och en ko i ladan: ut i 3D-rummet, och gårdens val skrivs aldrig", async () => {
  const sd = elev({ farm: GARD }), s = await rigg.oppna(structuredClone(sd));
  await flik(s, "Djur");
  assert.equal(djurIFliken(s).length, 2);
  for (let i = 0; i < 2; i++) await klicka(djurIFliken(s)[0]);
  assert.deepEqual(iScenen(s).sort(), ["djur:animal_cow~1", "djur:animal_horse~1"]);
  await s.steg(5);
  await s.stang();
  assert.deepEqual(Object.keys(s.sd().room.tre.djur).sort(), ["animal_cow#1", "animal_horse#1"]);
  assert.deepEqual(s.sd().farm, GARD);
});

test("djuret får sin storlek: hästen är större än hunden, steg 3 större än steg 1, och draken växer med nivån", async () => {
  const pet = (id, stage) => ({ id, name: id, speciesId: "electrofox", eggBoughtAt: 1, hatchedAt: 2, stage, feedCount: 0, pos: { x: 1, y: 2 } });
  const hojd = (s, nyckel) => { const o = s.objekt(`djur:${nyckel}`); return o.kropp.scale.y * o.vands.scale.y; };
  const s = await rigg.oppna(elev({ farm: GARD, roomAnimals: [hund(1)], pets: [pet("p1", 1), pet("p3", 3), { id: "agg", eggBoughtAt: Date.now(), hatchedAt: null, stage: 0 }],
    room: framme({ "animal_horse#1": { x: 0, z: 0 }, "hund#1": { x: 1, z: 1 }, p1: { x: -1, z: 1 }, p3: { x: 2, z: 2 }, agg: { x: -2, z: 2 } }) }));
  assert.ok(hojd(s, "animal_horse~1") > hojd(s, "hund~1") && hojd(s, "p3") > 1.5 * hojd(s, "p1"));
  assert.ok(s.objekt("djur:agg").recept.hojd < hojd(s, "p1"), "ägget är mindre än det nykläckta djuret");
  await s.stang();
  let forra = 0;
  for (const level of [1, 5, 10, 15]) {
    const d = await rigg.oppna(elev({ brakdrake: { id: "d", level, name: "Bråkis" }, room: framme({ brakdraken: { x: 3.5, z: -2.5 } }) }));
    const { kropp, vands, grupp } = d.objekt("djur:brakdraken"), b = kropp.scale.x * vands.scale.x;
    assert.ok(b > forra && b < 3, `nivå ${level}: ${b.toFixed(2)} m bred`);
    assert.ok(Math.abs(grupp.position.x) + b / 2 <= 4.01 && Math.abs(grupp.position.z) + b / 2 <= 3.01, `nivå ${level}: sticker inte ut genom väggen`);
    forra = b;
    await d.steg(30);
    assert.deepEqual(d.sd().room.tre.djur.brakdraken, { x: 3.5, z: -2.5 }, "platsen eleven valde är kvar");
    await d.stang();
  }
});

test("drag: djuret tas där det är, går inte medan det hålls, och börjar om där eleven släpper det", async () => {
  const s = await rigg.oppna(elev({ room: framme({ "hund#1": { x: 0, z: 0 } }), roomAnimals: [hund(1)] }));
  await s.steg(40);
  const o = s.objekt("djur:hund~1"), har = o.grupp.position.clone();
  assert.ok(har.length() > 0.1);
  const pa = (p) => { const v = p.clone().project(s.scen.tre.kamera); return { clientX: ((v.x + 1) / 2) * 800, clientY: ((1 - v.y) / 2) * 600 }; };
  const skicka = (typ, o2) => s.yta.dispatchEvent(new rigg.Handelse(typ, { pointerId: 1, button: 0, ...o2 }));
  s.scen.tre.scen.updateMatrixWorld();
  const fran = pa(har.clone().setY(0.3));
  skicka("pointerdown", fran);
  skicka("pointermove", { clientX: fran.clientX + 8, clientY: fran.clientY });
  assert.ok(o.grupp.position.distanceTo(har) < 0.6, "hoppar inte tillbaka till den sparade platsen");
  const hall = o.grupp.position.clone();
  await s.steg(5);
  assert.deepEqual(o.grupp.position.toArray(), hall.toArray(), "står still i handen");
  skicka("pointerup", { clientX: fran.clientX + 8, clientY: fran.clientY });
  await s.steg(3);
  await s.stang();
  const { x, z } = s.sd().room.tre.djur["hund#1"];
  assert.ok(Math.hypot(x - hall.x, z - hall.z) < 0.01, `sparat ${x}, ${z}, släppt ${hall.x}, ${hall.z}`);
});

test("en möbel får ställas där ett djur står, och djuret går undan", async () => {
  const s = await rigg.oppna(elev({ room: framme({ "hund#1": { x: 0, z: 0 } }), roomAnimals: [hund(1)] }), { stilla: true });
  await klicka(s.rot.querySelector('[data-sak="soffa"]'));
  await s.stang();
  const t = await rigg.oppna(elev({ room: framme({ "hund#1": { x: 0, z: 0 } }, { soffa: { x: 0, z: 0, r: 0 } }), roomAnimals: [hund(1)] }), { stilla: true });
  const { x, z } = t.objekt("djur:hund~1").grupp.position;
  assert.ok(Math.abs(x) >= 1.25 || Math.abs(z) >= 0.5, `hunden står i soffan: ${x}, ${z}`);
  assert.deepEqual(t.sd().room.tre.djur, { "hund#1": { x: 0, z: 0 } });
});

test("namnskylten följer med djuret: namnet, pennan tills det har ett, och ruvar för ägg", async () => {
  const s = await rigg.oppna(elev({ roomAnimals: [hund(1)], room: framme({ "hund#1": { x: 0, z: 0 } }) }));
  const hundens = skylt(s, "djur:hund~1"), { kamera } = s.scen.tre;
  assert.ok(hundens, "sitter i djurets grupp");
  // Skylten är lika stor i bilden vid olika avstånd, men växer aldrig över djuret när eleven står bredvid.
  const hojdVid = (avstand) => {
    s.scen.tre.scen.updateMatrixWorld(true);
    const [x, y, z] = [12, 13, 14].map((i) => hundens.matrixWorld.elements[i]);
    hundens.onBeforeRender(null, null, { fov: kamera.fov, position: { x, y, z: z + avstand } });
    return hundens.scale.y;
  };
  assert.ok(Math.abs(hojdVid(16) / hojdVid(12) - 16 / 12) < 1e-6);
  assert.equal(hojdVid(1), 0.12);
  const { skylten } = await import("../src/rum3d/djur-data.js");
  assert.equal(skylten({ sort: "djur", namn: "Bamse" }, "Bamse"), "Bamse");
  assert.equal(skylten({ sort: "djur", namn: null }, "Hund"), "Hund ✏️");
  assert.equal(skylten({ sort: "agg", namn: null }, "Ägg"), "ruvar…");
});

test("två rum: djuret är i ett rum i taget, och kan inte stå i en möbel i något av dem", async () => {
  const s = await rigg.oppna(elev({ ownedItems: ["soffa", "rum-2"], roomAnimals: [hund(1), hund(2)], room: framme({ "hund#1": { x: 0, z: 0 } }), extraRooms: { 0: framme({ "hund#2": { x: 0, z: 0 } }, { soffa: { x: 0, z: 1, r: 0 } }) } }));
  assert.deepEqual(iScenen(s), ["djur:hund~1"]);
  await s.knapp("2", s.titel);
  assert.deepEqual(iScenen(s), ["djur:hund~2"]);
  const [soffa] = golvHinder({ matt: { b: 8, d: 6, h: 3 }, saker: { soffa: { x: 0, z: 1, r: 0 } }, djur: {}, fonster: { borta: true } });
  for (let i = 0; i < 60; i++) {
    await s.steg(1);
    const { x, z } = s.objekt("djur:hund~2").grupp.position;
    assert.ok(!(x > soffa.yta[0] && x < soffa.yta[2] && z > soffa.yta[1] && z < soffa.yta[3]));
  }
});
