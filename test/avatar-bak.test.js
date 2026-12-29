// ============================================================================
// Tester: avatarens baksida (#956, epic #953, uppdraget §7.1–7.3)
//   • täckning: alla 42 figurer och 70 plagg, även säsongens
//   • inget ansikte och ingen mage bakifrån; form, färg och kontur finns kvar
//   • lagerordningen: ryggsaker överst, handsaker speglade, ansiktssaker bort
//   • platshållaren byts aldrig ut mot framsidan
//   • bootgrafen är orörd, filerna under 400 rader
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { posix } from "node:path";
import { SHOP_ITEMS, getItem } from "../src/shop-items.js";
import { WEARABLES } from "../src/art-wearables.js";
import { loadCollectionArt } from "../src/art-items.js";
import { AVATARS, CHARACTERS, avatarKonstKlar, avatarName, buyableAvatars } from "../src/avatars.js";
import { STYLE, eyes, stdBody, head } from "../src/art-style.js";
import { avatarBakMarkup, avatarBakSvg, figurBakSort, plaggBakSort, plaggBakSvg } from "../src/avatar-bak/avatar-bak.js";
import { autoBaksida, former } from "../src/avatar-bak/bak-auto.js";
import { BAK_FIGURER, BAK_HUVUD } from "../src/avatar-bak/bak-figurer.js";
import { BAK_PLAGG, SAMMA_BAK } from "../src/avatar-bak/bak-plagg.js";

