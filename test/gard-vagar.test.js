// Vägarna till gården (#1027): gömd gård leder till huset och syns ingenstans i husvärlden. Med gården påslagen: gard-vagar-pa.test.js.
// Kör: node --test test/gard-vagar.test.js
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { GARD } from "./helpers/gard-lage.js";
import { El } from "./helpers/prov-mini-dom.js";
import { stammer } from "./helpers/varld-platser.js";
import { skapaVarld } from "./helpers/varld-rigg.js";

let v;
before(async () => { v = await skapaVarld(); });
const arPa = (hash, var_) => stammer(v, hash, var_);
const HIT = /(?<!träd)gården|laggård|hagen|\bladan\b|odla|odling|skörd|baksida/i;
const LANKAR = ["#/elev/gard", "#/elev/laggard"];

/** All text eleven kan se eller få uppläst, också i det som är gömt just nu. */
function texter() {
  const ut = [];
  const ga = (n) => {
    for (const a of ["aria-label", "title"]) if (n.getAttribute(a)) ut.push(n.getAttribute(a));
    for (const c of n.childNodes) if (c instanceof El) ga(c); else ut.push(c.textContent);
  };
  ga(document.getElementById("app"));
  return ut.filter((t) => HIT.test(t));
}
/** Kör resan i små steg. → alla nivåer som har synts på vägen */
async function nivaer() {
  const sedda = new Set();
  for (let i = 0; i < 100; i++) {
    await v.vanta(20);
    sedda.add(v.lage().niva);
  }
  await v.lugn();
  return [...sedda];
}

test("skylten på framsidan, och texterna i husvärlden", async () => {
  await v.starta("#/elev/hus");
  assert.equal(!!document.getElementById("gard-skylt"), GARD);
  if (!GARD) {
    for (const hash of ["#/elev/hus", "#/elev/rum", "#/elev/by", "#/elev/skolan"]) {
      v.till(hash);
      await v.lugn();
      assert.deepEqual(texter(), [], hash);
    }
    return;
  }
  v.klick("gard-skylt");
  await v.lugn();
  arPa("#/elev/gard");
  assert.ok(texter().length > 0);
});

test("en gammal länk som öppnas direkt", async () => {
  for (const lank of LANKAR) {
    v.oppna(lank);
    const sedda = await nivaer();
    arPa(lank);
    if (!GARD) assert.deepEqual(sedda.filter(Boolean), ["hus"], "inget annat blinkar till");
  }
});

test("gömd: en gammal länk inifrån appen leder till huset, och bakåtknappen går vidare", { skip: GARD }, async () => {
  for (const lank of LANKAR) {
    await v.starta("#/elev/by");
    v.till("#/elev/rum");
    await v.lugn();
    v.till(lank);
    assert.ok((await nivaer()).every((n) => ["rum", "hus"].includes(n)));
    arPa("#/elev/hus", lank);
    v.bakat();
    await v.lugn();
    arPa("#/elev/rum", "bakåt till där eleven var");
    v.bakat();
    await v.lugn();
    arPa("#/elev/hus", "ett steg ut ur rummet, som förut (#697)");
    v.bakat();
    await v.lugn();
    arPa("#/elev/by");
  }
});

test("gömd: bakåt från en länk öppnad vid huset kommer förbi huset", { skip: GARD }, async () => {
  await v.starta("#/elev/by");
  v.till("#/elev/hus");
  await v.lugn();
  v.till("#/elev/gard");
  await v.lugn();
  arPa("#/elev/hus");
  for (let i = 0; i < 2; i++) {
    v.bakat();
    await v.lugn();
  }
  arPa("#/elev/by", "bakåtknappen fastnar inte");
});

test("gömd: gårdens kod och data laddas aldrig", { skip: GARD }, async () => {
  const slapp = [v.haller("getFarm"), v.haller("gardmodul")];
  await v.starta("#/elev/rum");
  for (const lank of LANKAR) {
    v.till(lank);
    await v.lugn();
    arPa("#/elev/hus");
    v.till("#/elev/rum");
    await v.lugn();
    arPa("#/elev/rum");
  }
  slapp.forEach((s) => s());
  assert.equal(document.getElementById("gard-lager").children.length, 0);
});
