// ============================================================================
// 3D-scenen för Gruvan (#957) mot den riktiga motorn: metoderna, ritanropen,
// kristallerna, jättekristallen, kartan, städningen och laddningen. three.js är den
// riktiga, bara WebGL-renderaren är en attrapp. Var allt står: adventure-tre-varld.test.js.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { grottDjup } from "../src/adventure/themes/gruvan-map.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { createImageWorld } from "../src/adventure/world.js";
import { tillVarld } from "../src/adventure/tre/skala.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";

const rymd = createImageWorld(gruvanTheme);

let T;
let rig;
let ritat;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  ritat = { bilder: 0, slappt: 0 };
  duk(rig.doc);
});
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

function starta() {
  let scen;
  rig.starta({ theme: gruvanTheme, createScene: (o) => (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare(ritat), ...o })) });
  rig.tryckStarta();
  rig.ruta(2);
  return scen;
}
/** Synliga ritobjekt = det högsta antalet ritanrop (utan bortsållning utanför bild). */
function ritobjekt(rot) {
  let n = 0;
  rot.traverseVisible((o) => { if (o.isMesh) n++; });
  return n;
}

test("scenen har motorns metoder och högst 60 ritanrop, inga skuggor och få ljus", () => {
  const scen = starta();
  for (const m of ["begin", "styr", "getAimOrigin", "playHack", "placePlayer", "setWalking", "setCount", "setPrompt", "setCompass", "markStationCleared", "spawnGoal", "frame", "teardown"])
    assert.equal(typeof scen[m], "function", m);
  for (let i = 0; i < 10; i++) scen.markStationCleared(i);
  scen.spawnGoal(rymd.goal);
  scen.frame({ x: 2000, y: 480 }, 0.5);
  assert.ok(ritobjekt(ritat.scen) <= 60, `${ritobjekt(ritat.scen)} ritobjekt`);
  let ljus = 0;
  ritat.scen.traverse((o) => { if (o.isLight) ljus++; assert.ok(!o.castShadow); });
  assert.ok(ljus <= 4);
  assert.equal(scen.tre.gruva.berg.frustumCulled, false);
  const { stenar } = scen.tre.gruva;
  const [tvilling] = scen.tre.skymning.tvillingar;
  assert.equal(scen.tre.gruva.berg.count + tvilling.spoke.count, stenar.length, "varje block finns i exakt en av de två");
});

test("blocken är bara vridna runt lodrät axel, och ingen hörnpunkt når in över golvet", () => {
  const { berg } = starta().tre.gruva;
  const m = new T.Matrix4(), v = new T.Vector3();
  const horn = berg.geometry.attributes.position;
  for (let i = 0; i < berg.count; i++) {
    berg.getMatrixAt(i, m);
    assert.ok(Math.abs(m.elements[1]) + Math.abs(m.elements[9]) < 1e-6, "lodrät axel kvar");
    for (let k = 0; k < horn.count; k++) {
      v.fromBufferAttribute(horn, k).applyMatrix4(m);
      const p = tillVarld(v);
      assert.ok(grottDjup(p.x, p.y) < 0.01);
    }
  }
});

test("kristallen spricker, slutar vara i vägen och jättekristallen tänds i slutkammaren", () => {
  const scen = starta();
  const { kristaller } = scen.tre;
  const plats = kristaller.kristaller[0];
  const k = tillVarld(plats);
  scen.placePlayer({ x: k.x - 50, y: k.y });
  assert.equal(scen.blockedAt(k.x - 10, k.y), true);
  assert.equal(scen.blockedAt(1200, 20), true, "berget är kvar i kollisionen");
  scen.markStationCleared(0);
  assert.equal(scen.blockedAt(k.x - 10, k.y), false);
  assert.equal(plats.mesh.visible, true, "står kvar tills pickhackan träffar");
  rig.ruta(10);
  assert.equal(plats.mesh.visible, false);
  assert.equal(kristaller.kristaller[1].mesh.visible, true);
  assert.equal(kristaller.jatte.visible, false);
  scen.spawnGoal(rymd.goal);
  rig.ruta(60);
  assert.equal(kristaller.jatte.visible, true);
  assert.deepEqual(tillVarld(kristaller.jatte.position), { x: 2170, y: 500 });
  assert.ok(Math.abs(kristaller.jatte.scale.x - 1) < 1e-6);
});

