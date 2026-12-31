// Rummet i 3D (#1042): en platt bild som laddas syns inte som en vit ruta, och saken går att klicka på hela tiden.
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { YTOR, skapaRumRigg } from "./helpers/rum3d-scen.js";

installeraFirebaseStubbe();
const HUND = "djur:hund~1", SAK = "framtidssak";
const { bredd, hojd, lada } = YTOR.dator;
const { warn } = console;
let rigg, skapaStyr, skapaMoblering;
let laddar; // id → { klar, fel }, en bild i taget

/** Canvasar som minns om de är genomskinliga: det är det som ett klick frågar efter. */
function dukarMedYta(doc) {
  const skapa = doc.createElement;
  doc.createElement = (tag) => {
    const el = skapa.call(doc, tag);
    if (tag !== "canvas") return el;
    let fylld = false;
    const gor = {
      fillRect: () => { fylld = true; }, clearRect: () => { fylld = false; },
      drawImage: (img) => { if (img.trasig) throw new Error("trasig bild"); fylld = true; },
      getImageData: () => ({ data: [0, 0, 0, fylld ? 255 : 0] }), createRadialGradient: () => ({ addColorStop() {} }),
    };
    const g = new Proxy({}, { get: (_, k) => gor[k] ?? (() => {}), set: () => true });
    return Object.assign(el, { getContext: () => g });
  };
}

before(async () => {
  rigg = await skapaRumRigg();
  dukarMedYta(rigg.rig.doc);
  ({ skapaStyr } = await import("../src/rum3d/rum-styr.js"));
  ({ skapaMoblering } = await import("../src/rum3d/rum-mobler.js"));
});
beforeEach(() => {
  laddar = {};
  console.warn = () => {};
});
afterEach(() => {
  console.warn = warn;
  rigg.stangAlla();
});
after(() => rigg.stada());

const bildFor = (id) => ({ form: 1, ladda: () => new Promise((klar, fel) => { laddar[id] = { klar: () => klar({}), fel, trasig: () => klar({ trasig: true }) }; }) });
const vanta = () => new Promise((r) => setImmediate(r));

function starta(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const spar = {
    sd: {
      ownedItems: [SAK], ownedCounts: {}, roomAnimals: [{ uid: "hund#1", id: "hund", pos: { x: 50, y: 80 }, stowed: false }],
      room: { tre: { v: 1, saker: { [SAK]: { x: -2, z: 0, r: 0 } }, djur: { "hund#1": { x: 1.5, z: 1 } } } },
    },
    pokaler: null,
    andra(fn, vad) {
      const svar = fn(this.sd, vad, { pokaler: null });
      if (svar.ok) this.sd = svar.sd;
      return svar;
    },
  };
  const m = skapaMoblering({ spar }), { scen } = rigg.starta({ rum: { ...m.rum, saker: m.syns().saker }, lugnt: true, bildFor });
  const lyssnar = {}, yta = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: bredd, height: hojd }),
    addEventListener: (typ, fn) => { lyssnar[typ] = fn; }, removeEventListener() {}, setPointerCapture() {},
  };
  const visa = () => {
    scen.visaSaker(m.syns().saker);
    scen.ruta(0, 0);
    scen.tre.kamera.updateMatrixWorld();
    scen.tre.scen.updateMatrixWorld();
  };
  const styr = skapaStyr({ yta, scen, m, vid: { andrat: visa, svar() {}, overLadan: (y) => y > hojd - lada, klar: visa } });
  visa();
  const objekt = (nyckel) => scen.tre.saker.objekt(nyckel);
  const pekare = (type, [x, y]) => lyssnar[type](new Handelse(type, { pointerId: 1, clientX: x, clientY: y, button: 0 }));
  const mitt = (nyckel) => {
    const p = objekt(nyckel).kropp.localToWorld(new rigg.T.Vector3(0, 0.5, 0)).project(scen.tre.kamera);
    return [((p.x + 1) / 2) * bredd, ((1 - p.y) / 2) * hojd];
  };
  return {
    m, scen, styr, visa, objekt, pekare, mitt,
    syns: (nyckel) => objekt(nyckel).kropp.material.visible,
    flackar() {
      const { visible, count } = scen.tre.saker.grupp.children.find((o) => o.isInstancedMesh);
      return visible ? count : 0;
    },
    klick(nyckel) {
      m.valj(null);
      const p = mitt(nyckel);
      pekare("pointerdown", p);
      pekare("pointerup", p);
      return m.vald;
    },
  };
}

