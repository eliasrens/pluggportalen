// ============================================================================
// Husvärlden (#1025): eleven går vidare medan 3D-rummets kod (rum-sida.js) laddas.
// Det ska aldrig finnas ett öppet rum på en annan plats, och aldrig två.
// Kör: node --test test/varld-resor-rum.test.js
// ============================================================================

import { before, test } from "node:test";
import assert from "node:assert/strict";
import { stammer } from "./helpers/varld-platser.js";
import { skapaVarld } from "./helpers/varld-rigg.js";

let v;
before(async () => { v = await skapaVarld(); });
const arPa = (hash, var_) => stammer(v, hash, var_);

test("eleven lämnar rummet medan dess kod laddas: inget rum är öppet efteråt", async () => {
  for (const sist of ["#/elev/shop", "#/elev/hus", "#/elev/skolan", "#/elev/gard"]) {
    await v.starta("#/elev/hus");
    const slapp = v.haller("rumkod");
    v.till("#/elev/rum");
    await v.vanta(100);
    v.till(sist);
    await v.vanta(1000);
    slapp();
    await v.lugn();
    arPa(sist, `hus → rum → ${sist}`);
    // Till gården står eleven kvar i rummet medan gårdens kod laddas. Då får rummet öppnas, och det
    // stängs när kameran är framme vid huset (arPa ovan).
    if (sist !== "#/elev/gard") assert.equal(v.oppningar, 0, sist);
  }
});

test("eleven går till en annan sida innan rummet har synts: rummet stängs", async () => {
  await v.starta("#/elev/hus");
  const slapp = v.haller("rumkod");
  v.till("#/elev/rum");
  await v.vanta(100);
  slapp();
  for (let i = 0; i < 50 && !v.oppningar; i++) await v.vanta(0); // rummet öppnas, men ingen bildruta hinner ritas
  assert.equal(v.oppningar, 1);
  v.till("#/elev/shop");
  await v.vanta(0);
  await v.lugn();
  arPa("#/elev/shop");
});

test("ut ur rummet och in igen medan dess kod laddas: bara ett rum öppnas", async () => {
  for (const via of ["#/elev/hus", "#/elev/shop", "#/elev/skolan", "#/elev/gard"]) {
    for (const ms of [20, 1000, 2500]) {
      await v.starta("#/elev/hus");
      const slapp = v.haller("rumkod");
      v.till("#/elev/rum");
      await v.vanta(1000);
      v.till(via);
      await v.vanta(ms);
      v.till("#/elev/rum");
      await v.vanta(100);
      slapp();
      await v.lugn();
      arPa("#/elev/rum", `via ${via}, ${ms} ms`);
      assert.equal(v.oppningar, 1, `via ${via}, ${ms} ms`);
    }
  }
});

test("direkt till rummet med adressen, och till en annan sida medan koden laddas", async () => {
  const slapp = v.haller("rumkod");
  v.oppna("#/elev/rum");
  await v.lugn();
  v.till("#/elev/shop");
  await v.vanta(100);
  slapp();
  await v.lugn();
  arPa("#/elev/shop");
});

test("omladdning i rummet: rummet öppnas också när dess kod är klar före resten av sidan", async () => {
  const slapp = v.haller("sasong");
  v.oppna("#/elev/rum");
  await v.lugn();
  assert.equal(v.lage().niva, null, "sidan har inte visats än");
  const fore = v.oppningar;
  slapp();
  await v.lugn();
  arPa("#/elev/rum");
  assert.equal(v.oppningar - fore, 1);
});

test("rummets kod går inte att ladda: en ruta i stället för en tom sida, och den är borta när eleven gått vidare", async () => {
  const { warn } = console;
  console.warn = () => {};
  const ruta = () => document.body.querySelector(".rum3d-reserv");
  await v.starta("#/elev/hus");
  const slapp = v.haller("rumkod");
  v.till("#/elev/rum");
  await v.vanta(100);
  slapp(Promise.reject(new Error("nätet")));
  await v.lugn();
  console.warn = warn;
  assert.match(ruta().textContent, /Rummet gick inte att öppna. Dina saker är kvar.*Till shoppen.*Till byn/s);
  assert.deepEqual([v.oppningar, v.fel], [0, []]);
  ruta().querySelectorAll("button").find((k) => k.textContent.includes("Till byn")).click();
  await v.lugn();
  arPa("#/elev/by");
  assert.equal(ruta(), null);
  v.till("#/elev/rum");
  await v.lugn();
  arPa("#/elev/rum", "när koden går att hämta öppnas rummet som vanligt");
});
