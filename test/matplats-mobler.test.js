// ============================================================================
// Tester: matplatsens möbler (#924, epic Köket)
//   • katalogen: 8 nya "mobler"-saker i sub-fliken Matplats, 30–180, billigt →
//     dyrt, nya id:n; matbord och stol (Pall) kvar med samma id i Matplats
//   • lazy: före loadCollectionArt finns de inte i webbens SHOP_ITEMS, efter
//     finns varor + SVG i seriens stil (kontur #3B3350, kontaktskugga)
//   • butikKop: varje vara köps till katalogpriset i kärnan (butikVara/kopVara)
//   • ⟳ fyra riktningar för stolarna, bänken och långbordet (samma höjd)
//   • Emoji ≤ 12, bootgrafen orörd, filerna under 400 rader
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { getItem, itemsInCategory, isFlatItem, isMultiItem, isGardenItem, isHouseItem } from "../src/shop-items.js";
import {
  itemSvg, itemSize, itemRiktning, loadCollectionArt, kanRoteras, kanVandas, vridPlacering, riktningsFalt,
} from "../src/art-items.js";
import { MATPLATS_VAROR } from "../src/matplats-katalog.js";
import { butikVara, kopVara } from "../src/butik-core.js";

const NYA = ["bordslopare", "barstol", "koksstol", "barnstol", "matbank", "cafebord", "rundbord", "langbord"];
const VRIDBARA = ["koksstol", "barnstol", "matbank", "langbord"];

test("katalogen: 8 matplatsmöbler, 30–180, billigt → dyrt, alla i Matplats", () => {
  assert.deepEqual(MATPLATS_VAROR.map((it) => it.id), NYA);
  let pris = 0;
  for (const it of MATPLATS_VAROR) {
    assert.equal(it.category, "mobler");
    assert.equal(it.undergrupp, "matplats");
    assert.equal(it.collection, undefined, `${it.id}: säljs året runt`);
    assert.ok(it.name && it.emoji);
    assert.ok(it.price >= 30 && it.price <= 180, `${it.id} ${it.price}`);
    assert.ok(it.price >= pris, `${it.id}: billigt → dyrt`);
    pris = it.price;
  }
});

test("lazy: före laddningen saknas varorna i webben, efter syns de i Möbler & prylar → Matplats", async () => {
  assert.equal(getItem("koksstol"), null, "katalogen laddas lazy (shop-items.js orörd)");
  assert.equal(itemSvg("koksstol"), null);
  await loadCollectionArt();
  const matplats = itemsInCategory("mobler").filter((it) => it.undergrupp === "matplats").map((it) => it.id);
  assert.deepEqual(matplats, ["stol", "matbord", ...NYA], "gamla Pall och matbord först, sedan de nya");
  for (const id of NYA) {
    assert.ok(!isGardenItem(id) && !isHouseItem(id) && !isFlatItem(id), `${id} placeras på golvet i rummet`);
    assert.ok(isMultiItem(id), `${id} kan ägas i flera exemplar`);
  }
});

