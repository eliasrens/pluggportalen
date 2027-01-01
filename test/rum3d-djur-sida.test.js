// Djuren i hela 3D-rummet (#1018): ut ur lådan, promenaderna, vilan och det som sparas. Den riktiga sidan i node.
// Kör: node --test test/rum3d-djur-sida.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lager, matRum } from "../admin/qa-rum3d/matrum.mjs";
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
const skyltar = (s) => s.rot.querySelectorAll(".rum3d-skylt");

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

test("värsta fallet: 40 saker, fem djur, alla hjärtan på en gång, mat på golvet och eleven i rummet: högst 112 ritanrop", async (t) => {
  const rum = matRum({ antal: 40, djur: 0 }), ids = Object.keys(rum.saker).map((n) => n.split("#")[0]);
  const s = await rigg.oppna(elev({
    ownedItems: [...new Set(ids)], ownedCounts: Object.fromEntries([...new Set(ids)].map((id) => [id, ids.filter((x) => x === id).length])),
    room: framme({ "animal_horse#1": { x: -2, z: 0 }, "animal_cow#1": { x: -1, z: 0 }, "hund#1": { x: 0, z: 0 }, p1: { x: 1, z: 0 }, brakdraken: { x: 2, z: 0 } }, rum.saker),
    farm: GARD, roomAnimals: [hund(1)], brakdrake: { id: "d", level: 15, name: "Bråkis" },
    pets: [{ id: "p1", name: "Stor", speciesId: "electrofox", eggBoughtAt: 1, hatchedAt: 2, stage: 3, feedCount: 25, pos: { x: 1, y: 2 } }],
    floorApples: Array.from({ length: 12 }, (_, i) => ({ id: `a${i}`, x: 8 * i, y: 80 })),
  }));
  assert.equal(s.scen.tre.saker.alla().length, 45);
  /** Allt som syns, också det som är utanför bilden just nu, och allt som kastar skugga: mer än så kan en bild aldrig kosta. */
  const kostar = () => {
    let antal = 0;
    s.scen.tre.scen.traverseVisible((o) => {
      if (!(o.isMesh || o.isSprite || o.isPoints) || !o.geometry.attributes.position?.count) return;
      for (const m of [o.material].flat()) antal += m.transparent && m.side === rigg.T.DoubleSide && !m.forceSinglePass ? 2 : 1;
      if (o.isMesh && o.castShadow) antal++;
    });
    return antal;
  };
  s.yta.focus();
  const klappade = new Set();
  for (let i = 0; i < 60 && klappade.size < 4; i++) {
    await s.tangent("ArrowRight");
    const vald = s.rot.querySelector(".rum3d-vald").textContent;
    if (!/^(Pärlan|Ko|Hund 1|Stor)$/.test(vald) || klappade.has(vald)) continue;
    klappade.add(vald);
    await s.knapp("Sköt om");
  }
  await s.steg(0.1);
  assert.equal(s.rot.querySelectorAll(".rum3d-hjartan").reduce((n, h) => n + h.children.length, 0), 12, "tre hjärtan från alla som går att klappa, samtidigt");
  assert.equal(skyltar(s).length, 5);
  const med = kostar();
  await s.steg(5);
  assert.equal(s.rot.querySelectorAll(".rum3d-hjartan").length, 0);
  assert.equal(med, kostar(), "hjärtan är text och kostar inga ritanrop");
  await s.tangent("Escape");
  await s.gaIn();
  let mest = 0;
  for (let i = 0; i < 40; i++) {
    await s.steg(0.5);
    mest = Math.max(mest, kostar());
  }
  t.diagnostic(`värsta fallet: ${mest} ritanrop med skuggan när eleven går i rummet, ${med} när hen möblerar`);
  assert.ok(Math.max(med, mest) <= 112 && mest > 60, `${mest} och ${med} ritanrop med skuggan`);
});

test("mätningens rum (admin/qa-rum3d): de fem djuren står framme, och inget ägg kläcks mitt i", async () => {
  for (const [val, rum] of [[{}, "room"], [{ litet: true }, "extraRooms"]]) {
    const sd = structuredClone(lager(val)["studentData/elev1"]);
    const s = await rigg.oppna(sd);
    if (rum === "extraRooms") await s.knapp("2", s.titel);
    assert.deepEqual(iScenen(s).sort(), ["djur:brakdraken", "djur:hund~1", "djur:kanin~1", "djur:katt~1", "djur:katt~2"]);
    assert.ok(s.sd().pets.every((p) => p.hatchedAt || Date.now() - p.eggBoughtAt < 3600000));
    await s.stang();
  }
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
  const [hundens] = skyltar(s);
  assert.deepEqual([skyltar(s).length, hundens.textContent, hundens.hidden], [1, "Hund 1", false]);
  for (let i = 0; i < 20; i++) { // mitt över djuret i bilden, medan det går och kameran snurrar
    s.scen.snurra(0.3);
    await s.steg(1);
    const v = s.objekt("djur:hund~1").grupp.position.clone().setY(0.79).project(s.ritat.kamera);
    assert.ok(Math.abs(parseFloat(hundens.style.left) - (v.x + 1) * 50) < 0.1 && Math.abs(parseFloat(hundens.style.top) - (1 - v.y) * 50) < 0.1);
  }
  const { skylten } = await import("../src/rum3d/djur-data.js");
  assert.equal(skylten({ sort: "djur", namn: "Bamse" }, "Bamse"), "Bamse");
  assert.equal(skylten({ sort: "djur", namn: null }, "Hund"), "Hund ✏️");
  assert.equal(skylten({ sort: "agg", namn: null }, "Ägg"), "ruvar…");
});

