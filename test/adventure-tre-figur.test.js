// ============================================================================
// Figuren, kameran, styrningen och kompassen i 3D (#958, uppdragets §5, §7.1 och
// kompassen i §4). Först den rena matten, sedan hela kedjan tangent → motor → scen.
// Skymningstestet ligger i adventure-tre-skymning.test.js.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { grottDjup } from "../src/adventure/themes/gruvan-map.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { BAKOM, UPP, kompassVinkel, skapaFoljKamera, vinkelDiff } from "../src/adventure/tre/kamera.js";
import { SVANG_FART, skapaStyrning } from "../src/adventure/tre/styrning.js";
import { svingVinkel, valjVy } from "../src/adventure/tre/figur.js";
import { verktygSvg } from "../src/adventure/tre/figur-bild.js";
import { VAGG_MARGINAL } from "../src/adventure/tre/hinder.js";
import { tillVarld } from "../src/adventure/tre/skala.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";

const UPPAT = { x: 0, y: -1 }, NER = { x: 0, y: 1 }, STILLA = { x: 0, y: 0 };
const nara = (a, b, d = 1e-6, vad = "") => assert.ok(Math.abs(a - b) <= d, `${vad} ${a} ≈ ${b}`);
/** 1 = rakt bort från kameran, −1 = rakt mot den. */
const bort = (dir, yaw) => dir.x * Math.cos(yaw) + dir.y * Math.sin(yaw);

// --- Styrningen -----------------------------------------------------------------

test("pil upp går rakt bort från kameran, åt vilket håll den än tittar", () => {
  for (let yaw = -3; yaw <= 3; yaw += 0.5) {
    const s = skapaStyrning({ yaw: () => yaw, riktning: yaw });
    nara(bort(s.styr(UPPAT, 0.02), yaw), 1);
    assert.deepEqual(s.styr(STILLA, 0.02), STILLA);
  }
});

test("vänster och höger svänger utan att gå, höger är medurs", () => {
  const s = skapaStyrning({ yaw: () => 0 });
  assert.deepEqual(s.styr({ x: 1, y: 0 }, 0.1), STILLA);
  nara(s.riktning, SVANG_FART * 0.1);
  s.styr({ x: -1, y: 0 }, 0.1);
  nara(s.riktning, 0);
});

test("pil ner vänder EN gång per tryck och går sedan åt det nya hållet", () => {
  const s = skapaStyrning({ yaw: () => 0 });
  nara(s.styr(NER, 0.02, { ner: 1 }).x, -1);
  for (let i = 0; i < 50; i++) nara(s.styr(NER, 0.02).x, -1);
  nara(s.riktning, Math.PI);
  s.styr(STILLA, 0.02);
  s.styr(NER, 0.02, { ner: 1 });
  nara(s.riktning, 2 * Math.PI, 1e-6, "nästa tryck vänder tillbaka");
  assert.deepEqual(s.styr(STILLA, 0.02, { ner: 1 }), STILLA);
  nara(s.riktning, 3 * Math.PI, 1e-6, "ett tryck som redan är släppt vänder också");
});

test("upp direkt efter en vändning: figuren väntar in kameran, går aldrig mot den", () => {
  const kam = skapaFoljKamera();
  const s = skapaStyrning({ yaw: () => kam.yaw });
  kam.folj({ x: 0, z: 0 }, 0, 0);
  s.styr(NER, 0.02, { ner: 1 });
  let vantan = 0, gick = 0;
  for (let i = 0; i < 100; i++) {
    const d = s.styr(UPPAT, 0.02);
    if (d.x || d.y) { gick++; assert.ok(bort(d, kam.yaw) > 0); } else vantan++;
    kam.folj({ x: 0, z: 0 }, s.riktning, 0.02);
  }
  assert.ok(vantan > 0 && vantan * 0.02 < 0.5, `väntade ${vantan * 0.02} s`);
  assert.ok(gick > 70);
  nara(s.riktning, Math.PI, 1e-6, "vändningen gäller");
});

