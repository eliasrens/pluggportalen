// ============================================================================
// En sak i taget i handen på vanliga kartan (#964): samma regel som i 3D (#963).
// Kör den riktiga motorn och de riktiga 2D-scenerna mot en mini-DOM. Vad som syns
// avgörs av klassen .adv-handsak och regeln i games.css, som har ett eget test.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { THEMES } from "../src/adventure/themes/index.js";
import { testTheme } from "../src/adventure/themes/test-tema.js";
import { WORLD } from "../src/adventure/themes/gruvan-map.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const { gruvan, skattjakten, spokjakten } = THEMES;
const LANG = { x: 2300, y: WORLD.h / 2 }; // kristallerna långt bort
const START = { x: gruvan.startAt.x * WORLD.w, y: gruvan.startAt.y * WORLD.h };
const HOGER = { x: START.x + 160, y: START.y }; // utanför marginalen (140 px), som alla kristallplatser
const INTILL = { x: START.x + 45, y: START.y };

let T, rig, timrar, avatarMarkup, SHOP_ITEMS;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  timrar = [];
  rig.fonster.setTimeout = (fn, ms) => timrar.push({ fn, kvar: ms });
  ({ avatarMarkup } = await import("../src/avatars.js"));
  ({ SHOP_ITEMS } = await import("../src/shop-items.js"));
  await (await import("../src/art-items.js")).loadCollectionArt();
});
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

/** Bildrutor, med klockan för window.setTimeout (svingens slut). */
function ruta(n = 1) {
  for (let i = 0; i < n; i++) {
    rig.ruta();
    timrar.forEach((t) => { t.kvar -= rig.steg; });
    const klara = timrar.filter((t) => t.kvar <= 0);
    timrar = timrar.filter((t) => t.kvar > 0);
    klara.forEach((t) => t.fn());
  }
}

/** nara = var de första kristallerna står (resten står långt bort). mal = var målet står. */
function gruvanMed({ nara = [], mal } = {}) {
  const del = (p) => ({ x: p.x / WORLD.w, y: p.y / WORLD.h });
  return Object.create(gruvan, {
    stationsAt: { value: Array.from({ length: 10 }, (_, i) => del(nara[i] || LANG)) },
    goalAt: { value: mal ? del(mal) : gruvan.goalAt },
  });
}
function starta({ plagg = ["keps", "svard"], avatarHtml = avatarMarkup("fox", plagg), theme, createScene, ...o } = {}) {
  rig.starta({ theme: theme || gruvanMed(o), player: { avatarHtml }, createScene });
  rig.tryckStarta();
}

const spelare = () => rig.mount.querySelector(".adventure-player");
const figur = () => rig.mount.querySelector(".adv-fig");
const prompt = () => !rig.mount.querySelector(".adv-prompt").hidden;
const handsaken = () => spelare().classList.contains("adv-handsak");
const iHanden = () => (handsaken() ? "sak" : "hacka");
/** Verktyget är alltid framme när texten syns. */
const kolla = () => assert.ok(!prompt() || !handsaken(), "texten syns men inte verktyget");
const hall = (key, n) => { rig.tangent(key); for (let i = 0; i < n; i++) { ruta(); kolla(); } rig.tangent(key, "keyup"); };
function gaTillKristallen() {
  rig.tangent("ArrowRight");
  for (let i = 0; i < 60 && !prompt(); i++) { assert.equal(iHanden(), "sak"); ruta(); }
  rig.tangent("ArrowRight", "keyup");
  assert.equal(prompt(), true);
  assert.equal(iHanden(), "hacka");
}

test("alla saker med slot hand: saken i gång, åt höger och vänster, från första bilden", () => {
  const saker = SHOP_ITEMS.filter((s) => s.slot === "hand");
  assert.ok(saker.length >= 15, `${saker.length} saker`);
  for (const { id } of saker) {
    starta({ plagg: ["keps", "cape", id] });
    assert.equal(figur().querySelectorAll(".af-hand").length, 1, id);
    assert.equal(figur().querySelectorAll(".adv-hand-tool").length, 1, id);
    assert.equal(iHanden(), "sak", id);
    for (const [key, vanster] of [["ArrowRight", false], ["ArrowLeft", true]]) {
      rig.tangent(key);
      ruta(4);
      assert.equal(spelare().classList.contains("vand-vanster"), vanster);
      assert.equal(iHanden(), "sak", id);
      rig.tangent(key, "keyup");
    }
    rig.spel.destroy();
  }
});

