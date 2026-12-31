// ============================================================================
// Rummet i 3D (#1009): lådan och läsningen av det sparade 3D-rummet (rum-agda.js,
// rum-lada.js, rum-data.js).
// Kör: node --test test/rum3d-lada.test.js
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { djurFalt, iLadan, rumsvaror, slump, slumpadElev } from "./helpers/rum3d-elev.js";
import { ROOM_UPGRADE_IDS, getItem } from "../src/shop-items.js";
import { MAX_DJUR, MAX_SAKER } from "../src/rum3d/rum-tal.js";

installeraFirebaseStubbe();
installeraWebbStubbe();
const { getRoomCount, getRoomSize, getRooms } = await import("../src/data-room.js");
const { ladan } = await import("../src/rum3d/rum-lada.js");
const { fonsterLage, lasRum3d, platsIRum, platsPaMobel } = await import("../src/rum3d/rum-data.js");

test("innan säsongs- och köksvarorna är laddade syns de som okända, aldrig som borta", () => {
  const lada = ladan({ ownedItems: ["soffa", "jul-julmatta", "mat-tarta"], ownedCounts: { "jul-julmatta": 2 } });
  assert.deepEqual(lada.okanda.map((s) => [s.id, s.antal]), [["jul-julmatta", 2], ["mat-tarta", 1]]);
  assert.deepEqual(iLadan(lada), { "jul-julmatta": 2, "mat-tarta": 1, soffa: 1 });
});

test("katalogen laddas", async () => {
  await (await import("../src/art-items.js")).loadCollectionArt();
  for (const prov of ["jul-julmatta", "hw-spoklampa", "myst-lyktglob", "varmelampa"]) assert.ok(rumsvaror().some((v) => v.id === prov), prov);
  assert.ok(rumsvaror().length > 90, `${rumsvaror().length} varor`);
});

test("utan 3D-rum ligger allt i lådan: 400 slumpade elever, inget två gånger och inget borta", () => {
  let flera = 0, sasong = 0, rum = 0;
  for (let fro = 1; fro <= 400; fro++) {
    const sd = slumpadElev(fro);
    const hor = new Set(rumsvaror().map((v) => v.id));
    const vantat = Object.fromEntries(sd.ownedItems.filter((id) => hor.has(id)).map((id) => [id, sd.ownedCounts[id] ?? 1]).sort());
    const lada = ladan(sd);
    const rader = lada.flikar.flatMap((f) => f.saker.map((s) => s.id));
    assert.equal(new Set(rader).size, rader.length, `frö ${fro}: samma sak i två flikar`);
    assert.deepEqual(iLadan(lada), vantat, `frö ${fro}`);
    assert.deepEqual(lada.okanda, []);
    const djur = sd.pets.length + sd.roomAnimals.length + sd.farm.animals.length + (sd.brakdrake ? 1 : 0) + (sd.ownedItems.includes("dinosaurie") ? 1 : 0);
    assert.equal(new Set(lada.djur.map((d) => d.id)).size, djur, `frö ${fro}: djuren`);
    flera += Object.values(vantat).some((n) => n > 1);
    sasong += Object.keys(vantat).some((id) => getItem(id).collection);
    rum += getRoomCount(sd) > 1;
  }
  assert.ok(flera > 100 && sasong > 100 && rum > 100, `urvalet täcker: ${flera} ${sasong} ${rum}`);
});

test("varje rumsvara får en flik", () => {
  for (const v of rumsvaror()) {
    const { flikar } = ladan({ ownedItems: [v.id] });
    assert.equal(flikar.length, 1, v.id);
    assert.equal(flikar[0].saker[0].namn, v.name);
  }
});

test("rummen: samma antal, ordning och storlek som i 2D för alla 64 kombinationer, i två köpordningar", () => {
  for (let bitar = 0; bitar < 64; bitar++) {
    const kopta = ROOM_UPGRADE_IDS.filter((_, i) => bitar & (1 << i));
    for (const ownedItems of [kopta, [...kopta].reverse()]) {
      const sd = { ownedItems, extraRooms: { 0: { paletteId: "mynta" } } };
      const { rum } = lasRum3d(sd);
      assert.equal(rum.length, getRoomCount(sd));
      assert.deepEqual(rum.map((r) => r.storlek), getRooms(sd).map((_, i) => getRoomSize(sd, i)));
      assert.deepEqual(rum.map((r) => r.paletteId), getRooms(sd).map((r) => r.paletteId));
      for (const r of rum) assert.deepEqual(r.matt, { b: r.storlek === "litet" ? 4 : 8, d: 6, h: 3 });
    }
  }
});

