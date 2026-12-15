// ============================================================================
// Tester: dekormat man kan äta (#925, epic Köket)
//   • katalogen: 10 rätter (mat-katalog.js) i den egna sub-fliken 🍰 Mat,
//     billigt → dyrt, `mat: true`, köps EN gång (inte multi), ingen djurmat
//   • lazy: varor + konst slås in först av loadCollectionArt()
//   • konsten: fyra tuggsteg (hel, 3/4, 1/2, 1/4) i samma viewBox och storlek
//   • servern säljer dem (butikVara/kopVara) – en gång – och har samma katalog
//   • matSteg (data-room.js) och regel-listan i firestore.rules följer katalogen
//   • rummet: klick = tugga, ritas ovanpå möblerna, fri zon; kamratbesöket visar
//     steget men har ingen tugga; inget rör appleCount/data-pet.js
//   • Emoji ≤ 12, bootgrafen orörd, filerna under 400 rader
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { getItem, itemsInCategory, isMultiItem, isFlatItem, isGardenItem, isHouseItem, isWearable, isConsumable, MOBLER_UNDERGRUPPER } from "../src/shop-items.js";
import { itemSvg, itemSize, loadCollectionArt, kanRoteras, kanVandas } from "../src/art-items.js";
import { MAT_VAROR, MAT_TUGGOR } from "../src/mat-katalog.js";
import { butikVara, kopVara } from "../src/butik-core.js";

const IDN = MAT_VAROR.map((it) => it.id);
const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("katalogen: 10 rätter i sub-fliken Mat, billigt → dyrt, en gång, unika nya id:n", () => {
  assert.equal(IDN.length, 10);
  assert.equal(new Set(IDN).size, 10);
  assert.equal(MAT_TUGGOR, 4);
  assert.ok(MOBLER_UNDERGRUPPER.some((g) => g.id === "mat"), "sub-fliken Mat finns");
  let pris = 0;
  for (const it of MAT_VAROR) {
    assert.ok(it.id.startsWith("mat-"), it.id);
    assert.equal(it.category, "mobler");
    assert.equal(it.undergrupp, "mat");
    assert.equal(it.mat, true);
    assert.equal(it.collection, undefined, `${it.id}: säljs året runt`);
    assert.ok(it.name && it.emoji);
    assert.ok(Number.isInteger(it.price) && it.price >= 20 && it.price <= 100, `${it.id} pris ${it.price}`);
    assert.ok(it.price >= pris, `${it.id}: billigt → dyrt`);
    pris = it.price;
    assert.ok(!isMultiItem(it), `${it.id} köps en gång`);
    assert.ok(!isConsumable(it.id), `${it.id} förbrukas aldrig`);
  }
});

test("lazy: före loadCollectionArt finns varken varor eller konst, efter syns de i Mat", async () => {
  assert.equal(getItem("mat-tarta") ?? null, null, "katalogen slås in lazy (shop-items.js vid sin gräns)");
  assert.equal(itemSvg("mat-tarta"), null);
  await loadCollectionArt();
  const mat = itemsInCategory("mobler").filter((it) => it.undergrupp === "mat").map((it) => it.id);
  assert.deepEqual(mat, IDN);
  for (const id of IDN) {
    assert.ok(!isGardenItem(id) && !isHouseItem(id) && !isWearable(id) && !isFlatItem(id), `${id} placeras i rummet`);
    assert.equal(isMultiItem(id), false, `${id}: ett exemplar`);
  }
});

