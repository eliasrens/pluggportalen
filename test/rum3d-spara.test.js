// ============================================================================
// Rummet i 3D (#1009): sparningen (rum-spara.js) mot minnes-Firestore, med den riktiga
// inloggningen (auth.js) och byte av elev på en delad dator.
// Kör: node --test test/rum3d-spara.test.js
// ============================================================================

import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { setTimeout as vanta } from "node:timers/promises";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";
import { slumpadElev, utan3d } from "./helpers/rum3d-elev.js";

let rigg, data, spara, lada, H, SPARA_MS;
const G = (x, z, r = 0) => ({ x, z, r });
const elev = () => ({
  ownedItems: ["soffa", "lampa", "mat-tarta", "rum-2"], ownedCounts: { soffa: 2 }, coins: 10,
  pets: [{ id: "p1", name: "Bo", hatchedAt: 1, speciesId: "drake", pos: { x: 1, y: 2 }, stowed: true }],
  room: { placements: { soffa: { x: 20, y: 80 }, "mat-tarta": { x: 9, y: 9 } }, paletteId: "mynta", doors: { next: { x: 1, y: 1 } } },
  extraRooms: { 0: { placements: { lampa: { x: 1, y: 2 } }, window: { x: 5, y: 5, removed: false } } },
});

before(async () => {
  rigg = await skapaRumRigg();
  data = await import("../src/data.js");
  await (await import("../src/art-items.js")).loadCollectionArt();
  H = await import("../src/rum3d/rum-andra.js");
  spara = await import("../src/rum3d/rum-spara.js");
  lada = await import("../src/rum3d/rum-lada.js");
  ({ SPARA_MS } = await import("../src/rum3d/rum-tal.js"));
});
beforeEach(async () => {
  await rigg.satt("alva", elev());
  await rigg.satt("bilal", elev());
  data.clearStudentDataCache();
  await rigg.loggaIn("alva");
  rigg.fs.nollstall();
});
after(() => rigg.loggaIn(null));

const oppna = async (extra = {}) => spara.rumSparning({ sd: await data.getStudentData(), ...extra });

test("flera ändringar i följd blir en skrivning, efter en stund", async () => {
  const s = await oppna();
  assert.equal(s.andra(H.stallUt, { id: "soffa", rum: 0, plats: G(0, 0) }).nyckel, "soffa");
  s.andra(H.flytta, { nyckel: "soffa", rum: 0, plats: G(1, 1) });
  s.andra(H.valjGolv, { rum: 0, golv: "rutigt" });
  assert.equal(rigg.skrivningar(), 0);
  await vanta(SPARA_MS + 60);
  assert.equal(rigg.skrivningar(), 1);
  assert.deepEqual(rigg.las("alva").room.tre, { v: 1, saker: { soffa: G(1, 1) }, golv: "rutigt" });
  assert.deepEqual((await data.getStudentData()).room.tre, rigg.las("alva").room.tre, "nästa läsning är färsk");
  await s.stang();
});

test("en flytt mellan två rum är en enda skrivning, och 2D-fälten är identiska", async () => {
  const s = await oppna();
  s.andra(H.stallUt, { id: "lampa", rum: 0, plats: G(0, 0) });
  s.andra(H.djurUt, { id: "p1", rum: 0, plats: G(0, 0) });
  await s.nu();
  rigg.fs.nollstall();
  s.andra(H.flytta, { nyckel: "lampa", rum: 1, plats: G(2, 2) });
  s.andra(H.djurUt, { id: "p1", rum: 1, plats: G(0, 0) });
  await s.stang();
  assert.equal(rigg.skrivningar(), 1);
  const efter = rigg.las("alva");
  assert.deepEqual(efter.room.tre, { v: 1, saker: {}, djur: {} });
  assert.deepEqual(efter.extraRooms[0].tre, { v: 1, saker: { lampa: G(2, 2) }, djur: { p1: { x: 0, z: 0 } } });
  assert.deepEqual(utan3d(efter), elev());
});

test("en annan elev loggar in innan rummet hann sparas: ändringen hamnar hos den som gjorde den", async () => {
  const s = await oppna();
  s.andra(H.stallUt, { id: "lampa", rum: 0, plats: G(1, 0) });
  await rigg.loggaIn("bilal");
  const nej = s.andra(H.stallUt, { id: "soffa", rum: 0, plats: G(0, 0) });
  assert.deepEqual([nej.ok, nej.skal], [false, "utloggad"]);
  await s.vagg(0, "persika");
  await vanta(SPARA_MS + 60);
  assert.deepEqual(rigg.las("alva").room.tre.saker, { lampa: G(1, 0) });
  assert.deepEqual(rigg.las("bilal"), elev());
  await s.stang();
});

test("äldre data mitt i en sparning: det som är skickat men inte bekräftat gäller fortfarande", async () => {
  await rigg.satt("alva", { ...elev(), ownedCounts: {} }); // en enda soffa
  data.clearStudentDataCache();
  const s = await oppna();
  s.andra(H.stallUt, { id: "soffa", rum: 0, plats: G(0, 0) });
  s.nu();
  s.andra(H.flytta, { nyckel: "soffa", rum: 0, plats: G(1, 1) });
  s.nu(); // två skrivningar på väg: den senaste ska vinna
  const vagg = s.vagg(1, "himmel");
  const gammal = await data.getStudentData();
  assert.equal(gammal.room.tre, undefined, "cachen är äldre än skrivningarna");
  s.farsk(gammal);
  assert.deepEqual([s.sd.room.tre.saker, s.sd.extraRooms[0].paletteId], [{ soffa: G(1, 1) }, "himmel"]);
  assert.equal(s.andra(H.stallUt, { id: "soffa", rum: 1, plats: G(0, 0) }).skal, "slut");
  assert.equal(s.andra(H.flytta, { nyckel: "soffa", rum: 1, plats: G(0, 0) }).ok, true);
  await vagg;
  await s.stang();
  assert.deepEqual(rigg.las("alva"), s.sd, "det som visas är det som är sparat");
  assert.deepEqual([s.sd.room.tre.saker, s.sd.extraRooms[0].tre.saker], [{}, { soffa: G(0, 0) }]);
});

