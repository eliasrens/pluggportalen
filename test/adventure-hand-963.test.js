// ============================================================================
// En sak i taget i handen i 3D-Gruvan, och svaret kräver ett nytt tryck (#963).
// Bilderna själva ritas av webbläsaren: se preview-aventyr-3d-handsaker.html.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { WORLD } from "../src/adventure/themes/gruvan-map.js";
import { nyttTryck } from "../src/adventure/nytt-tryck.js";
import { HACKA_KVAR } from "../src/adventure/handregel.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const LANG = 2300; // px: kristallerna långt bort
let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => { rig = await skapaRigg(); duk(rig.doc); });
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

const medHandsak = () => ({ ...bilder(), handsak: { fram: document.createElement("canvas"), bak: document.createElement("canvas") } });

/** nara = var de första kristallerna står (resten står långt bort). mal = var målet står. */
function starta({ handsak = true, nara = [], mal, uppladdat = [] } = {}) {
  let scen;
  const del = (p) => ({ x: p.x / WORLD.w, y: p.y / WORLD.h });
  const theme = Object.create(gruvanTheme, {
    stationsAt: { value: Array.from({ length: 10 }, (_, i) => del(nara[i] || { x: LANG, y: WORLD.h / 2 })) },
    goalAt: { value: mal ? del(mal) : gruvanTheme.goalAt },
  });
  const skapaRenderare = () => ({ ...renderare({}), initTexture: (t) => uppladdat.push(t) });
  rig.starta({ theme, createScene: (o) => (scen = skapaTreScen({ T, bilder: handsak ? medHandsak() : bilder(), skapaRenderare, ...o })) });
  rig.tryckStarta();
  rig.ruta(2);
  return scen;
}

/** Vad som syns: "sak fram", "hacka bak" … Exakt en bild av figuren, och aldrig båda i handen. */
function iHanden(scen) {
  const { sidor, handsak, verktyg } = scen.tre.figur;
  const syns = [];
  for (const sida of ["fram", "bak"]) {
    if (sidor[sida].visible) syns.push(`hacka ${sida}`);
    if (handsak?.[sida].visible) syns.push(`sak ${sida}`);
  }
  assert.equal(syns.length, 1, syns.join());
  assert.equal(verktyg.parent.visible, syns[0].startsWith("hacka"));
  return syns[0];
}
const prompt = (scen) => !scen.stage.querySelector(".adv-prompt").hidden;
function startplats() {
  const { x, z } = starta().tre.figur.kropp.position;
  rig.spel.destroy();
  return { x: x * 40, y: z * 40 };
}

test("handsaken syns i gång, backning och hopp, fram och bak", () => {
  const scen = starta();
  assert.equal(iHanden(scen), "sak bak");
  for (const key of ["ArrowUp", "ArrowDown", " "]) {
    rig.tangent(key);
    for (let i = 0; i < 12; i++) { rig.ruta(); assert.match(iHanden(scen), /^sak/, key); }
    rig.tangent(key, "keyup");
  }
  const { figur } = scen.tre;
  figur.stega({ x: 0, z: 0 }, Math.PI / 2, { x: 0, z: 5 }, 0.04);
  assert.equal(iHanden(scen), "sak fram");
  figur.satNara(true);
  figur.stega({ x: 0, z: 0 }, Math.PI / 2, { x: 0, z: 5 }, 0.04);
  assert.equal(iHanden(scen), "hacka fram");
});

test("pickhackan kommer fram samtidigt som texten, är kvar under frågan och svingen, och går sedan undan", async () => {
  const p = startplats();
  const scen = starta({ nara: [{ x: p.x + 130, y: p.y }] });
  rig.tangent("ArrowUp");
  for (let i = 0; i < 40 && !prompt(scen); i++) { assert.equal(iHanden(scen), "sak bak"); rig.ruta(); }
  assert.equal(prompt(scen), true);
  assert.equal(iHanden(scen), "hacka bak");
  for (const correct of [false, true]) {
    rig.tangent("e");
    rig.ruta(30);
    assert.equal(iHanden(scen), "hacka bak", "medan frågan är öppen");
    await rig.svara({ correct });
  }
  const { figur } = scen.tre;
  let svingat = false;
  for (let i = 0; i < 12; i++) { rig.ruta(); assert.equal(iHanden(scen), "hacka bak"); svingat ||= figur.verktyg.rotation.z !== 0; }
  assert.ok(svingat);
  rig.ruta(Math.ceil((HACKA_KVAR * 1000) / 40) + 2);
  assert.equal(iHanden(scen), "sak bak");
});

test("inget flimmer vid gränsen för räckhåll", () => {
  const scen = starta();
  const { figur } = scen.tre;
  const steg = (nara) => { figur.satNara(nara); figur.stega({ x: 0, z: 0 }, 0, { x: -5, z: 0 }, 0.04); return iHanden(scen); };
  let byten = 0, forra = iHanden(scen);
  for (let i = 0; i < 200; i++) { const nu = steg(i % 5 === 0); if (nu !== forra) byten++; forra = nu; }
  assert.equal(byten, 1);
  for (let i = 0; i < 20; i++) steg(false);
  assert.match(iHanden(scen), /^sak/);
});

