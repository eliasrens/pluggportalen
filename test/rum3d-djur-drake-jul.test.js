// Testarens prov av draken och ett juldjur i 3D-rummet (#1018): drakens namn och guldjakt från rummet, och ett julägg som kläcks.
// Servern är låtsad här: den skriver de fält som functions/brakresan-core.js och brakresan-jakt.js skriver.
// Kör: node --test test/rum3d-djur-drake-jul.test.js
import { register } from "node:module";
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg;
const anrop = [];
const STUBBE = `export const getFunctions = () => ({}), connectFunctionsEmulator = () => {};
export const httpsCallable = (_, namn) => async (data) => ({ data: await globalThis.__drakserver(namn, data) });`;
before(async () => {
  rigg = await skapaSidRigg();
  register(`data:text/javascript,${encodeURIComponent(`export async function resolve(spec, ctx, next) {
    return spec.endsWith("/firebase-functions.js") ? { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(STUBBE)}`)} } : next(spec, ctx);
  }`)}`);
});
afterEach(() => rigg.efterVarje());
after(() => {
  delete globalThis.__drakserver;
  rigg.stada();
});

const DYGN = 86400000;
async function klar(villkor, vad) {
  for (let i = 0; i < 400 && !villkor(); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(villkor(), `${vad} hände aldrig`);
  await rigg.vanta();
}
async function skot(s) {
  await s.tangent("ArrowRight");
  await s.knapp("Sköt om");
}

test("draken: nytt namn och dagens guldjakt från 3D-rummet, och drakens platser i 2D rörs inte", async () => {
  const uid = "elev-drake", drake = { id: "d", level: 3, name: "Bråkis", pos: { x: 40, y: 80 }, stowed: true, room: 1 };
  const { fs } = rigg.data, state = (o) => fs.setDoc(fs.doc(fs.db, "studentData", uid, "brakresa", "state"), o);
  const STATE = { schema: 1, totalStars: 34, dragon: { name: "Bråkis", level: 3 }, hunts: { count: 2, coins: 9, lastDate: null } };
  await state(STATE);
  globalThis.__drakserver = async (namn, data) => {
    anrop.push([namn, data]);
    const sd = rigg.data.las(uid);
    if (namn === "brakresaRenameDragon") {
      await rigg.data.satt(uid, { ...sd, brakdrake: { ...sd.brakdrake, name: data.name } });
      return { name: data.name };
    }
    await rigg.data.satt(uid, { ...sd, coins: sd.coins + 7 });
    return { amount: 7, level: 3, max: 12, already: false, hunts: { count: 3, coins: 16 } };
  };
  const s = await rigg.oppna({ ownedItems: [], ownedCounts: {}, coins: 10, brakdrake: drake, pets: [], roomAnimals: [],
    room: { placements: {}, tre: { v: 1, saker: {}, djur: { brakdraken: { x: 0, z: 0 } } } } }, { uid, stilla: true });
  const { doc } = rigg.rig, skapa = doc.createElement;
  let dialog = null;
  doc.createElement = (t) => {
    const e = skapa(t);
    e.select ??= () => {}; // det och :scope finns inte i test-DOM:en
    const sok = e.querySelector.bind(e);
    e.querySelector = (v) => (v === ":scope > svg" ? e.children.find((b) => b.tagName?.toLowerCase() === "svg") ?? null : sok(v));
    if (t === "dialog") Object.assign((dialog = e), { showModal() { e.open = true; }, close() { e.open = false; e.dispatchEvent(new rigg.Handelse("close")); } });
    return e;
  };
  try {
    await skot(s);
    await klar(() => dialog?.open && dialog.querySelector("svg") && dialog.querySelector(".gj-knapp"), "panelen med guldjakten");
    assert.match(dialog.textContent, /Bråkis.*Nivå 3 av 15.*34 av 150/s);
    await s.knapp("Byt namn", dialog);
    const form = dialog.querySelector("form");
    form.querySelector("input").value = "Gnista";
    form.dispatchEvent(new rigg.Handelse("submit"));
    await klar(() => s.sd().brakdrake.name === "Gnista", "namnet");
    await klar(() => s.rot.querySelector(".rum3d-vald").textContent.startsWith("Gnista"), "namnet i rummet");
    await s.knapp("Skicka på guldjakt", dialog);
    await klar(() => /Draken hittade 7 mynt/.test(dialog.textContent), "jakten");
    assert.equal(s.sd().coins, 17);
    await s.knapp("Låt draken vila i lådan", dialog);
  } finally {
    if (dialog?.open) dialog.close();
    doc.createElement = skapa;
  }
  assert.deepEqual(anrop.map(([n]) => n), ["brakresaRenameDragon", "brakresaHunt"]);
  await s.stang();
  assert.deepEqual(s.sd().brakdrake, { ...drake, name: "Gnista" });
});

test("ett juldjur: julklappsägget har sin form, kläcks till det valda djuret, och är kvar efter omladdning", async () => {
  const { AGG } = await import("../src/rum3d/recept/agg.js");
  const agg = (sedan) => ({ ownedItems: [], ownedCounts: {}, coins: 1, roomAnimals: [], room: { placements: {}, tre: { v: 1, saker: {}, djur: { j1: { x: 0, z: 0 } } } },
    pets: [{ id: "j1", name: null, eggBoughtAt: Date.now() - sedan, eggSpecies: "renis", speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: { x: 50, y: 80 } }] });
  const s = await rigg.oppna(agg(0));
  assert.equal(s.objekt("djur:j1").recept.delar, AGG["jul-julklappsagg"].delar);
  await skot(s);
  assert.match(s.rot.querySelector(".rum3d-djur").textContent, /liten Renis/);
  await s.stang();
  const t = await rigg.oppna(agg(2 * DYGN));
  await klar(() => t.sd().pets[0].hatchedAt && t.objekt("djur:j1").vands, "kläckningen");
  assert.equal(t.sd().pets[0].speciesId, "renis");
  await t.stang();
  const igen = await rigg.oppna(t.sd());
  assert.ok(igen.objekt("djur:j1").vands);
  await skot(igen);
  assert.match(igen.rot.querySelector(".rum3d-djur").textContent, /Renis/);
});

test("eleven tar en tugga medan ett djur äter: tuggan, matningen och maten på golvet sparas alla", async () => {
  const t = await rigg.oppna({ ownedItems: ["mat-pizza"], ownedCounts: {}, coins: 1, appleCount: 0, roomAnimals: [], matTugg: { "mat-pizza": 1 },
    pets: [{ id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 1, feedCount: 0, pos: { x: 40, y: 80 } }],
    floorApples: [{ id: "a1", x: 80, y: 66 }], room: { placements: {}, tre: { v: 1, saker: { "mat-pizza": { x: 0, z: 1, r: 0 } }, djur: { p1: { x: 2, z: 2 } } } } });
  // Servern dröjer med djurets måltid, och under tiden tar eleven en tugga.
  let slapp, borjat = false;
  rigg.data.sparrTx = () => { borjat = true; return new Promise((r) => { slapp = r; }); };
  try {
    await t.gaIn();
    const anvand = t.rot.querySelector(".rum3d-anvand");
    for (let i = 0; i < 80 && !borjat; i++) await t.steg(0.25);
    assert.ok(borjat, "djuret är framme vid maten");
    await t.gaTill(() => ({ x: 0, z: 1 }), () => !anvand.hidden && anvand.textContent.includes("ta en tugga"));
    await t.tangent("e");
    assert.equal(t.sd().pets[0].feedCount, 0, "måltiden är inte klar än");
  } finally {
    delete rigg.data.sparrTx;
    slapp?.();
  }
  await klar(() => t.sd().pets[0].feedCount === 1, "måltiden");
  await t.steg(3);
  await t.stang();
  const sd = t.sd();
  assert.deepEqual([sd.matTugg["mat-pizza"], sd.pets[0].feedCount, sd.floorApples.length], [2, 1, 0]);
});

test("ett ägg som står i ett annat rum kläcks: beskedet säger inte att det ligger i lådan", async () => {
  const s = await rigg.oppna({ ownedItems: ["rum-2"], ownedCounts: {}, coins: 1, roomAnimals: [], room: { placements: {} },
    pets: [{ id: "e1", name: null, eggBoughtAt: Date.now() - 2 * DYGN, speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: { x: 50, y: 80 } }],
    extraRooms: { 0: { placements: {}, tre: { v: 1, saker: {}, djur: { e1: { x: 0, z: 0 } } } } } });
  await klar(() => s.sd().pets[0].hatchedAt, "kläckningen");
  await klar(() => /kläckts/.test(s.rot.querySelector(".rum3d-besked").textContent), "beskedet");
  assert.doesNotMatch(s.rot.querySelector(".rum3d-besked").textContent, /lådan/);
});