test("en bekräftad ändring läggs inte på igen: det som en annan flik sparade sedan gäller", async () => {
  const s = await oppna();
  s.andra(H.stallUt, { id: "lampa", rum: 0, plats: G(0, 0) });
  await s.vagg(0, "persika");
  await s.nu();
  const annan = rigg.las("alva");
  annan.room.tre.saker = {};
  annan.room.paletteId = "himmel";
  s.farsk(annan);
  assert.deepEqual([s.sd.room.tre.saker, s.sd.room.paletteId], [{}, "himmel"]);
  await s.stang();
});

test("det som väntar sparas före utloggningen", async () => {
  const s = await oppna();
  s.andra(H.stallUt, { id: "lampa", rum: 0, plats: G(1, 0) });
  await globalThis.__ppLaxorLamna(); // det logga ut-knappen i ui.js väntar på
  assert.deepEqual(rigg.las("alva").room.tre.saker, { lampa: G(1, 0) });
  await s.stang();
});

test("mat: varje tugga är en egen skrivning, den sista rör inte placeringen i 2D", async () => {
  const s = await oppna();
  s.andra(H.stallUt, { id: "mat-tarta", rum: 0, plats: G(1, 0) });
  for (let i = 0; i < 4; i++) s.andra(H.tugga, { id: "mat-tarta" });
  await s.stang();
  assert.equal(rigg.skrivningar(), 5);
  const efter = rigg.las("alva");
  assert.deepEqual([efter.matTugg, efter.room.tre.saker], [{}, {}]);
  assert.deepEqual(utan3d(efter, { mat: false }), elev());
});

test("väggfärgen är 2D-rummets: samma fält, i båda rummen", async () => {
  const s = await oppna();
  await s.vagg(0, "persika");
  await s.vagg(1, "himmel");
  const efter = rigg.las("alva");
  assert.equal(efter.room.paletteId, "persika");
  assert.equal(efter.extraRooms[0].paletteId, "himmel");
  assert.equal(s.sd.extraRooms[0].paletteId, "himmel");
  await s.stang();
});

test("spärren: ingen väg utanför tre går att skriva, och då skickas inget alls", async () => {
  const forbjudna = ["room", "room.placements", "room.tre", "room.doors", "room.window", "room.paletteId", "extraRooms.0", "extraRooms.0.placements",
    "extraRooms.0.tre", "extraRooms.x.tre.golv", "farm.placedAnimals", "pets", "roomAnimals", "brakdrake.pos", "brakdrake.room", "brakdrake.stowed", "coins", "matTugg",
    "room.tre.saker", "room.tre.saker.a.b", "room.stowed", "xroom.tre.golv"];
  for (const vag of forbjudna) await assert.rejects(spara.skrivPatch("alva", { "room.tre.golv": "rutigt", [vag]: 1 }), /får inte skriva/, vag);
  await assert.rejects(spara.skrivPatch(null, { "room.tre.golv": "rutigt" }));
  assert.equal(rigg.skrivningar(), 0);
});

test("en nekad skrivning: rummet läses om från servern och sidan får veta det", async () => {
  const fel = [];
  const s = await oppna({ vidFel: (err, sd) => fel.push([err.code, sd.room.tre?.saker]) });
  s.andra(H.stallUt, { id: "lampa", rum: 0, plats: G(1, 0) });
  const kopia = rigg.las("alva");
  await rigg.fs.deleteDoc(rigg.fs.doc(rigg.fs.db, "studentData", "alva")); // updateDoc nekas
  const varna = console.warn;
  console.warn = () => {};
  const sparat = s.nu();
  await rigg.satt("alva", kopia);
  await sparat;
  console.warn = varna;
  assert.deepEqual(fel, [["not-found", undefined]]);
  assert.equal(lada.ladan(s.sd).flikar.flatMap((f) => f.saker).some((x) => x.id === "lampa"), true, "lampan ligger i lådan igen");
  await s.stang();
});

test("200 slumpade elever: hela vägen till Firestore är 2D-fälten identiska", async () => {
  for (let fro = 1; fro <= 200; fro++) {
    const sd = slumpadElev(fro);
    await rigg.satt("alva", sd);
    const s = spara.rumSparning({ sd });
    for (const { id } of lada.ladan(sd).flikar.flatMap((f) => f.saker).slice(0, 12)) s.andra(H.stallUt, { id, rum: fro % 2 && sd.ownedItems.includes("rum-2") ? 1 : 0, plats: G(0, 0) });
    for (const d of lada.ladan(sd).djur.slice(0, 5)) s.andra(H.djurUt, { id: d.id, rum: 0, plats: G(1, 1) });
    await s.stang();
    assert.deepEqual(utan3d(rigg.las("alva")), utan3d(sd), `frö ${fro}`);
    assert.deepEqual(rigg.las("alva"), s.sd, `frö ${fro}: det som visas är det som är sparat`);
  }
});