test("games.css gömmer alltid precis en av dem, bara på äventyrets spelare", () => {
  const css = readFileSync(new URL("../src/games.css", import.meta.url), "utf8");
  assert.match(css, /\.adventure-player\.adv-handsak \.adv-hand-tool,\s*\.adventure-player:not\(\.adv-handsak\) \.adv-fig \.af-hand \{ visibility: hidden; \}/);
  assert.equal(css.match(/\.af-hand[ ,{.]/g).length, 1);
});

test("verktyget kommer fram med texten, är kvar under frågan och svingen, och går sedan undan", async () => {
  starta({ nara: [HOGER] });
  gaTillKristallen();
  for (const correct of [false, true]) {
    rig.tangent("e");
    ruta(30);
    assert.equal(iHanden(), "hacka", "medan frågan är öppen");
    await rig.svara({ correct });
  }
  assert.ok(spelare().classList.contains("adv-hacking"));
  while (spelare().classList.contains("adv-hacking")) { assert.equal(iHanden(), "hacka"); ruta(); }
  ruta(12);
  assert.equal(iHanden(), "sak", "tillbaka fast figuren står still");
});

test("inget blink vid gränsen: ut ur räckhåll och in igen efter varje antal bildrutor", () => {
  const visningar = [];
  for (let n = 1; n <= 45; n++) {
    starta({ nara: [HOGER] });
    gaTillKristallen();
    let syntes = 0;
    const steg = () => { ruta(); kolla(); if (handsaken()) syntes++; };
    rig.tangent("ArrowLeft");
    for (let i = 0; i < n; i++) steg();
    rig.tangent("ArrowLeft", "keyup");
    rig.tangent("ArrowRight");
    for (let i = 0; i < 80 && !prompt(); i++) steg();
    assert.equal(prompt(), true);
    visningar.push(syntes * rig.steg);
    rig.spel.destroy();
  }
  assert.ok(visningar.includes(0) && visningar.some((v) => v > 0), visningar.join());
  assert.ok(visningar.every((v) => v === 0 || v >= 360), visningar.join()); // 0,4 s, minus en bildruta
});

test("målet räknas som en kristall", async () => {
  starta({ nara: Array(10).fill(INTILL), mal: INTILL });
  for (let i = 0; i < 10; i++) { rig.tangent("e"); await rig.svara({ correct: true }); }
  ruta(60); // långt efter sista svingen
  assert.equal(prompt(), true);
  assert.equal(iHanden(), "hacka");
});

test("utan handsak: verktyget framme hela tiden och samma klasser som förut", () => {
  starta({ plagg: ["keps", "cape"], nara: [HOGER] });
  for (const key of ["ArrowRight", "ArrowLeft"]) {
    rig.tangent(key);
    for (let i = 0; i < 45; i++) {
      ruta();
      assert.ok([...spelare().className.split(/\s+/)].every((k) => ["adventure-player", "gar", "vand-vanster"].includes(k)), spelare().className);
    }
    rig.tangent(key, "keyup");
  }
});

test("en säsongssak som laddas efter starten följer regeln när den kommit", () => {
  starta({ avatarHtml: `<span class="avatar-figure"><span class="af-base"></span></span>` });
  ruta(5);
  assert.equal(iHanden(), "hacka");
  const sak = document.createElement("span");
  sak.className = "af-wear af-hand af-kostym";
  spelare().querySelector(".avatar-figure").append(sak);
  ruta();
  assert.equal(iHanden(), "sak");
});

test("teman utan verktyg: exakt samma markup som före #964, och ingen klass växlas", () => {
  const avatarHtml = avatarMarkup("fox", ["keps", "svard"]);
  for (const theme of [skattjakten, spokjakten, testTheme]) {
    starta({ theme, avatarHtml });
    const satta = [];
    const { classList } = spelare();
    const vaxla = classList.toggle.bind(classList);
    classList.toggle = (k, v) => { satta.push(k); return vaxla(k, v); };
    // Rutnätet (testbanan) skriver hela scenen på en gång, därför scenens markup där.
    const yta = theme === testTheme ? rig.mount.querySelector(".adventure-stage") : spelare();
    const vantad = `<div class="adv-avatar">${avatarHtml}</div>`;
    if (theme === testTheme) assert.ok(yta.innerHTML.endsWith(`<div class="adventure-player" id="adv-player">${vantad}</div>`));
    else assert.equal(yta.innerHTML, vantad, theme.id);
    const klasser = (n = spelare()) => n.children.map((b) => [b.className, klasser(b)]);
    const fore = klasser();
    for (const key of ["ArrowRight", "ArrowLeft", "ArrowUp"]) { rig.tangent(key); ruta(10); rig.tangent(key, "keyup"); }
    assert.deepEqual(klasser(), fore, theme.id);
    assert.deepEqual([...new Set(satta)].sort(), ["gar", "vand-vanster"], theme.id);
    rig.spel.destroy();
  }
});

// --- Byte från 3D, och omspel -----------------------------------------------------

const tre = (o) => skapaTreScen({ T, bilder: { ...bilder(), handsak: { fram: document.createElement("canvas"), bak: document.createElement("canvas") } }, skapaRenderare: () => renderare({}), ...o });

test("byte från 3D: rätt sak i handen direkt, i gång, vid kristallen och med öppen fråga", async () => {
  starta({ createScene: tre });
  rig.ruta(5);
  rig.spel.bytTill2d();
  assert.equal(iHanden(), "sak", "i gången, före nästa bildruta");
  rig.spel.destroy();

  for (const fraga of [false, true]) {
    starta({ nara: [INTILL], createScene: tre });
    rig.ruta(5);
    if (fraga) rig.tangent("e");
    rig.spel.bytTill2d();
    assert.equal(iHanden(), "hacka", `före nästa bildruta, öppen fråga: ${fraga}`);
    ruta(30);
    assert.equal(iHanden(), "hacka");
    if (fraga) {
      await rig.svara({ correct: true });
      ruta(30);
      assert.equal(iHanden(), "sak", "efter svingen");
    }
    rig.spel.destroy();
  }
});

test("byte från 3D strax utanför räckhåll: handsaken blinkar inte till på vägen in", () => {
  for (let n = 1; n <= 40; n++) {
    starta({ nara: [HOGER], createScene: tre });
    rig.tangent("ArrowUp"); // 3D: framåt, åt höger på kartan
    rig.ruta(n);
    rig.tangent("ArrowUp", "keyup");
    rig.spel.bytTill2d();
    rig.tangent("ArrowRight");
    let syntes = 0;
    for (let i = 0; i < 80 && !prompt(); i++) { if (handsaken()) syntes++; ruta(); kolla(); }
    assert.equal(prompt(), true);
    // Från gränsen för marginalen är det 0,4 s till kristallen. Är figuren redan innanför syns verktyget.
    assert.ok(syntes === 0 || syntes * rig.steg >= 360, `${n}: ${syntes * rig.steg} ms`);
    rig.spel.destroy();
  }
});

test("omspel börjar om med handsaken framme, även när förra rundan slutade vid målet", async () => {
  starta({ nara: Array(10).fill(INTILL), mal: INTILL });
  for (let i = 0; i < 10; i++) { rig.tangent("e"); await rig.svara({ correct: true }); }
  ruta();
  assert.equal(iHanden(), "hacka");
  rig.spel.destroy();
  starta({ nara: [HOGER] });
  assert.equal(iHanden(), "sak");
  gaTillKristallen();
  hall("ArrowLeft", 30);
  assert.equal(iHanden(), "sak");
});