test("konsten: SVG i seriens stil och i skala med matbordet", async () => {
  await loadCollectionArt();
  for (const id of NYA) {
    const svg = itemSvg(id);
    assert.ok(svg && svg.startsWith("<svg"), `${id} har konst`);
    assert.ok(svg.includes(`aria-label="${getItem(id).name}"`));
    assert.doesNotMatch(svg, /NaN|undefined/, `${id}: inga trasiga koordinater`);
    assert.match(svg, /stroke="#3B3350" stroke-width="(3|2\.2)"/, `${id}: seriens kontur`);
    if (id !== "bordslopare") assert.match(svg, /opacity="0\.09"/, `${id}: kontaktskugga`);
    const { w, h } = itemSize(id);
    assert.ok(w >= 1.8 && w <= 7.5 && h > 1.5 && h < 6, `${id} storlek ${w}×${h}`);
  }
  // Samma skala som det gamla matbordet: rem per viewBox-enhet ≈ 0,0558.
  const skala = (id) => itemSize(id).w / Number(itemSvg(id).match(/viewBox="0 0 (\d+)/)[1]);
  for (const id of ["matbord", ...NYA]) assert.ok(Math.abs(skala(id) - skala("matbord")) < 0.001, `${id} i matbordets skala`);
});

test("⟳ stolarna, bänken och långbordet har fyra riktningar med samma höjd; ↔ vänd för alla", async () => {
  await loadCollectionArt();
  for (const id of NYA) {
    assert.equal(kanRoteras(id), VRIDBARA.includes(id), `${id} ⟳`);
    assert.ok(kanVandas(id), `${id} ↔`);
  }
  for (const id of VRIDBARA) {
    const h = itemSize(id).h;
    for (const rot of [1, 2, 3]) {
      assert.doesNotMatch(itemSvg(id, { rot }), /NaN|undefined/, `${id} rot ${rot}`);
      assert.equal(itemSize(id, rot).h, h, `${id} rot ${rot}: samma höjd → samma golvpunkt`);
    }
    assert.notEqual(itemSvg(id, { rot: 1 }), itemSvg(id), `${id}: sidan är en egen ritning`);
    const pos = { x: 40, y: 80 };
    vridPlacering(id, pos, "rot");
    vridPlacering(id, pos, "flip");
    assert.deepEqual(riktningsFalt(JSON.parse(JSON.stringify(pos))), { rot: 1, flip: true }, `${id}: sparas och laddas om`);
  }
  // Mot bordet: vänster om bordet rot 1 (tittar åt höger), höger om bordet rot 3 (spegelvänd sida).
  assert.deepEqual(itemRiktning("koksstol", { rot: 1 }), { rot: 1, spegel: false });
  assert.deepEqual(itemRiktning("koksstol", { rot: 3 }), { rot: 3, spegel: true });
});

test("butikKop-kärnan: varje matplatsmöbel köps till katalogpriset, multi-vara", () => {
  for (const it of MATPLATS_VAROR) {
    const vara = butikVara(it.id);
    assert.ok(vara, `${it.id} finns i serverns katalog`);
    assert.equal(vara.price, it.price);
    const r = kopVara({ coins: 500, ownedItems: [] }, vara, { nu: 1 });
    assert.equal(r.ok, true, it.id);
    assert.equal(r.patch.coins, 500 - it.price, `${it.id}: priset ur katalogen`);
    assert.deepEqual(r.patch.ownedItems, [it.id]);
    const igen = kopVara({ coins: 500, ownedItems: [it.id] }, vara, { nu: 1 });
    assert.equal(igen.ok, true);
    assert.equal(igen.patch.coins, 500 - it.price, `${it.id}: andra exemplaret kostar igen`);
    assert.equal(kopVara({ coins: it.price - 1, ownedItems: [] }, vara, { nu: 1 }).ok, false, `${it.id}: för lite pengar`);
  }
});

test("Emoji ≤ 12 i namn och emoji-fallback (#590)", () => {
  const { intervall, sekvenser } = JSON.parse(readFileSync(new URL("fixtures/emoji-13-plus.json", import.meta.url), "utf8"));
  for (const it of MATPLATS_VAROR) {
    const text = `${it.name}${it.emoji}`.replace(/️/g, "");
    for (const t of text) {
      const cp = t.codePointAt(0);
      assert.ok(!(cp > 0x2000 && intervall.some(([a, b]) => cp >= a && cp <= b)), `${it.id}: ${t} är Emoji 13+`);
    }
    for (const s of sekvenser) assert.ok(!text.includes(s), `${it.id}: ${s}`);
  }
});

test("bootgrafen orörd och 400-radersgränsen hålls", () => {
  const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  // Samma BFS som test/badrum-mobler.test.js: bara statiska importer från src/app.js.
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
  for (const f of ["src/matplats-katalog.js", "src/art-furniture-matplats.js", "src/art-furniture-vyer-matplats.js"]) {
    assert.ok(!seen.has(f), `${f} laddas lazy`);
    assert.ok(src(f).split("\n").length <= 401, `${f} ≤ 400 rader`);
  }
});
