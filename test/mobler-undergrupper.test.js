// ============================================================================
// Tester: Möbler & prylar har sub-flikar (#922, epic Köket)
//   • MOBLER_UNDERGRUPPER = Kök · Matplats · Mat (dekormaten, #925) · Vardagsrum ·
//     Sovrum · Badrum · Förvaring & övrigt, i den ordningen
//   • VARJE möbel i fliken (category "mobler", ej samlingsvara) har en giltig
//     `undergrupp` – även de som registreras lazy. Nya möbler (B–D) MÅSTE taggas.
//   • säsongsmöblerna (hw-*, jul-*) ligger kvar i sina samlingar, otaggade
//   • pages-shop.js ritar fliken med sub-flikar och minns vald sub-flik
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOBLER_UNDERGRUPPER, SHOP_ITEMS, getItem, itemsInCategory, itemsInCollection } from "../src/shop-items.js";
import { loadCollectionArt } from "../src/art-items.js";

const IDN = MOBLER_UNDERGRUPPER.map((g) => g.id);

function assertAllaTaggade() {
  const mobler = itemsInCategory("mobler");
  assert.ok(mobler.length >= 29, `minst de 29 gamla möblerna (${mobler.length})`);
  for (const it of mobler) {
    assert.ok(IDN.includes(it.undergrupp), `${it.id}: undergrupp "${it.undergrupp}" ska vara en av ${IDN.join(", ")}`);
  }
}

test("sub-flikarna: sju stycken i rätt ordning, unika id:n, rubrik med namn", () => {
  assert.deepEqual(IDN, ["kok", "matplats", "mat", "vardagsrum", "sovrum", "badrum", "forvaring"]);
  const namn = MOBLER_UNDERGRUPPER.map((g) => g.rubrik.replace(/^\S+\s/, ""));
  assert.deepEqual(namn, ["Kök", "Matplats", "Mat", "Vardagsrum", "Sovrum", "Badrum", "Förvaring & övrigt"]);
});

test("varje möbel i fliken har exakt en giltig sub-flik", () => {
  assertAllaTaggade();
});

test("varje möbel har en sub-flik även efter lazy-laddningen (samlingar, B–D)", async () => {
  await loadCollectionArt();
  assertAllaTaggade();
});

test("grupperingen följer uppdraget (§1)", () => {
  const grupp = (id) => getItem(id)?.undergrupp;
  const vantat = {
    kok: ["kylskap"],
    matplats: ["matbord", "stol"],
    vardagsrum: ["soffa", "fatolj", "tv", "matta"],
    sovrum: ["sang", "enkelsang", "vaningsang"],
    badrum: ["badrumsmatta", "tvattkorg", "handdukstork", "toalett", "handfat", "dusch", "badkar", "tvattmaskin"],
    forvaring: ["bokhylla", "byra", "garderob"],
  };
  for (const [g, ids] of Object.entries(vantat)) for (const id of ids) assert.equal(grupp(id), g, id);
  // Ingen sub-flik är tom i dag.
  for (const g of IDN) assert.ok(itemsInCategory("mobler").some((it) => it.undergrupp === g), `${g} har varor`);
});

test("säsongsmöblerna ligger kvar i sina samlingar och syns inte i Möbler & prylar", async () => {
  await loadCollectionArt();
  const flik = new Set(itemsInCategory("mobler").map((it) => it.id));
  const sasong = SHOP_ITEMS.filter((it) => it.category === "mobler" && it.collection);
  assert.ok(sasong.some((it) => it.id.startsWith("hw-")), "Halloween-möblerna finns");
  for (const it of sasong) {
    assert.ok(!flik.has(it.id), `${it.id} inte i Möbler & prylar`);
    assert.ok(itemsInCollection(it.collection).includes(it), `${it.id} i sin samling`);
    assert.equal(it.undergrupp, undefined, `${it.id}: samlingsvaror taggas inte`);
  }
});

test("pages-shop.js: möbelfliken ritas med sub-flikar ur MOBLER_UNDERGRUPPER och minns valet", () => {
  const src = readFileSync(new URL("../src/pages-shop.js", import.meta.url), "utf8");
  assert.match(src, /MOBLER_UNDERGRUPPER/);
  assert.match(src, /cat\.id === "mobler" \? moblerSektioner\(\)/);
  assert.match(src, /\[BAKSIDAN_TAB\.id, "mobler", \.\.\.samlingar/, "activeSub (localStorage) har en plats för möblerna");
});

test("servern har samma katalog (functions/butik/shop-items.js)", () => {
  const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  assert.equal(src("functions/butik/shop-items.js"), src("src/shop-items.js"), "kör npm run sync:butik");
});