test("konsten: fyra olika tuggsteg i samma viewBox och storlek, seriens kontur, inga trasiga koordinater", async () => {
  await loadCollectionArt();
  for (const id of IDN) {
    const steg = [0, 1, 2, 3].map((s) => itemSvg(id, { steg: s }));
    for (const [i, svg] of steg.entries()) {
      assert.ok(svg && svg.startsWith("<svg"), `${id} steg ${i}`);
      assert.ok(svg.includes(`aria-label="${getItem(id).name}"`));
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${id} steg ${i}`);
      assert.match(svg, /viewBox="0 0 56 44"/, `${id} steg ${i}: samma viewBox → samma golvpunkt`);
      assert.match(svg, /stroke="#3B3350"/, `${id}: seriens kontur`);
    }
    assert.equal(new Set(steg).size, 4, `${id}: fyra olika bilder`);
    assert.equal(itemSvg(id, { steg: 9 }), steg[0], "okänt steg = hel");
    const { w, h } = itemSize(id);
    assert.ok(w >= 1.6 && w <= 3.2 && h > 1 && h < 2.6, `${id} storlek ${w}×${h}`);
    assert.equal(kanRoteras(id), false, `${id}: ingen ⟳`);
    assert.ok(kanVandas(id), `${id}: ↔ vänd går`);
  }
});

test("butikKop-kärnan: varje rätt köps till katalogpriset EN gång", () => {
  for (const it of MAT_VAROR) {
    const vara = butikVara(it.id);
    assert.ok(vara, `${it.id} finns i serverns katalog`);
    assert.equal(vara.price, it.price);
    const r = kopVara({ coins: 500, ownedItems: [] }, vara, { nu: 1 });
    assert.equal(r.ok, true, it.id);
    assert.equal(r.patch.coins, 500 - it.price, `${it.id}: priset ur katalogen`);
    assert.deepEqual(r.patch.ownedItems, [it.id]);
    assert.equal(r.patch.ownedCounts, undefined, `${it.id}: ingen räknare (inte multi)`);
    assert.equal(r.patch.appleCount, undefined, `${it.id}: ingen djurmat`);
    const igen = kopVara({ coins: 500, ownedItems: [it.id] }, vara, { nu: 1 });
    assert.equal(igen.ok, true);
    assert.equal(igen.patch, null, `${it.id}: redan ägd → inget dras`);
    assert.equal(kopVara({ coins: it.price - 1, ownedItems: [] }, vara, { nu: 1 }).ok, false, `${it.id}: för lite pengar`);
  }
});

test("servern har samma katalog och synklistan tar med den", () => {
  assert.equal(src("functions/butik/mat-katalog.js"), src("src/mat-katalog.js"), "kör npm run sync:butik");
  assert.match(src("admin/sync-butik-functions.mjs"), /"mat-katalog\.js", \/\/ #925/);
  assert.match(src("src/butik-core.js"), /\.\.\.MAT_VAROR, /);
});

test("tuggsteget: matSteg läser 1–3, allt annat = hel; regel-listan = katalogen", async () => {
  // data-room.js importerar Firebase från CDN – plocka ut den rena hjälparen ur källan.
  const kod = src("src/data-room.js").match(/export function matSteg\(sd, id\) \{[\s\S]*?\n\}/)[0];
  const matSteg = new Function(`${kod.replace("export ", "")}; return matSteg;`)();
  assert.equal(matSteg({ matTugg: { "mat-tarta": 2 } }, "mat-tarta"), 2);
  for (const v of [0, 4, 1.5, "2", null, -1]) assert.equal(matSteg({ matTugg: { "mat-tarta": v } }, "mat-tarta"), 0, JSON.stringify(v));
  assert.equal(matSteg({}, "mat-tarta"), 0);
  assert.equal(matSteg(null, "mat-tarta"), 0);
  const regler = src("firestore.rules");
  const lista = regler.match(/function matTuggNycklarOk[\s\S]*?a\.hasOnly\(\[([^\]]+)\]\)/)[1];
  assert.deepEqual(lista.match(/'[^']+'/g).map((s) => s.slice(1, -1)), IDN, "MAT_IDS i firestore.rules = MAT_VAROR");
  for (const id of IDN) assert.match(regler, new RegExp(`\\(!\\('${id}' in a\\) \\|\\| matTuggEnOk\\(nt, ot, '${id}'\\)\\)`), id);
  assert.match(regler, /isSelf\(studentId\) && kopAvatarOk\(\) && brakdrakeOk\(\) && schackOk\(\) && matTuggOk\(\)\) \|\| isAdmin\(\);/);
});

test("rummet: klick = tugga, fri zon, ritas överst; kamraten ser steget men äter inte; ingen djurmat", () => {
  const rum = src("src/varld-rum.js");
  assert.match(rum, /it\.category === "mobler" && !it\.vagg && !it\.mat/, "dekormat i fri zon (isFloorItem)");
  assert.match(rum, /arMat\(itemIdFromKey\(k\)\) \? 2 : 1/, "ritas ovanpå möblerna");
  assert.match(rum, /else if \(arMat\(itemIdFromKey\(drag\.id\)\)\) \{\s*tugga\(drag\.id\)/, "klick utan drag = tugga");
  assert.match(rum, /itemSvg\(id, \{ rot, steg: matSteg\(id\) \}\)/);
  assert.match(rum, /data\.sparaMatTugga\(id, steg, uppAten\)/);
  const tugga = rum.match(/function tugga\(key\) \{[\s\S]*?\n  \}/)[0];
  assert.doesNotMatch(tugga, /apple|petData|pets\b|djur/i, "tuggan rör aldrig djurmaten");
  const kamrat = src("src/pages-klasskamrat.js");
  assert.match(kamrat, /itemSvg\(id, \{ rot, steg: data\.matSteg\(sd, id\) \}\)/, "besökaren ser steget");
  assert.doesNotMatch(kamrat, /sparaMatTugga|tugga\(/, "besökaren kan inte äta");
  assert.doesNotMatch(src("src/data-pet.js"), /matTugg|mat-katalog/);
  const spara = src("src/data-room.js").match(/export async function sparaMatTugga[\s\S]*?\n\}/)[0];
  assert.match(spara, /deleteField\(\)/);
  assert.match(spara, /\.placements`\] = uppAten\.placements/, "fjärde tuggan tar bort placeringen i samma skrivning");
  assert.doesNotMatch(spara, /apple|coins|ownedItems/);
});

test("Emoji ≤ 12 i namn och emoji-fallback (#590)", () => {
  const { intervall, sekvenser } = JSON.parse(readFileSync(new URL("fixtures/emoji-13-plus.json", import.meta.url), "utf8"));
  const sub = MOBLER_UNDERGRUPPER.find((g) => g.id === "mat").rubrik;
  for (const text of [...MAT_VAROR.map((it) => `${it.name}${it.emoji}`), sub, "😋 Mums!"]) {
    for (const t of text.replace(/️/g, "")) {
      const cp = t.codePointAt(0);
      assert.ok(!(cp > 0x2000 && intervall.some(([a, b]) => cp >= a && cp <= b)), `${text}: ${t} är Emoji 13+`);
    }
    for (const s of sekvenser) assert.ok(!text.includes(s), `${text}: ${s}`);
  }
});

test("bootgrafen orörd och 400-radersgränsen hålls", () => {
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
  for (const f of ["src/mat-katalog.js", "src/art-mat.js"]) {
    assert.ok(!seen.has(f), `${f} laddas lazy`);
    assert.ok(src(f).split("\n").length <= 401, `${f} ≤ 400 rader`);
  }
  for (const f of ["shop-items.js", "art-items.js"]) assert.ok(src(`src/${f}`).split("\n").length <= 400, `${f} ≤ 400 rader`);
});
