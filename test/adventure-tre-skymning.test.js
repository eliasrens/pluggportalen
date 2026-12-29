// ============================================================================
// Skymningstestet (#958, uppdragets §5): figuren får aldrig skymmas. Den ställs på
// slumpade platser och riktningar i grottan, och strålar skickas från kameran till
// sju punkter på figurens bild. Inget fast block får träffas. Körs mot den riktiga
// scenen – bara WebGL-renderaren är en attrapp.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { SPAWN_CANDIDATES, WORLD } from "../src/adventure/themes/gruvan-map.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { createImageWorld } from "../src/adventure/world.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { BREDD, HOJD } from "../src/adventure/tre/figur.js";
import { SVANG_FART } from "../src/adventure/tre/styrning.js";
import { fritFalt, iVagen } from "../src/adventure/tre/skymning.js";

const PLATSER = 150;
// [andel av halva bredden, andel av höjden]: hatten, ansiktet, axlarna, magen och fötterna
const PUNKTER = [[0, 0.97], [0, 0.7], [-0.8, 0.5], [0.8, 0.5], [0, 0.35], [-0.5, 0.05], [0.5, 0.05]];

let T, rig, scen;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  // Alla 18 kristaller på en gång, i stället för tio slumpade: hårdare och lika varje gång.
  const world = createImageWorld(Object.create(gruvanTheme, { stationsAt: { value: SPAWN_CANDIDATES } }));
  scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), world, progressIcon: "", goal: 10 });
  scen.begin();
});
afterEach(() => { scen.teardown(); rig.stada(); });

/** Träffar per sort när strålarna går från kameran till de sju punkterna. */
function skott() {
  const { kamera, figur, gruva, kristaller } = scen.tre;
  scen.tre.scen.updateMatrixWorld(true);
  gruva.berg.computeBoundingSphere(); // three sparar den gamla när blocken flyttas
  for (const m of gruva.lyktor.meshar) m.computeBoundingSphere();
  const fasta = [
    gruva.berg, ...gruva.lyktor.meshar,
    ...[...gruva.stottor.map((s) => s.mesh), ...kristaller.kristaller.map((k) => k.mesh)].filter((m) => m.material.depthWrite),
  ];
  const traffar = { berg: 0, annat: 0 };
  const stral = new T.Raycaster();
  for (const [bx, hy] of PUNKTER) {
    const mal = figur.kropp.localToWorld(new T.Vector3((bx * BREDD) / 2, hy * HOJD, 0));
    const vag = mal.clone().sub(kamera.position);
    stral.set(kamera.position, vag.clone().normalize());
    stral.far = vag.length() - 0.01;
    for (const t of stral.intersectObjects(fasta, false)) traffar[t.object === gruva.berg ? "berg" : "annat"]++;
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
  assert.deepEqual(skymda.annat, [], "stöttor, lyktor och kristaller");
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
  const alla = plats(gruva.berg).sort();
  scen.frame({ x: 175, y: 500 }, 0);
  assert.ok(berg.spoke.count > 0, "kameran står i berget bakom starten");
  assert.deepEqual([...plats(gruva.berg), ...plats(berg.spoke)].sort(), alla);
  assert.equal(berg.spoke.material.transparent && !berg.spoke.material.depthWrite, true);
});

test("figuren ritas efter allt genomskinligt, så att berget aldrig dämpar den", () => {
  const { figur, skymning } = scen.tre;
  const spoken = Math.max(...skymning.tvillingar.map((t) => t.spoke.renderOrder));
  for (const m of [figur.sidor.fram, figur.sidor.bak, figur.verktyg]) assert.ok(m.renderOrder > spoken);
});

test("kristallen som eleven står vid och tittar på tonas inte", () => {
  const { kristaller } = scen.tre;
  for (const k of kristaller.kristaller) {
    // Kameran och figuren på linje, kristallen bortom figuren.
    for (let v = 0; v < 6.28; v += 0.5) {
      const fig = { x: k.x - Math.cos(v) * 0.9, z: k.z - Math.sin(v) * 0.9 };
      const kam = { x: k.x - Math.cos(v) * 5.1, z: k.z - Math.sin(v) * 5.1 };
      const falt = fritFalt(kam, fig, BREDD / 2);
      assert.equal(iVagen(falt, { x: k.x, z: k.z, r: 0.65 }), false);
      assert.equal(iVagen(falt, { x: (kam.x + fig.x) / 2, z: (kam.z + fig.z) / 2, r: 0.65 }), true, "mitt emellan");
    }
  }
});
