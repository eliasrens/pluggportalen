// ============================================================================
// Skymningstestet (#958, uppdragets §5): figuren får aldrig skymmas. Den ställs på
// slumpade platser och riktningar i grottan, och strålar skickas från kameran till
// sju punkter på figurens bild. Inget får vara i vägen: varken fast berg eller någon
// annan sak som inte har tonats. Körs mot den riktiga scenen med alla 18 kristaller och
// jättekristallen på plats – bara WebGL-renderaren är en attrapp.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { SPAWN_CANDIDATES, WORLD } from "../src/adventure/themes/gruvan-map.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { glidSteg } from "../src/adventure/movement.js";
import { createImageWorld } from "../src/adventure/world.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { BREDD, HOJD, HOPP_HOJD, HOPP_TID } from "../src/adventure/tre/figur.js";
import { BACK_FART, SVANG_FART } from "../src/adventure/tre/styrning.js";
import { tillVarld } from "../src/adventure/tre/skala.js";

const PLATSER = 150;
// [andel av halva bredden, andel av höjden]: hatten, ansiktet, axlarna, magen och fötterna
const PUNKTER = [[0, 0.97], [0, 0.7], [-0.8, 0.5], [0.8, 0.5], [0, 0.35], [-0.5, 0.05], [0.5, 0.05]];

let T, rig, scen, world;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  // Alla 18 kristaller på en gång, i stället för tio slumpade: hårdare och lika varje gång.
  world = createImageWorld(Object.create(gruvanTheme, { stationsAt: { value: SPAWN_CANDIDATES } }));
  scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), world, progressIcon: "", goal: 10 });
  scen.begin();
  scen.spawnGoal(world.goal);
  scen.frame(world.start, 2); // jättekristallen har vuxit klart
});
afterEach(() => { scen.teardown(); rig.stada(); });

/** Allt synligt som skriver djup, alltså kan dölja figuren. */
function fasta() {
  const ut = [];
  const ga = (o) => {
    if (!o.visible || o === scen.tre.figur.grupp) return;
    if (o.isMesh && o.material.depthWrite && o.count !== 0) ut.push(o);
    o.children.forEach(ga);
  };
  ga(scen.tre.scen);
  return ut;
}

/** Hur många av de sju strålarna från kameran till figuren som träffar berg respektive annat. */
function skott() {
  const { kamera, figur, gruva } = scen.tre;
  scen.tre.scen.updateMatrixWorld(true);
  const meshar = fasta();
  for (const m of meshar) if (m.isInstancedMesh) m.computeBoundingSphere(); // three sparar den gamla när block flyttas
  const traffar = { berg: 0, annat: 0 };
  const stral = new T.Raycaster();
  for (const [bx, hy] of PUNKTER) {
    const mal = figur.kropp.localToWorld(new T.Vector3((bx * BREDD) / 2, hy * HOJD, 0));
    const vag = mal.clone().sub(kamera.position);
    stral.set(kamera.position, vag.clone().normalize());
    stral.far = vag.length() - 0.01;
    for (const t of stral.intersectObjects(meshar, false)) traffar[t.object === gruva.berg ? "berg" : "annat"]++;
  }
  return traffar;
}

const slump = rng(958);
function slumpadPlats() {
  for (;;) {
    const p = { x: slump() * WORLD.w, y: slump() * WORLD.h };
    scen.placePlayer({ x: -999, y: -999 }); // kristallerna stoppar bara steg inåt
    if (!scen.blockedAt(p.x, p.y)) return p;
  }
}
/** Ställ figuren på p, vänd den och låt kameran svänga dit. varje(n) anropas per bildruta. */
function stall(p, svang, varje = () => {}) {
  scen.placePlayer(p);
  for (let n = 0; n < 40; n++) scen.frame(p, 0.05); // kameran hinner ikapp flytten
  scen.styr({ x: 1, y: 0 }, svang / SVANG_FART);
  for (let n = 0; n < 60; n++) {
    scen.frame(p, 0.05);
    varje(n);
  }
}

test(`${PLATSER} slumpade platser och riktningar, 7 strålar: 0 träffar på fasta block`, () => {
  const skymda = { berg: [], annat: [] };
  let matningar = 0;
  for (let i = 0; i < PLATSER; i++) {
    const p = slumpadPlats();
    const kolla = (n) => {
      // På väg dit (kameran flyger genom berget) lika väl som framme.
      if (n % 12 && n !== 59) return;
      const t = skott();
      matningar++;
      for (const sort of ["berg", "annat"]) if (t[sort]) skymda[sort].push(`${p.x | 0},${p.y | 0} ruta ${n}: ${t[sort]}`);
    };
    stall(p, slump() * Math.PI * 2, kolla);
  }
  assert.ok(matningar >= PLATSER * 6);
  assert.deepEqual(skymda.berg, []);
  assert.deepEqual(skymda.annat, [], "stöttor, lyktor, kristaller, svampar och stenar");
});

