// ============================================================================
// Havshoppet (#970): biomen är bara data. Kör: node --test test/hopp-biom.test.js
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { T, ritat, spel, starta, svara, synliga, text, till, vidVarjeTest, rig } from "./helpers/hopp-rig.js";
import { slaIhop } from "../src/tre/geometri.js";
import { BIOM } from "../src/hopp/biom/index.js";
import { BLOCK_BREDD } from "../src/hopp/hopp-rorelse.js";
import { SAK } from "../src/hopp/hopp-dekor.js";
import { BLOCK_DJUP, BLOCK_TOPP } from "../src/hopp/hopp-vy.js";

vidVarjeTest();

const HOPP_MAPP = new URL("../src/hopp/", import.meta.url);

test("registret: tre biom i uppdragets ordning, och filnamnen har inga å, ä eller ö", () => {
  assert.deepEqual(BIOM.map((b) => b.namn), ["Ishavet", "Sköldpaddslagunen", "Näckrosdammen"]);
  for (const b of BIOM) assert.match(b.id, /^[a-z]+$/);
  const filer = readdirSync(new URL("biom/", HOPP_MAPP));
  for (const b of BIOM) assert.ok(filer.includes(`${b.id}.js`), b.id);
});

test("inget utanför biom/ känner till ett visst biom", () => {
  for (const f of readdirSync(HOPP_MAPP).filter((n) => n.endsWith(".js"))) {
    const kod = readFileSync(new URL(f, HOPP_MAPP), "utf8").replace(/^\s*(\/\/|\/?\*).*$/gm, "").replace(/\/\/.*$/gm, "").replace(/\/\*.*?\*\//g, "");
    for (const b of BIOM) assert.ok(!kod.includes(b.id) && !kod.includes(b.namn), `${f}: ${b.id}`);
  }
});

for (const b of BIOM) {
  test(`${b.namn}: blocket och ön håller måtten, också med huvudet uppe`, () => {
    const matt = (delar) => { const g = slaIhop(T, delar); g.computeBoundingBox(); return g.boundingBox; };
    const inom = (r, bredd, djup, vad) => {
      assert.ok(r.min.x >= -bredd / 2 - 0.02 && r.max.x <= bredd / 2 + 0.02, `${vad} bredd ${r.min.x} … ${r.max.x}`);
      assert.ok(r.min.z >= -djup / 2 - 0.02 && r.max.z <= djup / 2 + 0.02, `${vad} djup ${r.min.z} … ${r.max.z}`);
    };
    const block = matt(b.block(T));
    inom(block, BLOCK_BREDD, BLOCK_DJUP, "blocket");
    assert.ok(Math.abs(block.max.y - BLOCK_TOPP) < 0.001, "ovansidan, där fötterna är");
    if (b.rorlig) inom(matt(b.rorlig.delar(T)), BLOCK_BREDD, BLOCK_DJUP, "den rörliga delen");
    inom(matt(b.o(T)), 6, 3.4, "ön");
    assert.ok(b.plask.toner.length && /^#[0-9a-f]{6}$/.test(b.vag));
    for (const k of ["block", "o", "sak", ...(b.himmel3d ? ["himmel"] : [])]) assert.match(b.platt[k], /^<(polygon|ellipse) /, k);
    const sak = matt(b.sak(T)); // höjden 0 = vattenytan
    inom(sak, 2 * SAK.radie, 2 * SAK.radie, "saken i vattnet");
    assert.ok(sak.max.y <= SAK.hojd + 0.02 && sak.min.y < 0, `foten går under vattnet: ${sak.min.y} … ${sak.max.y}`);
    assert.ok(!/NaN|undefined/.test(JSON.stringify(b.platt)));
  });
}

test("högst 25 ritanrop i varje biom, som mest i plasket med allt framme", () => {
  starta();
  const mest = [0, 0, 0];
  for (let biom = 0; biom < 3; biom++) {
    const rakna = (n) => { for (let i = 0; i < n; i++) { rig.ruta(); mest[biom] = Math.max(mest[biom], synliga()); } };
    for (const ratt of [true, true, true, true, true, false, true, false]) { svara(ratt); rakna(20); }
    for (let i = 0; i < 5; i++) svara(true);
    till("val");
  }
  assert.ok(mest.every((n) => n >= 8 && n <= 25), mest.join());
});

test("ett fjärde biom: bara data till, och spelet går igenom det till varv 2 i 3D och 2D", () => {
  const { rorlig, dyk, ljus, ...enkelt } = BIOM[1];
  const biomen = [...BIOM, { ...enkelt, id: "nytt", namn: "Nya havet" }];
  for (const platt of [false, true]) {
    starta({ biomen, platt });
    for (let i = 0; i < 30; i++) svara(true);
    till("val");
    assert.equal(text(".hopp-varv"), "Nya havet");
    svara(false);
    till("val");
    for (let i = 0; i < 10; i++) svara(true);
    till("val");
    assert.equal(text(".hopp-varv"), "Ishavet, varv 2");
    spel.stada();
  }
  assert.equal(ritat.slappt, 1);
});

test("sköldpaddan tittar upp när eleven landar och dyker vid fel svar", () => {
  starta();
  for (let i = 0; i < 10; i++) svara(true);
  svara(true);
  till("val");
  const { block } = spel.scen.bana;
  assert.deepEqual(block.filter((b) => b.iBruk).map((b) => Math.round(b.titt)).sort(), [0, 0, 0, 0, 1]);
  svara(false);
  rig.ruta(30);
  assert.equal(block.filter((b) => b.iBruk && b.dyk === 1).length, 1);
  assert.ok(BIOM[1].rorlig.vinkel > 0 && BIOM[1].dyk < 0, "upp åt ett håll, ner åt det andra");
});
