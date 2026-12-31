// ============================================================================
// Rummet i 3D (#1011): när sparningen inte går fram. Inget får försvinna, eleven ska få
// veta det, och inget får hamna hos en kamrat på samma dator.
// Kör: node --test test/rum3d-spara-fel.test.js
// ============================================================================

import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { setTimeout as vanta } from "node:timers/promises";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";
import { utan3d } from "./helpers/rum3d-elev.js";

let rigg, data, spara, H, kvar;
const G = (x, z, r = 0) => ({ x, z, r });
const elev = () => ({
  ownedItems: ["soffa", "lampa", "mat-tarta", "rum-2"], ownedCounts: { soffa: 2 },
  room: { placements: { soffa: { x: 20, y: 80 } }, paletteId: "mynta" }, extraRooms: { 0: { placements: { lampa: { x: 1, y: 2 } } } },
});
const nekad = async () => { throw Object.assign(new Error("nekad"), { code: "permission-denied" }); };
const stod = (uid, rum = 0) => (rum ? rigg.las(uid).extraRooms[0] : rigg.las(uid).room).tre?.saker;
const varna = console.warn;

before(async () => {
  rigg = await skapaRumRigg();
  data = await import("../src/data.js");
  await (await import("../src/art-items.js")).loadCollectionArt();
  H = await import("../src/rum3d/rum-andra.js");
  spara = await import("../src/rum3d/rum-spara.js");
  kvar = await import("../src/rum3d/rum-kvar.js");
  console.warn = () => {};
});
beforeEach(async () => {
  rigg.sparr = null;
  localStorage.clear();
  await rigg.satt("alva", elev());
  await rigg.satt("bilal", elev());
  data.clearStudentDataCache();
  await rigg.loggaIn("alva");
  rigg.fs.nollstall();
});
after(() => {
  console.warn = varna;
  return rigg.loggaIn(null);
});

const lagen = [];
const oppna = async () => {
  lagen.length = 0;
  return spara.oppnaSparning({ vidLage: (l) => lagen.push(l) });
};
const stallLampa = (s, x = 1) => assert.equal(s.andra(H.stallUt, { id: "lampa", rum: 0, plats: G(x, 0) }).ok, true);

test("en nekad skrivning: rummet ser likadant ut, eleven får veta det, och nästa ändring tar med allt", async () => {
  const s = await oppna();
  rigg.sparr = nekad;
  stallLampa(s);
  assert.equal(await s.nu(), false);
  assert.deepEqual(lagen, ["sparar", "fel"]);
  assert.deepEqual(s.sd.room.tre.saker, { lampa: G(1, 0) }, "lampan står kvar");
  assert.equal(stod("alva"), undefined);
  rigg.sparr = null;
  s.andra(H.valjGolv, { rum: 0, golv: "rutigt" });
  assert.equal(await s.nu(), true);
  assert.deepEqual(rigg.las("alva").room.tre, { v: 1, saker: { lampa: G(1, 0) }, golv: "rutigt" });
  assert.equal(lagen.at(-1), "sparat");
  assert.deepEqual(utan3d(rigg.las("alva")), elev());
  await s.stang();
});

test("provar igen av sig själv efter en stund, och när nätet kommer tillbaka", async () => {
  const s = await oppna();
  rigg.sparr = nekad;
  stallLampa(s);
  await s.nu();
  rigg.sparr = null;
  await vanta(2100);
  assert.deepEqual(stod("alva"), { lampa: G(1, 0) });
  await s.stang();
});

test("sidan laddas om innan något gått fram: ändringen görs om nästa gång, en gång", async () => {
  const s = await oppna();
  rigg.sparr = nekad;
  stallLampa(s);
  s.vagg(1, "himmel");
  assert.equal(await s.stang(), false);
  rigg.sparr = null;
  const igen = await oppna();
  assert.deepEqual(igen.sd.room.tre.saker, { lampa: G(1, 0) });
  assert.equal(await igen.stang(), true);
  assert.deepEqual([stod("alva"), rigg.las("alva").extraRooms[0].paletteId], [{ lampa: G(1, 0) }, "himmel"]);
  assert.equal(localStorage.length, 0, "inget ligger kvar i webbläsaren");
  rigg.fs.nollstall();
  await (await oppna()).stang();
  assert.equal(rigg.skrivningar(), 0);
});

test("det finns i webbläsaren från första stund, inte först efter ett fel", async () => {
  const s = await oppna();
  stallLampa(s);
  assert.match(localStorage.getItem("pp:rum3d:kvar:alva"), /room\.tre\.saker\.lampa/);
  await s.stang();
  assert.equal(localStorage.length, 0);
});