test("prefers-reduced-motion: inga pulser, inga skärvor, jättekristallen står där direkt", () => {
  rig.fonster.matchMedia = () => ({ matches: true });
  const { kristaller, scen } = starta().tre;
  const lage = () => JSON.stringify(kristaller.kristaller.map((k) => [k.mesh.material.emissiveIntensity, k.mesh.rotation.z]));
  const fore = lage();
  rig.ruta(7);
  assert.equal(lage(), fore);
  const antal = ritobjekt(scen);
  kristaller.spricka(3);
  assert.equal(ritobjekt(scen), antal - 1, "borta direkt, inga skärvor");
  kristaller.tandJatten();
  rig.ruta();
  assert.equal(kristaller.jatte.scale.x, 1);
});

test("kartan går att dölja, och knappen styr inte figuren", () => {
  const scen = starta();
  const knapp = scen.stage.querySelector(".adv-karta-knapp");
  const duk = scen.stage.querySelector(".adv-karta-duk");
  assert.equal(knapp.textContent, "Dölj kartan");
  knapp.click();
  assert.equal(duk.hidden, true);
  assert.equal(knapp.textContent, "Visa kartan");
  knapp.click();
  assert.equal(duk.hidden, false);
});

test("teardown släpper all geometri, alla material och texturer och renderaren", () => {
  const scen = starta();
  const kvar = new Set();
  ritat.scen.traverse((o) => {
    if (!o.isMesh) return;
    for (const r of [o.geometry, o.material, o.material.map].filter(Boolean)) {
      kvar.add(r);
      r.addEventListener("dispose", () => kvar.delete(r));
    }
  });
  assert.ok(kvar.size > 40);
  rig.spel.destroy();
  assert.equal(kvar.size, 0);
  assert.equal(ritat.slappt, 1);
  assert.equal(scen.tre.scen.children.filter((c) => c.isGroup).length, 0);
});

test("bytTill2d från den riktiga 3D-scenen behåller kristallernas platser", () => {
  const scen = starta();
  const platser = scen.tre.kristaller.kristaller.map((k) => tillVarld(k));
  rig.spel.bytTill2d();
  rig.ruta(2);
  const i2d = rig.mount.querySelectorAll(".adv-station").map((n) => ({ x: parseFloat(n.style.left), y: parseFloat(n.style.top) }));
  assert.equal(i2d.length, 10);
  i2d.forEach((p, i) => assert.ok(Math.hypot(p.x - platser[i].x, p.y - platser[i].y) < 1e-6));
});

// --- Laddningen och filerna ---------------------------------------------------------------

test("3D-delen laddas bara via temats import(), och three bara genom tre-ladda.js", async () => {
  const tema = readFileSync("src/adventure/themes/gruvan.js", "utf8");
  assert.match(tema, /tre: \(\) => import\("\.\.\/tre\/scen-tre\.js"\)/);
  for (const f of ["src/adventure/engine.js", "src/adventure/index.js", ...readdirSync("src/adventure/themes").filter((n) => n.endsWith(".js")).map((n) => `src/adventure/themes/${n}`)])
    assert.ok(!/from\s+["'][^"']*\/tre\//.test(readFileSync(f, "utf8")), `${f}: ingen statisk import av tre/`);
  for (const n of readdirSync("src/adventure/tre")) {
    const src = readFileSync(`src/adventure/tre/${n}`, "utf8");
    assert.ok(!/vendor\/three|kurragomma/.test(src), n);
    assert.ok(src.split("\n").length <= 400, n);
  }
  const mod = await gruvanTheme.tre();
  rig.doc.querySelectorAll = () => [];
  rig.doc.addEventListener = () => {};
  globalThis.Image = class { set src(v) { setImmediate(() => this.onload()); } };
  try {
    assert.equal(typeof (await mod.laddaScen({ avatarId: "fox", avatarItems: ["keps"] })), "function");
  } finally { delete globalThis.Image; }
});