test(`backa in i väggen från ${PLATSER} platser: aldrig skymd, kameran ovanför berget och inga hopp`, () => {
  const { kamera, gruva, figur, styrning } = scen.tre;
  const dt = 0.04, skymda = [];
  let stannade = 0;
  for (let i = 0; i < PLATSER; i++) {
    const p = slumpadPlats();
    stall(p, slump() * Math.PI * 2);
    const riktning = styrning.riktning, steg = world.speed * BACK_FART * dt;
    let stilla = 0;
    for (let n = 0; n < 60; n++) {
      const fore = kamera.position.clone(), dir = scen.styr({ x: 0, y: 1 }, dt);
      const till = glidSteg(p, dir, { speed: world.speed * dir.fart, dt, blockedAt: scen.blockedAt, margin: world.margin, maxX: world.maxX, maxY: world.maxY });
      stilla = till.moving ? 0 : stilla + 1;
      Object.assign(p, { x: till.x, y: till.y });
      scen.placePlayer(p);
      scen.frame(p, dt);
      const flytt = tillVarld(kamera.position.clone().sub(fore));
      assert.ok(Math.hypot(flytt.x, flytt.y) <= steg + 1e-6, `kameran hoppade ${Math.hypot(flytt.x, flytt.y)} px`);
      if (n % 6 && n !== 59) continue;
      assert.equal(figur.vy, "bak");
      const t = skott();
      if (t.berg + t.annat) skymda.push(`${p.x | 0},${p.y | 0} ruta ${n}: ${JSON.stringify(t)}`);
    }
    assert.equal(styrning.riktning, riktning);
    if (stilla > 5) stannade++;
  }
  assert.ok(stannade > PLATSER / 4, `${stannade} stod mot en vägg eller kristall`);
  assert.deepEqual(skymda, []);
  // Berget når aldrig upp till kameran, så den kan inte hamna inne i ett block.
  const topp = Math.max(...gruva.stenar.map((b) => b.pos[1] + b.skala[1]));
  assert.ok(topp + kamera.near < kamera.position.y, `berget når ${topp}, kameran står på ${kamera.position.y}`);
});

test(`i hoppets topp på ${PLATSER} slumpade platser, och hela vägen upp och ner: 0 träffar`, () => {
  const { figur } = scen.tre;
  const skymda = [], mark = figur.kropp.position.y;
  let toppar = 0;
  for (let i = 0; i < PLATSER; i++) {
    const p = slumpadPlats();
    stall(p, slump() * Math.PI * 2);
    scen.hoppa();
    for (let n = 1; n <= 10; n++) {
      scen.frame(p, 0.05);
      if (figur.kropp.position.y - mark > HOPP_HOJD - 1e-6) toppar++;
      const t = skott();
      if (t.berg + t.annat) skymda.push(`${p.x | 0},${p.y | 0} ruta ${n}: ${JSON.stringify(t)}`);
    }
    scen.frame(p, 0.05); // tio steg blir inte exakt en halv sekund i flyttal
    assert.equal(figur.kropp.position.y, mark);
  }
  assert.equal(toppar, PLATSER);
  assert.deepEqual(skymda, []);
});

/** Ställ figuren i en ring runt saken och vrid den hela varvet. Ger platserna där den skyms. */
function runt(saker, radier, { hopp = false } = {}) {
  const skymda = [];
  let lagen = 0;
  for (const s of saker) for (const [i, r] of radier.entries()) for (let v = i * 30; v < 360; v += 60) {
    const p = tillVarld({ x: s.x + Math.cos((v * Math.PI) / 180) * r, z: s.z + Math.sin((v * Math.PI) / 180) * r });
    scen.placePlayer({ x: -999, y: -999 });
    if (scen.blockedAt(p.x, p.y)) continue;
    scen.placePlayer(p);
    for (let n = 0; n < 12; n++) {
      scen.styr({ x: 1, y: 0 }, Math.PI / 6 / SVANG_FART);
      for (let i = 0; i < 8; i++) scen.frame(p, 0.3);
      if (hopp) { scen.hoppa(); scen.frame(p, HOPP_TID / 2); }
      const t = skott();
      lagen++;
      if (t.berg + t.annat) skymda.push(`${p.x | 0},${p.y | 0} håll ${n}: ${JSON.stringify(t)}`);
    }
  }
  assert.ok(lagen > 100, `${lagen} lägen`);
  return skymda;
}

test("tätt intill jättekristallen, åt alla håll: 0 träffar", () => {
  assert.deepEqual(runt([scen.tre.kristaller.jatte.position], [1.16, 1.3, 1.5, 2, 3, 4]), []);
});

test("tätt intill stöttornas stolpar och mitt under bjälken: 0 träffar", () => {
  const stolpar = scen.tre.gruva.stottor.flatMap(({ x, z, bredd, mesh }) =>
    [-0.5, 0, 0.5].map((d) => ({ x: x + Math.sin(mesh.rotation.y) * d * bredd, z: z + Math.cos(mesh.rotation.y) * d * bredd })));
  assert.deepEqual(runt(stolpar, [0.5, 0.8, 1.3]), []);
});