test("pil ner medan fingret styr räknas inte: figuren vänder inte när fingret släpps", () => {
  const s = skapaStyrning({ yaw: () => 0 });
  s.styr({ x: 0, y: -1 }, 0.02, { pekar: true, ner: 1 });
  s.styr({ x: 0, y: 0 }, 0.02, { pekar: true, ner: 1 });
  s.styr({ x: 0, y: 0 }, 0.02);
  nara(s.riktning, 0);
  s.styr(NER, 0.02, { ner: 1 });
  nara(s.riktning, Math.PI, 1e-6, "nästa tryck vänder som vanligt");
});

test("fingret: figuren går mot det, räknat från kameran", () => {
  const yaw = 0.7;
  const s = skapaStyrning({ yaw: () => yaw });
  nara(bort(s.styr(UPPAT, 0.02, { pekar: true }), yaw), 1, 1e-6, "finger ovanför = framåt");
  nara(bort(s.styr(NER, 0.02, { pekar: true }), yaw), -1, 1e-6, "finger nedanför = mot kameran");
  const h = s.styr({ x: 1, y: 0 }, 0.02, { pekar: true });
  nara(h.x, -Math.sin(yaw)); // höger på skärmen = ett kvarts varv medurs
  nara(h.y, Math.cos(yaw));
  assert.deepEqual(s.styr(STILLA, 0.02, { pekar: true }), STILLA);
});

// --- Kameran --------------------------------------------------------------------

test("kameran står 4,2 bakom och 4,4 upp, och gungar inte när figuren går", () => {
  assert.deepEqual([BAKOM, UPP], [4.2, 4.4]);
  const kam = skapaFoljKamera();
  let k = kam.folj({ x: 10, z: 5 }, 0.5, 0);
  nara(k.x, 10 - Math.cos(0.5) * BAKOM);
  nara(k.z, 5 - Math.sin(0.5) * BAKOM);
  for (let i = 1; i < 60; i++) {
    k = kam.folj({ x: 10 + i * 0.1, z: 5 }, 0.5, 0.02);
    assert.equal(k.y, UPP);
    assert.equal(k.mal.y, 0.9);
  }
});

test("helomvändning: kameran svänger runt i en båge på samma avstånd, mjukt och klart inom 1,5 s", () => {
  const kam = skapaFoljKamera();
  kam.folj({ x: 0, z: 0 }, 0, 0);
  let forra = 0, framifran = 0;
  for (let t = 0; t < 1.5; t += 0.02) {
    const k = kam.folj({ x: 0, z: 0 }, Math.PI, 0.02);
    nara(Math.hypot(k.x, k.z), BAKOM);
    assert.ok(Math.abs(vinkelDiff(kam.yaw, forra)) <= 4.2 * 0.02 + 1e-9);
    forra = kam.yaw;
    if (Math.abs(vinkelDiff(Math.PI, kam.yaw)) > Math.PI / 2) framifran += 0.02;
  }
  nara(Math.abs(vinkelDiff(kam.yaw, Math.PI)), 0, 0.05);
  assert.ok(framifran > 0.2 && framifran < 0.6, `ansiktet syns i ${framifran.toFixed(2)} s`);
});

test("fingret rakt ner får inte kameran att snurra, och åt sidan svänger den lugnt", () => {
  const snurr = (dir) => {
    const kam = skapaFoljKamera();
    const s = skapaStyrning({ yaw: () => kam.yaw });
    kam.folj({ x: 0, z: 0 }, 0, 0);
    for (let i = 0; i < 100; i++) {
      s.styr(dir, 0.02, { pekar: true });
      kam.folj({ x: 0, z: 0 }, s.riktning, 0.02, true);
    }
    return kam.yaw;
  };
  nara(snurr(NER), 0, 0.01);
  nara(snurr(UPPAT), 0, 0.01);
  const h = snurr({ x: 1, y: 0 });
  assert.ok(h > 2 && h < 4, `${h} rad på 2 s`);
});

// --- Fram och bak -----------------------------------------------------------------

