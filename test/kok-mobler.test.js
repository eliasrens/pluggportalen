// ============================================================================
// Tester: köksmöblerna i sub-fliken 🍳 Kök (#923, epic Köket)
//   • katalogen: 12 nya "mobler" (kok-katalog.js) i Kök, 60–250, billigt → dyrt;
//     kylskåpet ligger kvar med samma id
//   • lazy: varorna och konsten slås in först av loadCollectionArt()
//   • servern säljer dem (butikVara/kopVara, multi-varor) och har samma katalog
//   • konsten i seriens stil; väggsakerna (vagg) hänger utan skugga
//   • ⟳ fyra riktningar (samma höjd) + ↔ vänd för alla tolv
//   • bänkraden: samma höjd/skala, snappaRad lägger dem kant i kant
//   • konstfilerna ligger utanför bootgrafen och under 400 rader
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { getItem, itemsInCategory, isFlatItem, isMultiItem, isGardenItem, isHouseItem, isWearable } from "../src/shop-items.js";
import {
  itemSvg, itemSize, itemVy, loadCollectionArt, kanRoteras, kanVandas, vridPlacering, riktningsFalt,
} from "../src/art-items.js";
import { KOK_VAROR } from "../src/kok-katalog.js";
import { butikVara, kopVara } from "../src/butik-core.js";
import { snappaRad, dragPos } from "../src/rum-promenad-golv.js";

const KOK = KOK_VAROR.map((it) => it.id);
const BANKRAD = KOK_VAROR.filter((it) => it.rad === "bank").map((it) => it.id);
const VAGG = KOK_VAROR.filter((it) => it.vagg).map((it) => it.id);
const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("katalogen: 12 köksmöbler i Kök, 60–250, billigt → dyrt, nya unika id:n", () => {
  assert.equal(KOK.length, 12);
  assert.equal(new Set(KOK).size, 12);
  let pris = 0;
  for (const it of KOK_VAROR) {
    assert.ok(it.id.startsWith("kok-"), it.id);
    assert.equal(it.category, "mobler");
    assert.equal(it.undergrupp, "kok");
    assert.equal(it.collection, undefined, `${it.id}: ingen säsongsvara`);
    assert.ok(it.name && it.emoji, it.id);
    assert.ok(Number.isInteger(it.price) && it.price >= 60 && it.price <= 250, `${it.id} pris ${it.price}`);
    assert.ok(it.price >= pris, `${it.id}: priserna stiger`);
    pris = it.price;
  }
  assert.equal(getItem("kylskap").undergrupp, "kok", "kylskåpet ligger kvar i Kök");
  assert.equal(getItem("kylskap").rad, "bank", "kylskåpet ställer sig i bänkraden");
  assert.deepEqual(VAGG.sort(), ["kok-flakt", "kok-hylla", "kok-overskap"]);
});

test("lazy: före loadCollectionArt finns varken varor eller konst, efter syns de i Kök", async () => {
  assert.equal(getItem("kok-spis") ?? null, null, "katalogen slås in lazy (shop-items.js vid sin gräns)");
  assert.equal(itemSvg("kok-spis"), null);
  await loadCollectionArt();
  const kok = itemsInCategory("mobler").filter((it) => it.undergrupp === "kok").map((it) => it.id);
  for (const id of KOK) assert.ok(kok.includes(id), `${id} syns i Kök`);
  assert.ok(kok.includes("kylskap"));
  for (const id of KOK) {
    assert.ok(!isGardenItem(id) && !isHouseItem(id) && !isWearable(id) && !isFlatItem(id), `${id} placeras i rummet`);
    assert.ok(isMultiItem(id), `${id} kan ägas i flera exemplar`);
  }
});