test("tätt intill svampar och kristaller: 0 träffar", () => {
  assert.deepEqual(runt(scen.tre.gruva.svampar.lagen, [0.6, 1.1]), []);
  assert.deepEqual(runt(scen.tre.kristaller.kristaller, [0.86, 1.1]), []);
});

test("hoppets topp tätt intill jättekristallen, stöttorna, lyktorna och kristallerna: 0 träffar", () => {
  const { gruva, kristaller } = scen.tre;
  const hopp = true;
  assert.deepEqual(runt([kristaller.jatte.position], [1.16, 1.3, 1.5, 2, 3], { hopp }), []);
  assert.deepEqual(runt(gruva.stottor, [0.1, 0.5, 0.8, 1.3], { hopp }), []);
  assert.deepEqual(runt(gruva.lyktor.lagen, [0.5, 0.8, 1.1], { hopp }), []);
  assert.deepEqual(runt(kristaller.kristaller, [0.86, 1.1], { hopp }), []);
});

test("testet har tänder: utan toningen skyms figuren på många platser", () => {
  const { gruva, skymning } = scen.tre;
  let skymda = 0;
  for (let i = 0; i < PLATSER; i++) {
    stall(slumpadPlats(), slump() * Math.PI * 2);
    skymning.tvillingar[0].dela(gruva.stenar.map(() => false)); // allt berg fast
    if (skott().berg) skymda++;
    scen.frame({ x: 175, y: 500 }, 0);
  }
  assert.ok(skymda >= 5, `${skymda} av ${PLATSER}`);
});

test("blocken läggs ut redan i första bildrutan, varje block på exakt ett ställe", () => {
  const { gruva, skymning } = scen.tre;
  const [berg] = skymning.tvillingar;
  const plats = (mesh) => Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array.slice(i * 16, i * 16 + 16).join());
  assert.ok(berg.spoke.count > 0, "kameran står i berget bakom starten");
  assert.equal(gruva.berg.count + berg.spoke.count, gruva.stenar.length);
  assert.equal(new Set([...plats(gruva.berg), ...plats(berg.spoke)]).size, gruva.stenar.length);
  assert.equal(berg.spoke.material.transparent && !berg.spoke.material.depthWrite, true);
});

test("figuren ritas efter allt genomskinligt, så att berget aldrig dämpar den", () => {
  const { figur, skymning } = scen.tre;
  const spoken = Math.max(...skymning.tvillingar.map((t) => t.spoke.renderOrder));
  for (const m of [figur.sidor.fram, figur.sidor.bak, figur.verktyg]) assert.ok(m.renderOrder > spoken);
});

test("kristallen som eleven står framför och tittar på tonas inte, men den som är emellan gör det", () => {
  const { kristaller, kamera } = scen.tre;
  const tonade = [];
  for (const k of kristaller.kristaller) {
    const r = 1.2, mat = k.mesh.material;
    for (let v = 0; v < 6.28; v += 0.5) {
      const p = { x: k.x - Math.cos(v) * r, z: k.z - Math.sin(v) * r };
      kamera.position.set(k.x - Math.cos(v) * (r + 4.2), 4.4, k.z - Math.sin(v) * (r + 4.2));
      scen.tre.skymning.uppdatera({ x: -50, z: -50 }, { x: -46, z: -50 }, 2); // inget i vägen
      scen.tre.skymning.uppdatera(kamera.position, p, 0.05);
      if (!mat.depthWrite) tonade.push(`${k.x},${k.z} ${v}`);
      // Mitt emellan kameran och figuren ska den däremot tonas.
      const bortom = { x: k.x + Math.cos(v) * 2, z: k.z + Math.sin(v) * 2 };
      scen.tre.skymning.uppdatera(kamera.position, bortom, 0.05);
      assert.equal(mat.depthWrite, false);
    }
  }
  assert.deepEqual(tonade, []);
});

test("en stötta som far in och ur vägen i en tvär sväng blinkar inte, men blir fast igen efteråt", () => {
  const { skymning, gruva } = scen.tre;
  const { x, z, mesh } = gruva.stottor[0];
  const mat = mesh.material;
  const ivagen = (dt) => skymning.uppdatera({ x: x - 3, z }, { x: x + 1.5, z }, dt);
  const borta = (dt) => skymning.uppdatera({ x: -50, z: -50 }, { x: -46, z: -50 }, dt);
  borta(1);
  assert.equal(mat.depthWrite, true);
  for (let n = 0; n < 20; n++) ivagen(0.05);
  const tonad = mat.opacity;
  assert.ok(tonad < 0.3);
  for (let n = 0; n < 3; n++) {
    for (let i = 0; i < 8; i++) { borta(0.05); assert.ok(mat.opacity <= tonad + 0.01); }
    ivagen(0.05);
  }
  for (let i = 0; i < 40; i++) borta(0.05);
  assert.equal(mat.opacity, 1);
  assert.equal(mat.depthWrite, true);
});