const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const figurer = [...Object.keys(AVATARS), ...buyableAvatars().map((a) => a.id)];
const plagg = () => SHOP_ITEMS.filter((it) => it.category === "klader");
const iSlot = (slot) => plagg().filter((it) => it.slot === slot);
/** Slottarna i den ordning de ritas i markupen, med figuren som "base". */
const ordning = (html) => [...html.matchAll(/class="af-(?:wear af-)?(base|hatt|ansikte|hals|hand|rygg)/g)].map((m) => m[1]);
const helt = (s, namn) => assert.doesNotMatch(s, /NaN|undefined|null|Infinity/, namn);

// Körs först i processen, innan säsongskonsten är laddad.
test("före laddning: säsongsfiguren är en siluett som aldrig byts mot framsidan", () => {
  assert.equal(CHARACTERS["hw-av-spoke"], undefined);
  const s = avatarBakSvg("hw-av-spoke");
  assert.match(s, /^<svg [^>]*aria-label="[^"]+"/);
  assert.doesNotMatch(s, /data-av-vantar/, "loadAvatarArt ritar framsidan i sådana platshållare");
});

const ladda = () => Promise.all([avatarKonstKlar(), loadCollectionArt()]);

test("alla 42 figurer har en baksida: tre handritade, resten automatiska", async () => {
  await ladda();
  assert.equal(figurer.length, 42);
  for (const id of figurer) {
    const s = avatarBakSvg(id);
    assert.ok(CHARACTERS[id], `${id}: konsten är laddad`);
    assert.ok(s.includes(`viewBox="${STYLE.viewBox}"`) && s.includes(`aria-label="${avatarName(id)} bakifrån"`), id);
    assert.ok(former(s).length >= 5, `${id}: figuren är inte tom`);
    assert.ok(!s.includes(CHARACTERS[id].art), `${id}: inte framsidan`);
    helt(s, id);
  }
  assert.deepEqual(figurer.filter((id) => figurBakSort(id) === "egen"), ["fox", "robot", "tiger"]);
  for (const id of Object.keys(BAK_HUVUD)) assert.ok(figurer.includes(id) && !BAK_FIGURER[id], id);
  assert.equal(avatarBakSvg("finns-inte"), avatarBakSvg("fox"), "okänt id → standardavataren");
});

test("den automatiska baksidan kan läsa all konst (bara platta former)", async () => {
  await ladda();
  for (const id of figurer) {
    const rest = CHARACTERS[id].art.replace(/<(path|ellipse|circle|rect|line)\b[^>]*?\/>/g, "").trim();
    assert.equal(rest, "", `${id}: en form som bak-auto.js inte förstår`);
  }
});

test("inget ansikte och ingen mage bakifrån, men form och kontur finns kvar", async () => {
  await ladda();
  for (const id of figurer) {
    const fram = former(CHARACTERS[id].art);
    const bak = former(autoBaksida(CHARACTERS[id].art, { huvud: BAK_HUVUD[id] }));
    // Ansiktet på ankargriddet: inget ligger ovanpå bakhuvudet utom nackens lager
    // (lejonets man, mantelns krage), och inga ögon, kinder eller pupiller finns kvar.
    const synliga = bak.filter((f) => f.x0 >= 33 && f.x1 <= 67 && f.y0 >= 25 && f.y1 <= 58);
    assert.deepEqual(synliga.map((f) => f.svg), [], `${id}: detalj kvar i ansiktet`);
    assert.ok(!bak.some((f) => f.fyll === STYLE.cheek), `${id}: kinder`);
    // Magen är en ifylld form utan kontur mitt på kroppen (ett bälte är lågt och brett).
    assert.ok(!bak.some((f) => f.fylld && !f.linje && f.h > 12 && f.cy > 60 && f.cy < 105 && Math.abs(f.cx - 50) < 6), `${id}: mage`);
    // Figuren är lika bred och hög som förut: den hoppar inte när den vänder sig.
    const yttre = (l) => {
      const k = l.filter((f) => f.kropp);
      return [Math.min(...k.map((f) => f.x0)), Math.max(...k.map((f) => f.x1)), Math.min(...k.map((f) => f.y0)), Math.max(...k.map((f) => f.y1))];
    };
    const [a, b] = [yttre(bak), yttre(fram)];
    assert.ok(a.every((v, i) => Math.abs(v - b[i]) <= 1.5), `${id}: samma ytterform (${a} mot ${b})`);
  }
});

test("automatiken: svansen överst, bakhuvudet i huvudfärgen, speglad figur", () => {
  const svans = `<path d="M66 92 Q88 96 88 78 Z" fill="#123456" stroke="${STYLE.outline}" stroke-width="3"/>`;
  const ut = autoBaksida(svans + stdBody("#aabbcc", "#ffffff") + head("#ddeeff") + eyes());
  assert.ok(ut.startsWith(`<g transform="translate(100 0) scale(-1 1)">`));
  const f = former(ut);
  assert.equal(f.at(-1).fyll, "#123456", "svansen är närmast den som tittar");
  assert.ok(!ut.includes("#ddeeff") && !ut.includes("#ffffff"), "ansiktets och magens färger är borta");
  assert.ok(f.some((x) => x.cy === 36 && x.fyll === "#aabbcc"));
  assert.ok(autoBaksida(head("#aabbcc")).includes("#aabbcc"), "konst utan kropp kraschar inte");
  assert.doesNotThrow(() => autoBaksida(""));
});

test("alla 70 plagg: ansiktssaker syns inte, resten har en baksida", async () => {
  await ladda();
  assert.deepEqual(
    Object.fromEntries(["hatt", "ansikte", "hals", "hand", "rygg"].map((s) => [s, iSlot(s).length])),
    { hatt: 23, ansikte: 13, hals: 10, hand: 15, rygg: 9 }
  );
  assert.equal(plagg().length, 70);
  for (const it of plagg()) {
    const s = plaggBakSvg(it.id);
    const html = avatarBakMarkup("fox", [it.id]);
    if (it.slot === "ansikte") {
      assert.equal(s, null, it.id);
      assert.equal(plaggBakSort(it.id), null, it.id);
      assert.equal(html, avatarBakMarkup("fox", []), `${it.id}: inget spår i markupen`);
      continue;
    }
    assert.ok(s.startsWith("<svg") && s.includes(`aria-label="${it.name}"`), it.id);
    assert.ok(html.includes(s), it.id);
    helt(html, it.id);
  }
  assert.deepEqual(plagg().filter((it) => plaggBakSort(it.id) === "egen").map((it) => it.id).sort(), ["cape", "halsduk", "keps"]);
  assert.equal(plaggBakSvg("finns-inte"), null);
  assert.equal(plaggBakSvg("soffa"), null, "bara kläder");
});

test("egna baksidor och samma-listan: samma ram som framsidan, rätt slottar", async () => {
  await ladda();
  for (const [id, w] of Object.entries(BAK_PLAGG)) {
    assert.equal(w.viewBox, WEARABLES[id].viewBox, `${id}: hoppar inte när figuren vänder sig`);
    assert.equal(w.par, WEARABLES[id].par, id);
  }
  for (const id of SAMMA_BAK) {
    assert.ok(["hatt", "hals"].includes(getItem(id)?.slot), `${id}: hatt eller halssak`);
    assert.ok(!BAK_PLAGG[id], id);
    assert.ok(plaggBakSvg(id).includes(`>${WEARABLES[id].art}<`), `${id}: exakt framsidan`);
  }
});

test("lagerordningen bakifrån: ryggsaken överst på alla figurer, vad som än bärs", async () => {
  await ladda();
  const klader = ["cape", "ballong", "glasogon", "keps", "halsduk"];
  for (const id of figurer) {
    assert.deepEqual(ordning(avatarBakMarkup(id, klader)), ["base", "hals", "hatt", "hand", "rygg"], id);
  }
  for (const it of iSlot("rygg")) {
    assert.equal(ordning(avatarBakMarkup("fox", [it.id, "keps", "svard"])).at(-1), "rygg", it.id);
  }
  assert.deepEqual(ordning(avatarBakMarkup("fox", null)), ["base"]);
  assert.deepEqual(ordning(avatarBakMarkup("fox", ["finns-inte", "soffa"])), ["base"]);
});

test("handsaker speglas till andra sidan, hattar och halssaker ligger kvar", async () => {
  await ladda();
  const css = src("src/styles/08-avatar-klader.css");
  const [, left, bredd] = css.match(/\.af-hand \{[^}]*left: (\d+)%; width: (\d+)%/).map(Number);
  for (const it of iSlot("hand")) {
    const html = avatarBakMarkup("fox", [it.id]);
    assert.ok(html.includes(`<span class="af-wear af-hand" style="left:${100 - left - bredd}%">`), `${it.id}: speglad box`);
    assert.match(plaggBakSvg(it.id), /<g transform="translate\(\d+ 0\) scale\(-1 1\)">/, `${it.id}: speglad bild`);
  }
  for (const it of [...iSlot("hatt"), ...iSlot("hals")]) {
    assert.ok(avatarBakMarkup("fox", [it.id]).includes(`<span class="af-wear af-${it.slot}"><svg`), it.id);
  }
});

test("bootgrafen är orörd: src/avatar-bak/ nås bara med import()", () => {
  const re = /(?:^|[;\n])\s*(?:import|export)\s+(?:[^'"]*?\sfrom\s+)?["']([^"']+)["']/g;
  const seen = new Set(["src/app.js"]);
  const q = ["src/app.js"];
  while (q.length) {
    const f = q.pop();
    for (const m of src(f).matchAll(re)) {
      if (!m[1].startsWith(".")) continue;
      const p = posix.normalize(posix.join(posix.dirname(f), m[1]));
      if (!seen.has(p)) { seen.add(p); q.push(p); }
    }
  }
  assert.ok(seen.has("src/avatars.js"), "grafen är verkligen läst");
  assert.deepEqual([...seen].filter((f) => f.startsWith("src/avatar-bak/")), []);
  for (const f of readdirSync(new URL("../src/avatar-bak/", import.meta.url))) {
    assert.ok(src(`src/avatar-bak/${f}`).split("\n").length <= 400, `${f} ≤ 400 rader`);
  }
});

test("granskningsbladet visar alla figurer och plagg fram och bak", () => {
  const html = src("preview/preview-avatar-bakifran.html");
  for (const m of ["avatarMarkup(figur, plagg)", "avatarBakMarkup(figur, plagg)", "buyableAvatars()", "avatarKonstKlar()", `it.category === "klader"`]) {
    assert.ok(html.includes(m), m);
  }
});