test("skyltarna: namnet är text och aldrig HTML, de tar inga klick, och de försvinner med djuret, rummet och sidan", async () => {
  const elak = '<img src=x onerror="alert(1)">';
  const s = await rigg.oppna(elev({ ownedItems: ["soffa", "rum-2"], farm: { ...GARD, animals: [{ ...GARD.animals[0], name: elak }] }, roomAnimals: [hund(1), hund(2)],
    room: framme({ "animal_horse#1": { x: 0, z: 0 }, "hund#1": { x: 2, z: 0 } }), extraRooms: { 0: framme({ "hund#2": { x: 0, z: 0 } }) } }), { stilla: true });
  const namnen = () => skyltar(s).map((e) => e.textContent);
  assert.ok(namnen()[0].includes(elak) && !s.rot.querySelectorAll(".rum3d-skylt").some((e) => e.querySelector("img")), namnen()[0]);
  const css = readFileSync(new URL("../src/styles/65-rum-3d.css", import.meta.url), "utf8");
  assert.match(css, /\.rum3d-skyltar \{[^}]*pointer-events: none/);
  assert.doesNotMatch(css, /\.rum3d-(skylt|hjartan)\b[^{]*\{[^}]*pointer-events/);
  await s.steg(20);
  assert.ok(await s.steg(10) <= 21, "rummet vilar med skyltarna framme");
  s.yta.focus();
  while (s.rot.querySelector(".rum3d-vald").textContent !== "Hund 1") await s.tangent("ArrowRight");
  await s.knapp("Lägg i lådan");
  assert.equal(namnen().length, 1);
  await s.knapp("2", s.titel);
  assert.deepEqual(namnen(), ["Hund 2"]);
  const { rot } = s;
  await s.stang();
  assert.equal(rot.querySelectorAll(".rum3d-skylt").length, 0);
});

test("två rum: djur som är framme i ett annat rum finns i lådan med sitt rum, och ett klick flyttar hit dem", async () => {
  const sd = elev({
    ownedItems: ["soffa", "rum-2"], roomAnimals: [1, 2, 3, 4, 5, 6, 7].map(hund),
    room: framme({ "hund#1": { x: 0, z: 0 } }), extraRooms: { 0: framme(Object.fromEntries([2, 3, 4, 5].map((n) => [`hund#${n}`, { x: n - 3, z: 0 }]))) },
  });
  const s = await rigg.oppna(structuredClone(sd));
  const iLadan = () => djurIFliken(s).map((k) => k.textContent.replace(/\s+/g, " ").trim());
  const kort = (n) => djurIFliken(s).find((k) => k.dataset.sak === `djur:hund~${n}`);
  await flik(s, "Djur");
  assert.deepEqual(iLadan(), ["Hund 6", "Hund 7", "Hund 2 , I rum 2", "Hund 3 , I rum 2", "Hund 4 , I rum 2", "Hund 5 , I rum 2"]);
  await klicka(kort(2));
  assert.deepEqual(iScenen(s).sort(), ["djur:hund~1", "djur:hund~2"]);
  assert.ok(!kort(2));
  await s.knapp("Ångra");
  assert.ok(kort(2), "tillbaka i rum 2");
  await klicka(kort(2));
  await s.knapp("2", s.titel);
  assert.deepEqual(iScenen(s).sort(), ["djur:hund~3", "djur:hund~4", "djur:hund~5"]);
  assert.deepEqual(iLadan(), ["Hund 6", "Hund 7", "Hund 1 , I rum 1", "Hund 2 , I rum 1"]);
  await klicka(kort(6));
  await klicka(kort(7));
  await klicka(kort(1));
  assert.equal(iScenen(s).length, 5);
  assert.match(s.rot.querySelector(".rum3d-besked").textContent, /Det får plats 5 djur/);
  await s.stang();
  const efter = s.sd();
  assert.deepEqual([efter.room, efter.extraRooms[0]].map((r) => Object.keys(r.tre.djur).sort()), [["hund#1", "hund#2"], [3, 4, 5, 6, 7].map((n) => `hund#${n}`)]);
  assert.deepEqual(utan3d(efter), utan3d(sd), "bara tre skrivs");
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