test("en bild som laddas normalt: inget syns förrän den finns, varken kort eller skugga, och saken går att klicka på", async (t) => {
  const s = starta(t);
  for (const nyckel of [HUND, SAK]) {
    assert.equal(s.syns(nyckel), false, nyckel);
    assert.equal(s.klick(nyckel), nyckel, "går att klicka på medan den laddas");
  }
  assert.equal(s.flackar(), 0);
  t.mock.timers.tick(600);
  assert.equal(s.syns(HUND), false);
  laddar[HUND].klar();
  await vanta();
  assert.equal(s.scen.ruta(0.016, 1e6), true, "rummet ritas om");
  assert.deepEqual([s.syns(HUND), s.syns(SAK), s.flackar()], [true, false, 1]);
  assert.equal(s.klick(HUND), HUND);
});

test("dröjer bilden mer än två sekunder syns kortet, och bilden tar över när den kommer", async (t) => {
  const s = starta(t);
  t.mock.timers.tick(1900);
  assert.equal(s.syns(HUND), false);
  t.mock.timers.tick(200);
  s.visa();
  assert.deepEqual([s.syns(HUND), s.flackar(), s.klick(HUND)], [true, 2, HUND]);
  const { map } = s.objekt(HUND).kropp.material, version = map.version;
  laddar[HUND].klar();
  await vanta();
  assert.ok(map.version > version, "den riktiga bilden skickas till grafikkortet");
  assert.deepEqual([s.syns(HUND), s.klick(HUND)], [true, HUND]);
});

for (const hur of ["fel", "trasig"]) test(`en bild som inte går att ladda (${hur}): kortet syns direkt, och saken går att flytta och lägga i lådan`, async (t) => {
  const s = starta(t);
  laddar[HUND][hur](new Error("404"));
  laddar[SAK][hur](new Error("404"));
  await vanta();
  s.visa();
  assert.deepEqual([s.syns(HUND), s.syns(SAK), s.flackar()], [true, true, 2]);
  assert.equal(s.klick(HUND), HUND);
  const fran = s.mitt(SAK), x = s.m.rum.saker[SAK].x;
  s.pekare("pointerdown", fran);
  s.pekare("pointermove", [fran[0] + 60, fran[1] + 60]);
  s.pekare("pointerup", [fran[0] + 60, fran[1] + 60]);
  assert.notEqual(s.m.rum.saker[SAK].x, x, "flyttad");
  assert.equal(s.klick(SAK), SAK);
  assert.equal(s.m.iLadan().ok, true);
  assert.ok(!(SAK in s.m.rum.saker), "i lådan");
});

test("det eleven håller i går att flytta och släppa medan bilden laddas", async (t) => {
  const s = starta(t);
  const fran = s.mitt(HUND), fore = { ...s.objekt(HUND).grupp.position };
  s.pekare("pointerdown", fran);
  s.pekare("pointermove", [fran[0] - 40, fran[1] + 30]);
  assert.equal(s.m.hall?.nyckel, HUND);
  assert.equal(s.syns(HUND), false);
  laddar[HUND].klar();
  await vanta();
  assert.equal(s.m.hall?.nyckel, HUND);
  assert.equal(s.syns(HUND), true);
  s.pekare("pointerup", [fran[0] - 40, fran[1] + 30]);
  assert.equal(s.m.hall, null);
  const { x, z } = s.objekt(HUND).grupp.position;
  assert.ok(x !== fore.x || z !== fore.z, "flyttad");
});

test("rummet byts eller saken tas bort medan bilden laddas: inget ritas efteråt, och nästa gång laddas den igen", async (t) => {
  const s = starta(t), rum = { ...s.m.rum, saker: s.m.syns().saker }, material = s.objekt(HUND).kropp.material, gamla = { ...laddar };
  s.scen.visaRum({ ...rum, index: 1, saker: { [SAK]: rum.saker[SAK] } });
  s.scen.ruta(0, 1e6);
  assert.equal(s.objekt(HUND), undefined);
  const { version } = material.map;
  gamla[HUND].klar();
  t.mock.timers.tick(3000); // kortets tid har gått ut
  await vanta();
  assert.deepEqual([material.map.version - version, material.visible], [0, false], "den släppta bilden rörs inte");
  assert.equal(s.syns(SAK), true, "den som är kvar i rummet får sitt kort");
  s.scen.visaRum(rum);
  assert.notEqual(laddar[HUND], gamla[HUND]);
  assert.equal(s.syns(HUND), false);
  laddar[HUND].klar();
  await vanta();
  assert.equal(s.syns(HUND), true);
});
