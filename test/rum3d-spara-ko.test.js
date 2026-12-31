// ============================================================================
// Rummet i 3D (#1011): rummet stängs och öppnas igen medan servern inte svarar.
// En skrivordning per elev, och det osparade finns i webbläsaren tills servern har svarat.
// Kör: node --test test/rum3d-spara-ko.test.js
// ============================================================================

import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { setTimeout as vanta } from "node:timers/promises";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";

let rigg, data, spara, H;
const varna = console.warn;
const G = (x) => ({ x, z: 0, r: 0 });
const elev = () => ({ ownedItems: ["soffa", "lampa", "mat-tarta"], room: { placements: {}, paletteId: "mynta" } });
const undan = () => localStorage.getItem("pp:rum3d:kvar:alva");
const servern = () => rigg.las("alva").room;
const stall = (s, x) => assert.equal(s.andra(H.stallUt, { id: "lampa", rum: 0, plats: G(x) }).ok, true);
const flytta = (s, x) => assert.equal(s.andra(H.flytta, { nyckel: "lampa", rum: 0, plats: G(x) }).ok, true);
const oppna = () => {
  data.clearStudentDataCache(); // som när de 30 sekunderna har gått
  return spara.oppnaSparning({});
};

/** Servern svarar inte förrän `slapp()`, och sedan i den ordning skrivningarna kom, som SDK:n. */
function tystServer() {
  let slapp, nekar = false;
  let svans = new Promise((klar) => { slapp = klar; });
  rigg.sparr = () => {
    svans = svans.then(() => vanta(5));
    return svans.then(() => { if (nekar) throw Object.assign(new Error("nekad"), { code: "permission-denied" }); });
  };
  return { slapp, neka() { nekar = true; slapp(); } };
}

before(async () => {
  rigg = await skapaRumRigg();
  data = await import("../src/data.js");
  await (await import("../src/art-items.js")).loadCollectionArt();
  H = await import("../src/rum3d/rum-andra.js");
  spara = await import("../src/rum3d/rum-spara.js");
  console.warn = () => {};
});
beforeEach(async () => {
  rigg.sparr = null;
  localStorage.clear();
  await rigg.satt("alva", elev());
  data.clearStudentDataCache();
  await rigg.loggaIn("alva");
  rigg.lista.length = 0;
});
after(() => {
  console.warn = varna;
  return rigg.loggaIn(null);
});

test("det gamla rummets kö skrivs aldrig efter det nya rummets ändringar", async () => {
  const { slapp } = tystServer();
  const s = await oppna();
  stall(s, 1);
  s.vagg(0, "persika");
  s.nu();
  flytta(s, 2);
  s.vagg(0, "himmel");
  s.stang();
  const n = await oppna();
  assert.deepEqual([n.sd.room.tre.saker.lampa, n.sd.room.paletteId], [G(2), "himmel"], "det nya rummet visar det senaste");
  flytta(n, 3);
  n.vagg(0, "lavendel");
  const klart = n.nu();
  await vanta(50);
  slapp();
  assert.equal(await klart, true);
  await vanta(50);
  assert.deepEqual([servern().tre.saker.lampa, servern().paletteId], [G(3), "lavendel"]);
  assert.deepEqual([n.sd.room.tre.saker, n.sd.room.paletteId], [servern().tre.saker, servern().paletteId], "eleven ser det som är sparat");
  assert.deepEqual(rigg.lista.map((f) => f["room.tre.saker.lampa"]?.x).filter(Boolean).at(-1), 3);
  assert.equal(undan(), null);
  await n.stang();
});

test("det osparade ligger kvar i webbläsaren tills servern har svarat, också när rummet öppnas igen", async () => {
  const { slapp } = tystServer();
  const s = await oppna();
  stall(s, 1);
  s.nu();
  s.stang();
  const n = await oppna();
  assert.deepEqual(n.sd.room.tre.saker.lampa, G(1));
  assert.match(undan() ?? "", /room\.tre\.saker\.lampa/);
  assert.equal(await Promise.race([n.nu(), vanta(50, "väntar")]), "väntar", "inget är sparat än");
  slapp();
  assert.equal(await n.nu(), true);
  assert.deepEqual([undan(), servern().tre.saker.lampa, rigg.lista.length], [null, G(1), 1]);
  await n.stang();
});

test("servern säger nej efter att rummet öppnats igen: ändringen är kvar och görs om", async () => {
  const { neka } = tystServer();
  const s = await oppna();
  stall(s, 1);
  s.stang();
  const n = await oppna();
  neka();
  assert.equal(await n.nu(), false);
  assert.deepEqual(n.sd.room.tre.saker.lampa, G(1));
  assert.match(undan(), /room\.tre\.saker\.lampa/);
  rigg.sparr = null;
  assert.equal(await n.nu(), true);
  assert.deepEqual([undan(), servern().tre.saker.lampa], [null, G(1)]);
  await n.stang();
});

test("svaret kommer medan rummet öppnas: ett nej tappar inget, ett ja läses om", async () => {
  for (const svar of ["neka", "slapp"]) {
    await rigg.satt("alva", elev());
    const server = tystServer();
    const s = await oppna();
    stall(s, 1);
    s.stang();
    server[svar]();
    const n = await oppna();
    await vanta(30);
    rigg.sparr = null;
    assert.deepEqual(n.sd.room.tre?.saker, { lampa: G(1) }, svar);
    assert.equal(await n.stang(), true);
    assert.deepEqual([undan(), servern().tre.saker.lampa], [null, G(1)], svar);
  }
});

test("huset målas om medan rummets färg är på väg: den sista färgen gäller", async () => {
  const { slapp } = tystServer();
  const s = await oppna();
  stall(s, 1);
  s.nu();
  s.vagg(0, "persika");
  s.stang();
  const malat = spara.sparaHusfarg("himmel");
  slapp();
  await malat;
  await vanta(50);
  assert.deepEqual([servern().paletteId, servern().tre.saker.lampa, undan()], ["himmel", G(1), null]);
  await spara.sparaHusfarg("lavendel");
  assert.equal(servern().paletteId, "lavendel", "utan något på väg sparas den direkt");
});