test("in igen just före, när och efter att pickhackan gått undan: handsaken syns aldrig som ett blink", () => {
  // Backar ut från kristallen, vänder efter n bildrutor och går in igen. Varje vändpunkt provas, så att
  // alla lägen runt det ögonblick då pickhackan går undan är med.
  const p = startplats();
  const visningar = [];
  for (let n = 1; n <= 45; n++) {
    const scen = starta({ nara: [{ x: p.x + 130, y: p.y }] });
    rig.tangent("ArrowUp");
    while (!prompt(scen)) rig.ruta();
    rig.tangent("ArrowUp", "keyup");
    rig.tangent("ArrowDown");
    let syntes = 0;
    const ruta = () => { rig.ruta(); if (iHanden(scen).startsWith("sak")) syntes++; assert.ok(!prompt(scen) || iHanden(scen) === "hacka bak"); };
    for (let i = 0; i < n; i++) ruta();
    rig.tangent("ArrowDown", "keyup");
    rig.tangent("ArrowUp");
    for (let i = 0; i < 80 && !prompt(scen); i++) ruta();
    assert.equal(prompt(scen), true);
    visningar.push(syntes * 40);
    rig.spel.destroy();
  }
  assert.ok(visningar.includes(0) && visningar.some((v) => v > 0), visningar.join());
  assert.ok(visningar.every((v) => v === 0 || v >= 360), visningar.join()); // 0,4 s, minus en bildruta
});

test("efter en bruten kristall kommer handsaken tillbaka fast figuren står still, också vid reducerad rörelse", async () => {
  const p = startplats();
  for (const lugnt of [false, true]) {
    rig.fonster.matchMedia = () => ({ matches: lugnt });
    const scen = starta({ nara: [{ x: p.x + 45, y: p.y }] });
    rig.tangent("e");
    await rig.svara({ correct: true });
    rig.ruta(5);
    assert.equal(iHanden(scen), "hacka bak");
    rig.ruta(25);
    assert.equal(iHanden(scen), "sak bak");
    rig.spel.destroy();
  }
});

test("målet räknas som en kristall", async () => {
  const p = startplats();
  const vid = { x: p.x + 45, y: p.y };
  const scen = starta({ nara: Array(10).fill(vid), mal: vid });
  for (let i = 0; i < 10; i++) { rig.tangent("e"); await rig.svara({ correct: true }); }
  rig.ruta(60); // långt efter sista svingen
  assert.equal(prompt(scen), true);
  assert.equal(iHanden(scen), "hacka bak");
});

test("utan handsak: pickhackan framme hela tiden, samma bilder och lika många texturer som förut", () => {
  const scen = starta({ handsak: false });
  const { figur } = scen.tre;
  let meshar = 0;
  figur.kropp.traverse((o) => { if (o.isMesh) meshar++; });
  assert.equal(meshar, 3);
  for (const key of ["ArrowUp", " ", "ArrowDown"]) { rig.tangent(key); rig.ruta(5); assert.match(iHanden(scen), /^hacka/); }
});

test("alla bilder laddas upp vid start, bytet bygger inte om något, och tio omspel släpper allt", () => {
  for (let i = 0; i < 10; i++) {
    const uppladdat = [];
    const scen = starta({ uppladdat });
    assert.equal(new Set(uppladdat).size, 5);
    const { kropp } = scen.tre.figur;
    const versioner = () => { const v = []; kropp.traverse((o) => { if (o.material) v.push(o.material.version, o.material.map.version); }); return v; };
    const fore = versioner();
    scen.satNara(true); scen.frame({ x: 200, y: 200 }, 0.04);
    assert.deepEqual(versioner(), fore);
    let slappta = 0;
    uppladdat.forEach((t) => t.addEventListener("dispose", () => slappta++));
    rig.spel.destroy();
    assert.equal(slappta, 5);
  }
});

// --- Nytt tryck ---------------------------------------------------------------------

/** Skicka en tangent till dokumentet. Svarar om webbläsaren får göra sitt (trycka på knappen, skriva). */
const slapps = (typ, key, o = {}) => { const e = new Handelse(typ, { key, ...o }); document.dispatchEvent(e); return !e.defaultPrevented; };

test("tangenten som öppnade frågan gör inget förrän den släppts och tryckts igen", () => {
  for (const key of [" ", "Enter", "e"]) {
    const sluta = nyttTryck();
    for (let i = 0; i < 30; i++) assert.equal(slapps("keydown", key, { repeat: true }), false, key);
    assert.equal(slapps("keydown", "Tab"), true, "Tab fungerar medan tangenten hålls");
    assert.equal(slapps("keyup", "Tab"), true);
    assert.equal(slapps("keyup", key), false, `${key} släpps`);
    assert.equal(slapps("keydown", key), true, `${key}: nytt tryck`);
    assert.equal(slapps("keyup", key), true);
    sluta();
    assert.equal(slapps("keydown", key, { repeat: true }), true, "städat");
  }
});

test("hållen Enter hoppar inte förbi rättningen, men hållna tecken upprepas i svarsfältet", () => {
  const sluta = nyttTryck();
  assert.equal(slapps("keydown", "Enter"), true);
  assert.equal(slapps("keydown", "Enter", { repeat: true }), false);
  assert.equal(slapps("keydown", "Backspace"), true);
  assert.equal(slapps("keydown", "Backspace", { repeat: true }), true);
  sluta();
});

test("skift mitt i ett hållet E räknas inte som en ny tangent", () => {
  const sluta = nyttTryck();
  assert.equal(slapps("keydown", "E", { code: "KeyE", repeat: true }), false);
  assert.equal(slapps("keydown", "e", { code: "KeyE" }), true);
  assert.equal(slapps("keyup", "E", { code: "KeyE" }), true);
  sluta();
});