test("servern säljer varje köksmöbel till katalogpriset; andra exemplaret räknas upp", () => {
  for (const it of KOK_VAROR) {
    const vara = butikVara(it.id);
    assert.ok(vara, `${it.id} finns på servern`);
    const r = kopVara({ coins: 1000, ownedItems: [] }, vara, { nu: 1 });
    assert.equal(r.ok, true, it.id);
    assert.equal(r.patch.coins, 1000 - it.price);
    assert.deepEqual(r.patch.ownedItems, [it.id]);
    const r2 = kopVara({ coins: 1000, ownedItems: [it.id] }, vara, { nu: 1 });
    assert.equal(r2.patch.ownedCounts[it.id], 2, `${it.id}: multi-vara`);
  }
  assert.equal(kopVara({ coins: 59, ownedItems: [] }, butikVara("kok-hylla")).ok, false, "för få mynt");
  assert.equal(src("functions/butik/kok-katalog.js"), src("src/kok-katalog.js"), "kör npm run sync:butik");
  assert.equal(src("functions/butik/butik-core.js"), src("src/butik-core.js"), "kör npm run sync:butik");
});

test("konsten: seriens kontur, kontaktskugga under golvsakerna, ingen under väggsakerna", async () => {
  await loadCollectionArt();
  for (const id of KOK) {
    const svg = itemSvg(id);
    assert.ok(svg && svg.startsWith("<svg"), `${id} har konst`);
    assert.ok(svg.includes(`aria-label="${getItem(id).name}"`));
    assert.doesNotMatch(svg, /NaN|undefined/, id);
    assert.match(svg, /stroke="#3B3350" stroke-width="3"/, `${id}: seriens kontur`);
    assert.equal(/opacity="0\.09"/.test(svg), !VAGG.includes(id), `${id}: skugga bara på golvet`);
    const { w, h } = itemSize(id);
    assert.ok(w >= 2.8 && w <= 7.5 && h > 2 && h < 8, `${id} storlek ${w}×${h}`);
  }
});

test("⟳ alla fyra riktningar (samma höjd) och ↔ vänd, sparas som rot/flip", async () => {
  await loadCollectionArt();
  for (const id of KOK) {
    assert.ok(kanRoteras(id), `${id} kan roteras`);
    assert.ok(kanVandas(id), `${id} kan vändas`);
    const h = itemSize(id).h;
    for (const rot of [1, 2, 3]) {
      assert.doesNotMatch(itemSvg(id, { rot }), /NaN|undefined/, `${id} rot ${rot}`);
      assert.equal(itemSize(id, rot).h, h, `${id} rot ${rot}: samma golvpunkt`);
    }
    assert.notEqual(itemSvg(id, { rot: 1 }), itemSvg(id), `${id}: sidan är en egen ritning`);
    const pos = { x: 40, y: 70 };
    vridPlacering(id, pos, "rot");
    vridPlacering(id, pos, "flip");
    assert.deepEqual(riktningsFalt(JSON.parse(JSON.stringify(pos))), { rot: 1, flip: true }, id);
  }
  // Hörnbänken är ett L: från sidan = framsidan spegelvänd.
  assert.equal(itemVy("kok-hornbank", 1).viewBox, itemVy("kok-hornbank", 0).viewBox);
});

test("bänkraden: modulerna har samma höjd och skala, de höga samma som kylskåpet", async () => {
  await loadCollectionArt();
  const lag = BANKRAD.filter((id) => !["kok-ugn", "kok-kylfrys"].includes(id));
  assert.deepEqual(lag.sort(), ["kok-bank", "kok-diskho", "kok-diskmaskin", "kok-hornbank", "kok-spis"]);
  const h = itemSize("kok-bank").h;
  for (const id of [...lag, "kok-o"]) assert.equal(itemSize(id).h, h, `${id}: samma höjd som bänken`);
  for (const id of ["kok-ugn", "kok-kylfrys"]) assert.ok(Math.abs(itemSize(id).h - itemSize("kylskap").h) < 0.15, id);
  // Samma skala (rem per viewBox-enhet) → skivan är lika tjock och på samma höjd.
  for (const id of lag) {
    const vb = itemVy(id).viewBox.split(" ").map(Number);
    assert.equal(+(itemSize(id).w / vb[2]).toFixed(4), 0.06, id);
  }
});