test("delad dator: en kamrat får inte det osparade, och det finns kvar när rätt elev kommer tillbaka", async () => {
  const s = await oppna();
  rigg.sparr = nekad;
  stallLampa(s);
  await s.nu();
  await rigg.loggaIn("bilal");
  await s.stang();
  rigg.sparr = null;
  data.clearStudentDataCache();
  const b = await oppna();
  assert.equal(b.sd.room.tre, undefined);
  b.andra(H.stallUt, { id: "soffa", rum: 0, plats: G(0, 0) });
  await b.stang();
  assert.deepEqual([stod("bilal"), stod("alva")], [{ soffa: G(0, 0) }, undefined]);
  await rigg.loggaIn("alva");
  data.clearStudentDataCache();
  await (await oppna()).stang();
  assert.deepEqual([stod("alva"), stod("bilal")], [{ lampa: G(1, 0) }, { soffa: G(0, 0) }]);
});

test("har eleven möblerat på en annan dator sedan dess gäller det nya", async () => {
  const s = await oppna();
  rigg.sparr = nekad;
  stallLampa(s);
  s.andra(H.valjGolv, { rum: 0, golv: "rutigt" });
  await s.stang();
  rigg.sparr = null;
  const sd = elev();
  sd.room.tre = { v: 1, saker: { lampa: { r: 0, z: -2, x: -2 } }, golv: "tragolv" };
  await rigg.satt("alva", sd);
  data.clearStudentDataCache();
  await (await oppna()).stang();
  assert.deepEqual(rigg.las("alva").room.tre, sd.room.tre);
});

test("fler ändringar medan en skrivning är på väg: en i taget, den sista gäller", async () => {
  let slapp, samtidigt = 0, flest = 0;
  rigg.sparr = async () => {
    flest = Math.max(flest, ++samtidigt);
    await new Promise((klar) => { slapp = klar; setTimeout(klar, 40); });
    samtidigt--;
  };
  const s = await oppna();
  stallLampa(s, 0);
  const forsta = s.nu();
  for (let x = 1; x <= 3; x++) {
    s.andra(H.flytta, { nyckel: "lampa", rum: 0, plats: G(x, 0) });
    s.nu();
  }
  slapp();
  await forsta;
  assert.equal(await s.stang(), true);
  assert.deepEqual([flest, rigg.skrivningar(), stod("alva")], [1, 2, { lampa: G(3, 0) }]);
  assert.equal(localStorage.length, 0);
});

test("rummet öppnas igen direkt efter att det stängts: den nya vyn ser det som var på väg", async () => {
  rigg.sparr = () => vanta(60);
  const s = await oppna();
  stallLampa(s);
  s.stang();
  const igen = await oppna();
  assert.deepEqual(igen.sd.room.tre.saker, { lampa: G(1, 0) });
  await igen.stang();
});

test("en nekad tugga görs inte om, och blockerar inte det som kommer efter", async () => {
  const s = await oppna();
  s.andra(H.stallUt, { id: "mat-tarta", rum: 0, plats: G(1, 0) });
  await s.nu();
  rigg.sparr = async (_, falt) => { if (Object.keys(falt).some((v) => v.startsWith("matTugg"))) await nekad(); };
  s.andra(H.tugga, { id: "mat-tarta" });
  await s.nu();
  assert.equal(lagen.includes("tugga"), true);
  assert.equal(s.sd.matTugg?.["mat-tarta"], undefined);
  stallLampa(s);
  assert.equal(await s.stang(), true);
  assert.deepEqual(Object.keys(stod("alva")).sort(), ["lampa", "mat-tarta"]);
});

test("utan localStorage finns det i minnet så länge fliken är öppen", async () => {
  const riktig = globalThis.localStorage;
  globalThis.localStorage = { getItem() { throw new Error("av"); }, setItem() { throw new Error("av"); }, removeItem() { throw new Error("av"); } };
  try {
    kvar.minns("alva", { "room.tre.golv": "rutigt" }, {});
    assert.deepEqual(kvar.kvarFor("alva", elev()), { "room.tre.golv": "rutigt" });
    assert.deepEqual(kvar.kvarFor("bilal", elev()), {});
    kvar.minns("alva", {}, {});
    assert.deepEqual(kvar.kvarFor("alva", elev()), {});
  } finally {
    globalThis.localStorage = riktig;
  }
});

test("något annat i webbläsarens minne än 3D-rummets egna fält skrivs aldrig", async () => {
  const rad = (v) => ({ till: { v }, fran: {} });
  localStorage.setItem("pp:rum3d:kvar:alva", JSON.stringify({ coins: rad(9999), "room.placements": rad({}), "matTugg.mat-tarta": rad(3), "room.tre.golv": rad("rutigt") }));
  assert.equal(await (await oppna()).stang(), true);
  assert.deepEqual(utan3d(rigg.las("alva")), elev());
  assert.equal(rigg.las("alva").room.tre.golv, "rutigt");
});
