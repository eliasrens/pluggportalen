// ============================================================================
// Pil ner backar på riktigt (#960), genom motorn och 3D-scenen: ryggen syns, varken figuren
// eller kameran vrids, och farten är lägre. Matten för sig: adventure-tre-figur.test.js.
// Backa in i väggen, med strålar mot berget: adventure-tre-skymning.test.js.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { WORLD } from "../src/adventure/themes/gruvan-map.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { vinkelDiff } from "../src/adventure/tre/kamera.js";
import { BACK_FART, SVANG_FART } from "../src/adventure/tre/styrning.js";
import { tillVarld } from "../src/adventure/tre/skala.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";

const nara = (a, b, d = 1e-6, vad = "") => assert.ok(Math.abs(a - b) <= d, `${vad} ${a} ≈ ${b}`);

let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => { rig = await skapaRigg(); duk(rig.doc); });
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

/** Gruvan från den vanliga starten, med alla kristaller i slutkammaren: fri väg framåt. */
function starta() {
  let scen;
  const theme = Object.create(gruvanTheme, { stationsAt: { value: Array.from({ length: 10 }, () => ({ x: 2300 / WORLD.w, y: 0.5 })) } });
  rig.starta({ theme, createScene: (o) => (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), ...o })) });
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

test("tangenterna i motorn: upp går bort från kameran, ner backar mot den med ryggen synlig", () => {
  const scen = starta();
  const { figur } = scen.tre;
  nara(scen.hall(), 0, 0.01, "börjar med blicken in i gruvan");
  const matt = scen.plats().x;
  rig.tangent("ArrowUp"); rig.ruta(5);
  const framat = (scen.plats().x - matt) / 5; // px per bildruta
  assert.ok(framat > 2);
  rig.ruta(20);
  const framme = scen.plats();
  assert.equal(figur.vy, "bak");
  rig.tangent("ArrowUp", "keyup");
  rig.ruta(25);

  const riktning = scen.riktning();
  rig.tangent("ArrowDown");
  const hojder = new Set();
  for (let i = 0; i < 25; i++) { // en sekund
    rig.ruta();
    assert.equal(figur.vy, "bak");
    assert.ok(figur.sidor.bak.visible && !figur.sidor.fram.visible);
    assert.equal(scen.riktning(), riktning);
    nara(vinkelDiff(scen.hall(), 0), 0, 1e-6, "kameran vrids inte");
    hojder.add(figur.kropp.position.y);
  }
  assert.ok(hojder.size > 5, "gånganimationen går");
  nara((framme.x - scen.plats().x) / 25 / framat, BACK_FART, 0.01, "farten");
});

test("kort tryck på ner vänder inte figuren, upp och ner samtidigt står still", () => {
  const scen = starta();
  for (let i = 0; i < 5; i++) {
    rig.tangent("ArrowDown"); rig.tangent("ArrowDown", "keyup"); rig.ruta();
    rig.tangent("s"); rig.ruta(); rig.tangent("s", "keyup"); rig.ruta();
  }
  assert.equal(scen.riktning(), 0);
  assert.equal(scen.tre.figur.vy, "bak");
  const p = scen.plats();
  rig.tangent("ArrowUp"); rig.tangent("ArrowDown"); rig.ruta(10);
  assert.deepEqual(scen.plats(), p);
  rig.tangent("ArrowUp", "keyup"); rig.ruta(3);
  assert.equal(scen.riktning(), 0);
});

test("ner och höger i motorn: svänger medan figuren backar, och ryggen syns hela tiden", () => {
  const scen = starta();
  rig.tangent("ArrowUp"); rig.ruta(25); rig.tangent("ArrowUp", "keyup");
  const p = scen.plats();
  rig.tangent("ArrowDown"); rig.tangent("ArrowRight");
  for (let i = 0; i < 20; i++) { rig.ruta(); assert.equal(scen.tre.figur.vy, "bak"); }
  nara(scen.riktning(), SVANG_FART * 0.8, 0.01);
  assert.ok(Math.hypot(scen.plats().x - p.x, scen.plats().y - p.y) > 20);
});

test("fingret och pil ner samtidigt: fingret bestämmer, och efteråt lugnt utan snurr", () => {
  const scen = starta();
  const o = scen.getAimOrigin();
  rig.pek(scen.stage, "pointerdown", o.x, o.y);
  rig.pek(scen.stage, "pointermove", o.x, o.y - 150);
  rig.tangent("ArrowDown");
  const x = scen.plats().x;
  rig.ruta(15);
  assert.ok(scen.plats().x > x + 30, "går mot fingret");
  rig.pek(rig.fonster, "pointerup", 0, 0);
  const riktning = scen.riktning(), framme = scen.plats().x;
  rig.ruta(10);
  assert.equal(scen.riktning(), riktning);
  assert.ok(scen.plats().x < framme, "backar när fingret släppts");
});

test("byte till vanliga kartan medan figuren backar: den tittar åt samma håll", () => {
  const scen = starta();
  rig.tangent("ArrowUp"); rig.ruta(10); rig.tangent("ArrowUp", "keyup");
  rig.tangent("ArrowDown"); rig.ruta(3); // går åt vänster men tittar åt höger
  assert.equal(scen.riktning(), 0);
  rig.spel.bytTill2d();
  assert.equal(rig.mount.querySelector(".adventure-player").classList.contains("vand-vanster"), false);
});