test("vyn byter vid ungefär 90° och flimrar inte på gränsen", () => {
  assert.equal(valjVy("fram", 0), "bak");
  assert.equal(valjVy("bak", Math.PI), "fram");
  assert.equal(valjVy("bak", -Math.PI), "fram");
  for (const sida of [1, -1]) {
    // Darrar ±10° runt 90° i 200 bildrutor: inget byte, vilken sida som än syntes.
    for (const start of ["fram", "bak"]) {
      let vy = start;
      for (let i = 0; i < 200; i++) {
        vy = valjVy(vy, sida * (Math.PI / 2 + (Math.sin(i * 1.7) * 10 * Math.PI) / 180) + (i % 3) * 2 * Math.PI);
        assert.equal(vy, start);
      }
    }
    // Ett helt svep fram och tillbaka: exakt ett byte åt varje håll, inom 80–100° ± lite.
    let vy = "bak";
    const byten = [];
    const svep = [...Array(181).keys()];
    for (const g of [...svep, ...svep.reverse()]) {
      const ny = valjVy(vy, (sida * g * Math.PI) / 180);
      if (ny !== vy) byten.push(g);
      vy = ny;
    }
    assert.equal(byten.length, 2);
    assert.ok(byten[0] > 90 && byten[0] < 105 && byten[1] < 90 && byten[1] > 75, byten.join());
  }
});

test("pickhackan lyfts, slår och kommer tillbaka", () => {
  assert.equal(svingVinkel(0), 0);
  assert.ok(svingVinkel(0.15) < -0.7);
  assert.ok(svingVinkel(0.275) > 0.4, "slaget träffar när kristallen spricker");
  assert.equal(svingVinkel(0.5), 0);
  for (let t = 0; t < 0.6; t += 0.01) assert.ok(Math.abs(svingVinkel(t + 0.01) - svingVinkel(t)) < 0.35, "inga hopp");
});

test("pickhackans bild blir en fristående SVG med luft runt om", () => {
  const svg = verktygSvg(gruvanTheme.handTool.svg());
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="192" height="192" viewBox="-10 -10 120 120"/);
});

// --- Kompassen ------------------------------------------------------------------------

test("kompassen: upp på skärmen är framåt, och pilen tar aldrig en omväg", () => {
  const UPP_PIL = -Math.PI / 2; // pilen pekar åt höger vid 0
  for (let yaw = -3; yaw < 3; yaw += 0.4) {
    nara(vinkelDiff(kompassVinkel(yaw, yaw), UPP_PIL), 0);
    nara(vinkelDiff(kompassVinkel(yaw + Math.PI / 2, yaw), 0), 0, 1e-6, "målet till höger");
  }
  let pil = 0;
  for (let yaw = 0; yaw < 20; yaw += 0.1) {
    const ny = kompassVinkel(1, yaw, pil);
    if (yaw) assert.ok(Math.abs(ny - pil) < 0.11);
    pil = ny;
  }
});

// --- Hela kedjan: motorn + scenen --------------------------------------------------------

let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => { rig = await skapaRigg(); duk(rig.doc); });
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

function starta() {
  let scen;
  rig.starta({ theme: gruvanTheme, createScene: (o) => (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), ...o })) });
  rig.tryckStarta();
  rig.ruta(2);
  const { kamera, figur, styrning } = scen.tre;
  return Object.assign(scen, {
    plats: () => tillVarld(figur.kropp.position),
    /** Kamerans håll i världen, ur den riktiga three-kameran. */
    hall: () => { const v = kamera.getWorldDirection(new T.Vector3()); return Math.atan2(v.z, v.x); },
    riktning: () => styrning.riktning,
  });
}

test("tangenterna i motorn: upp går bort från kameran, ner vänder och visar ansiktet en kort stund", () => {
  const scen = starta();
  const { figur } = scen.tre;
  const start = scen.plats();
  nara(scen.hall(), 0, 0.01, "börjar med blicken in i gruvan");
  rig.tangent("ArrowUp");
  rig.ruta(3);
  assert.ok(scen.plats().x > start.x + 10);
  assert.equal(figur.vy, "bak");
  rig.tangent("ArrowUp", "keyup");
  rig.ruta(5);

  const x = scen.plats().x;
  rig.tangent("ArrowDown");
  rig.ruta(2);
  assert.equal(figur.vy, "fram");
  assert.ok(figur.sidor.fram.visible && !figur.sidor.bak.visible);
  rig.ruta(4);
  assert.ok(scen.plats().x < x, "går åt andra hållet");
  rig.ruta(30);
  assert.equal(figur.vy, "bak", "kameran har svängt runt");
  nara(Math.abs(vinkelDiff(scen.hall(), Math.PI)), 0, 0.05);
  nara(scen.riktning(), Math.PI, 1e-6, "en vändning fast tangenten hölls");
});