test("dubbletter och för många: det första rummet och den första nyckeln gäller, resten ligger i lådan", () => {
  const plats = { x: 1, z: 1, r: 0 };
  const sd = {
    ownedItems: ["soffa", "matta", "rum-2"], ownedCounts: { soffa: 2 },
    room: { tre: { v: 1, saker: { "soffa#10": plats, "soffa#2": plats, matta: plats } } },
    extraRooms: { 0: { tre: { v: 1, saker: { soffa: plats, matta: plats, "matta#2": plats, tv: plats } } } },
  };
  const { rum, bort } = lasRum3d(sd);
  assert.deepEqual(rum.map((r) => Object.keys(r.saker)), [["matta", "soffa#2", "soffa#10"], []]);
  assert.deepEqual(bort.map((b) => [b.rum, b.nyckel, b.skal]), [[1, "matta", "dubbel"], [1, "matta#2", "for-manga"], [1, "soffa", "for-manga"], [1, "tv", "for-manga"]]);
  assert.deepEqual(iLadan(ladan(sd)), {});
  // Nycklarnas ordning i det sparade spelar ingen roll.
  const vant = structuredClone(sd);
  vant.room.tre.saker = Object.fromEntries(Object.entries(vant.room.tre.saker).reverse());
  assert.deepEqual(lasRum3d(vant), lasRum3d(sd));
  assert.deepEqual(lasRum3d(vant).rum.map((r) => Object.keys(r.saker)), rum.map((r) => Object.keys(r.saker)));
});

test("trasiga uppgifter: aldrig fler framme än eleven äger, och allt som saknas ligger i lådan", () => {
  const skrap = [null, 7, "x", [], {}, { x: "1", z: 0 }, { x: NaN, z: 1 }, { x: 99, z: 0 }, { vagg: 9, u: 0, y: 1 }, { vagg: 0, u: 0, y: -1 }, { pa: "finns-inte", x: 0, z: 0 }];
  const bra = (s) => s.ur([{ x: 1, z: -1, r: 2 }, { x: 0, z: 0, r: 9 }, { vagg: 1, u: 1, y: 1 }, { pa: "soffa", x: 0, z: 0, r: 0 }]);
  for (let fro = 1; fro <= 300; fro++) {
    const s = slump(fro);
    const sd = slumpadElev(fro);
    const nycklar = [...sd.ownedItems, ...sd.ownedItems.map((id) => `${id}#2`), "soffa", "constructor", "__proto__x", "a.b", "keps", "hrpokal-europa"];
    const tre = () => s.chans(0.1) ? s.ur([null, 5, [], "tre"]) : {
      v: s.ur([1, 1, "1", undefined]), golv: s.ur(["rutigt", 4, null]), fonster: s.ur(skrap),
      saker: s.chans(0.05) ? s.ur(skrap) : Object.fromEntries(nycklar.filter(() => s.chans(0.7)).map((n) => [n, s.chans(0.7) ? bra(s) : s.ur(skrap)])),
      djur: Object.fromEntries([...ladan(sd).djur.map((d) => d.id), "borta"].filter(() => s.chans(0.7)).map((n) => [n, s.chans(0.8) ? { x: 0, z: 0 } : s.ur(skrap)])),
    };
    sd.room.tre = tre();
    for (const i of [0, 1, 2, 3, 4]) (sd.extraRooms[i] ||= {}).tre = tre();
    const fore = JSON.stringify(sd);

    const agt = iLadan(ladan({ ...sd, room: {}, extraRooms: {} }));
    const { rum } = lasRum3d(sd, { pokaler: [] });
    const lada = iLadan(ladan(sd, { pokaler: [] }));
    const ute = {};
    for (const n of rum.flatMap((r) => Object.keys(r.saker))) ute[n.split("#")[0]] = (ute[n.split("#")[0]] || 0) + 1;
    for (const id of new Set([...Object.keys(agt), ...Object.keys(ute)])) assert.equal((ute[id] || 0) + (lada[id] || 0), agt[id], `frö ${fro}: ${id}`);

    const djurUte = rum.flatMap((r) => Object.keys(r.djur));
    const djurLada = ladan(sd).djur.map((d) => d.id);
    const allaDjur = ladan({ ...sd, room: {}, extraRooms: {} }).djur.map((d) => d.id);
    assert.deepEqual([...djurUte, ...djurLada].sort(), allaDjur.sort(), `frö ${fro}: djuren`);
    for (const r of rum) assert.ok(Object.keys(r.djur).length <= MAX_DJUR && Object.keys(r.saker).length <= MAX_SAKER);
    assert.equal(JSON.stringify(sd), fore, "läsningen ändrar inget");
  }
});

