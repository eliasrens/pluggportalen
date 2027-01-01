// ============================================================================
// Husvärlden när andra klassers byar inte visas (MELLAN_KLASSER i src/gamemode-visibility.js), som i appen nu:
// adresserna dit leder till den egna byn, och ett öppet 3D-rum stängs på vägen.
// Kör: node --test test/varld-resor-egen-klass.test.js
// ============================================================================

import { before, test } from "node:test";
import assert from "node:assert/strict";
import { stammer } from "./helpers/varld-platser.js";
import { skapaVarld } from "./helpers/varld-rigg.js";

const ANDRA = ["#/elev/skolan", "#/elev/grannby?id=4b", "#/elev/grannhus?id=dani&klass=4b"];

let v;
before(async () => {
  globalThis.__PP_MELLAN_KLASSER = { grannbyar: false, besok: false };
  v = await skapaVarld();
});

test("adresserna till andra klassers byar leder till egna byn", async () => {
  for (const hash of ANDRA) {
    await v.starta(hash);
    stammer(v, "#/elev/by", hash);
  }
});

test("från rummet: rummet stängs, och eleven står i egna byn", async () => {
  for (const hash of ANDRA) {
    await v.starta("#/elev/rum");
    stammer(v, "#/elev/rum");
    v.till(hash);
    await v.lugn();
    stammer(v, "#/elev/by", `rum → ${hash}`);
  }
});

test("mitt i laddningen av rummet: inget rum öppnas i byn", async () => {
  await v.starta("#/elev/hus");
  const slapp = v.haller("rumkod");
  v.till("#/elev/rum");
  await v.vanta(100);
  v.till("#/elev/skolan");
  await v.vanta(1000);
  slapp();
  await v.lugn();
  stammer(v, "#/elev/by");
  assert.equal(v.oppningar, 0);
});