test("pil ner: korta tryck i långsamma bildrutor räknas, tryck på startskärmen gör det inte", () => {
  let scen;
  rig.starta({ theme: gruvanTheme, createScene: (o) => (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), ...o })) });
  const tryck = () => { rig.tangent("ArrowDown"); rig.tangent("ArrowDown", "keyup"); };
  tryck();
  rig.tryckStarta();
  rig.ruta(2);
  const varv = () => Math.round((scen.tre.styrning.riktning / Math.PI) * 1e6) / 1e6;
  assert.equal(varv(), 0, "startskärmen");
  for (let i = 1; i <= 5; i++) { tryck(); rig.ruta(); assert.equal(varv(), i); }

  // Ner hålls medan upp trycks och släpps: samma tryck. Med upp nere först vänder ner direkt.
  rig.tangent("ArrowDown"); rig.ruta(2);
  rig.tangent("ArrowUp"); rig.ruta(2);
  rig.tangent("ArrowUp", "keyup"); rig.ruta(2);
  assert.equal(varv(), 6);
  rig.tangent("ArrowDown", "keyup");
  rig.tangent("ArrowUp"); rig.ruta(2);
  rig.tangent("ArrowDown"); rig.ruta(2);
  assert.equal(varv(), 7);
  rig.tangent("ArrowUp", "keyup"); rig.tangent("ArrowDown", "keyup"); rig.ruta(2);
  assert.equal(varv(), 7);
});

test("figuren vänds alltid mot kameran och stannar en bit från väggen", () => {
  const scen = starta();
  const { figur, kamera } = scen.tre;
  const n = new T.Vector3();
  rig.tangent("w");
  for (let i = 0; i < 400; i++) {
    if (i % 25 === 0) rig.tangent("d", i % 50 ? "keyup" : "keydown");
    rig.ruta();
    figur.kropp.getWorldDirection(n);
    const m = kamera.position.clone().sub(figur.kropp.position);
    nara(vinkelDiff(Math.atan2(n.x, n.z), Math.atan2(m.x, m.z)), 0, 1e-6);
    const p = scen.plats();
    assert.ok(grottDjup(p.x, p.y) >= VAGG_MARGINAL - 1e-6);
  }
});

test("fingret i motorn: figuren går mot det på skärmen", () => {
  const scen = starta();
  const o = scen.getAimOrigin();
  assert.ok(Math.abs(o.x - 400) < 2 && o.y > 250 && o.y < 350, "figuren är mitt på skärmen");
  const start = scen.plats();
  rig.pek(scen.stage, "pointerdown", o.x, o.y);
  rig.pek(scen.stage, "pointermove", o.x + 150, o.y);
  rig.ruta(3);
  assert.ok(scen.plats().y > start.y + 10, "höger på skärmen är söderut när kameran tittar österut");
});

test("pickhackan svingar när en kristall bryts och är spegelvänd bakifrån", async () => {
  const scen = starta();
  const { figur, kristaller } = scen.tre;
  const k = tillVarld(kristaller.kristaller[0]);
  scen.playHack();
  scen.frame(k, 0.15);
  assert.ok(figur.verktyg.rotation.z > 0.7);
  assert.equal(figur.verktyg.parent.scale.x, -1);
  scen.frame(k, 0.5);
  assert.equal(figur.verktyg.rotation.z, 0);
});

test("prefers-reduced-motion: ingen studs och ingen sving", () => {
  const hojder = () => {
    const scen = starta();
    const { figur } = scen.tre;
    scen.playHack();
    rig.tangent("ArrowUp");
    const ut = new Set();
    for (let i = 0; i < 12; i++) { rig.ruta(); ut.add(`${figur.kropp.position.y} ${figur.verktyg.rotation.z}`); }
    rig.spel.destroy();
    return ut.size;
  };
  assert.ok(hojder() > 5, "vanligt läge studsar");
  rig.fonster.matchMedia = () => ({ matches: true });
  assert.equal(hojder(), 1);
});