test("högst 60 saker och 5 djur per rum räknas, även när fler är sparade", () => {
  const saker = Object.fromEntries(Array.from({ length: 70 }, (_, i) => [i ? `pall#${i + 1}` : "pall", { x: 0, z: 0, r: 0 }]));
  const djur = djurFalt(slump(3), 30);
  const alla = ladan(djur).djur;
  const sd = { ...djur, ownedItems: ["pall"], ownedCounts: { pall: 80 }, room: { tre: { v: 1, saker, djur: Object.fromEntries(alla.map((d) => [d.id, { x: 0, z: 0 }])) } } };
  const { rum } = lasRum3d(sd);
  assert.equal(Object.keys(rum[0].saker).length, 60);
  assert.equal(Object.keys(rum[0].djur).length, 5);
  assert.deepEqual(iLadan(ladan(sd)), { pall: 20 });
  assert.equal(ladan(sd).djur.length, 25);
});

test("pokaler: med i lådan när listan är läst, kvar framme när den inte gick att läsa", () => {
  const pokaler = [{ nyckel: "hrpokal-europa", namn: "Kartmästare – Skolrekord Europa" }];
  const sd = { ownedItems: [], schack: { pokaler: { damen: 1 } }, room: { tre: { v: 1, saker: { "hrpokal-varlden": { x: 0, z: 0, r: 0 }, "hrpokal-schack-damen": { x: 1, z: 0, r: 0 } } } } };
  assert.deepEqual(ladan(sd, { pokaler }).flikar, [{ id: "pokaler", namn: "🏆 Pokaler", saker: [{ id: "hrpokal-europa", namn: pokaler[0].namn, antal: 1, agda: 1, steg: 0 }] }]);
  assert.deepEqual(Object.keys(lasRum3d(sd).rum[0].saker), ["hrpokal-schack-damen", "hrpokal-varlden"]);
  assert.deepEqual(Object.keys(lasRum3d(sd, { pokaler }).rum[0].saker), ["hrpokal-schack-damen"], "tappad ledning; schackpokalen är elevens egen");
});

test("gårdsdjur finns i lådan också när de bor i hagen eller laggården, och kan stå i 3D-rummet", () => {
  const farm = { animals: [{ uid: "animal_cow#1", id: "animal_cow" }, { uid: "animal_pig#1", id: "animal_pig" }, { uid: "animal_horse#1", id: "animal_horse" }], placedAnimals: [{ petId: "animal_pig#1", location: "paddock" }, { petId: "animal_horse#1", location: "barn" }] };
  assert.deepEqual(ladan({ farm }).djur.map((d) => [d.id, d.sort]), [["animal_cow#1", "gard"], ["animal_pig#1", "gard"], ["animal_horse#1", "gard"]]);
  const { rum } = lasRum3d({ farm, room: { tre: { v: 1, djur: { "animal_pig#1": { x: 0, z: 0 }, "animal_goat#1": { x: 0, z: 0 } } } } });
  assert.deepEqual(Object.keys(rum[0].djur), ["animal_pig#1"], "den eleven inte har räknas inte");
});

test("fönstret följer 2D tills 3D har ett eget läge", () => {
  const lage = (room) => fonsterLage(lasRum3d({ room }).rum[0]);
  assert.deepEqual(lage({}), { borta: false, plats: null, fran2d: null });
  assert.deepEqual(lage({ window: { x: 30, y: 20, removed: false } }), { borta: false, plats: null, fran2d: { x: 30, y: 20 } });
  assert.deepEqual(lage({ window: { x: 30, y: 20, removed: true } }), { borta: true, plats: null, fran2d: null });
  const tre = { v: 1, fonster: { vagg: 1, u: 0.5, y: 1.5 } };
  assert.deepEqual(lage({ window: { x: 30, y: 20, removed: true }, tre }), { borta: false, plats: { vagg: 1, u: 0.5, y: 1.5 }, fran2d: null });
  assert.equal(lage({ window: { x: 30, y: 20 }, tre: { v: 1, fonster: { borta: true } } }).borta, true);
});

test("en småsak på en möbel: läget räknas från möbeln, åt båda hållen och i alla fyra vridningar", () => {
  for (const r of [0, 1, 2, 3]) {
    const bord = { x: 1.5, z: -2, r };
    const lampa = { x: 2, z: -1.75, r: 1 };
    const pa = platsPaMobel(bord, lampa);
    assert.deepEqual(platsIRum({ bord, lampa: { pa: "bord", ...pa } }, "lampa"), lampa);
  }
  // Ett kvarts varv åt samma håll som three: det som stod åt +x hamnar åt -z.
  assert.deepEqual(platsIRum({ bord: { x: 0, z: 0, r: 1 }, lampa: { pa: "bord", x: 1, z: 0, r: 0 } }, "lampa"), { x: 0, z: -1, r: 1 });
});