test("snappaRad: kant i kant med samma underkant; långt bort eller utanför scenen = orört", () => {
  const halv = { halfW: 4.5, halfH: 10 };
  const granne = { x: 30, y: 70, halfW: 4.5, halfH: 10 };
  assert.deepEqual(snappaRad({ x: 40, y: 68 }, halv, [granne]), { x: 39, y: 70 }, "höger om grannen");
  assert.deepEqual(snappaRad({ x: 20.5, y: 71 }, halv, [granne]), { x: 21, y: 70 }, "vänster om grannen");
  // Högre granne (kyl och frys): underkanterna möts, inte centrumen.
  assert.deepEqual(snappaRad({ x: 40, y: 75 }, halv, [{ x: 30, y: 65, halfW: 5, halfH: 15 }]), { x: 39.5, y: 70 });
  assert.deepEqual(snappaRad({ x: 45, y: 70 }, halv, [granne]), { x: 45, y: 70 }, "för långt bort");
  assert.deepEqual(snappaRad({ x: 40, y: 50 }, halv, [granne]), { x: 40, y: 50 }, "annan höjd");
  assert.deepEqual(snappaRad({ x: 96, y: 70 }, halv, [{ ...granne, x: 90 }]), { x: 96, y: 70 }, "skulle hamna utanför scenen");
  assert.deepEqual(snappaRad({ x: 40, y: 70 }, halv, []), { x: 40, y: 70 });
  // A och B står redan kant i kant: C snäpper inte ovanpå B utan till B:s andra sida.
  assert.deepEqual(snappaRad({ x: 40, y: 70 }, halv, [granne, { ...granne, x: 39 }]), { x: 40, y: 70 }, "upptagen plats");
  assert.deepEqual(snappaRad({ x: 47, y: 70 }, halv, [granne, { ...granne, x: 39 }]), { x: 48, y: 70 });
  // Närmaste kandidaten vinner.
  assert.deepEqual(snappaRad({ x: 39.5, y: 70 }, halv, [granne, { ...granne, x: 49.5 }]), { x: 39, y: 70 });
  assert.deepEqual(dragPos({ px: 50, py: 20, halfW: 4, halfH: 5, zon: "vagg" }), { x: 50, y: 20 }, "väggzonen når högt");
});

test("rummet: väggsakerna i väggzonen, bänkraden snäpper; konsten utanför bootgrafen, ≤ 400 rader", () => {
  const rum = src("src/varld-rum.js");
  assert.match(rum, /it\.category === "mobler" && !it\.vagg/, "vagg → väggzonen (isFloorItem)");
  assert.match(rum, /snappaRad\(\{ x, y \}, drag, radGrannar\(drag\)\)/);
  assert.match(src("src/rum-promenad-golv.js"), /const p = flytt\(drag, x, y\) \|\| \{ x, y \}/);
  const re = /(?:^|[;\n])\s*(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?["']([^"']+)["']/g;
  const seen = new Set(["src/app.js"]);
  const q = ["src/app.js"];
  while (q.length) {
    const f = q.shift();
    for (const m of src(f).matchAll(re)) {
      if (!m[1].startsWith(".")) continue;
      const p = posix.normalize(posix.join(posix.dirname(f), m[1]));
      if (!seen.has(p)) { seen.add(p); q.push(p); }
    }
  }
  for (const f of ["src/art-furniture-kok.js", "src/art-furniture-vyer-kok.js", "src/kok-katalog.js"]) {
    assert.ok(!seen.has(f), `${f} laddas lazy`);
  }
  for (const f of ["art-furniture-kok.js", "art-furniture-vyer-kok.js", "kok-katalog.js", "shop-items.js", "art-items.js"]) {
    assert.ok(src(`src/${f}`).split("\n").length <= 401, `${f} ≤ 400 rader`);
  }
});
