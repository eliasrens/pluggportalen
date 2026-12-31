// Mätarens spelare (#1013): hela admin/qa-rum3d/sida.js i node, mot den riktiga scenen och den riktiga gången.
// Bara webbläsaren är låtsas: en klocka som går 60 bildrutor i sekunden, och ett ritanrop per bild som scenen ritar.
// Kör: node --test test/rum3d-matare-sida.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { skapaInneRigg } from "./helpers/rum3d-inne.js";
import { husetsRum, lager } from "../admin/qa-rum3d/matrum.mjs";
import { rutt } from "../admin/qa-rum3d/rutt.mjs";
import "../admin/qa-rum3d/guide.js";
import "../admin/qa-rum3d/rakna.js";

installeraFirebaseStubbe();
const SIDA = readFileSync(new URL("../admin/qa-rum3d/sida.js", import.meta.url), "utf8").replace(/import\("[^"]+"\)/, "tre");
const RUTA = 1000 / 60;
let rigg;
before(async () => { rigg = await skapaInneRigg(); });
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

class Handelse { constructor(typ, o) { Object.assign(this, o, { type: typ }); } }

/** Sidan med rummet öppet. Eleven möblerar tills någon trycker på "Gå in". */
function oppna(o, start) {
  const sd = lager(o)["studentData/elev1"];
  let nu = 0, ko = [], timers = [], g = null, kvall = false;
  class Gl { drawElements() {} drawArrays() {} drawArraysInstanced() {} drawElementsInstanced() {} bindFramebuffer() {} readPixels() {} getExtension() { return null; } getContextAttributes() { return {}; } isContextLost() { return false; } }
  const gl = new Gl(), { scen: mob } = rigg.starta({ rum: husetsRum(o).rummen[start], lugnt: false });
  const scen = () => g?.scen ?? mob;
  const yta = {
    clientWidth: 1366, clientHeight: 768, querySelector: () => ({ width: 1366, height: 768 }), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1366, height: 768 }),
    dispatchEvent(e) {
      if (e.type === "pointermove" && !g) mob.snurra(0.01);
      if (e.type === "keydown") g?.ner(e.key);
      if (e.type === "keyup") g?.upp(e.key);
    },
  };
  const window = { __guide: globalThis.__guide, __rakna: globalThis.__rakna, requestAnimationFrame(fn) { ko.push(fn); } };
  const knappar = {
    ".rum3d-yta": () => yta, ".rum3d-inne": () => g, ".rum3d-reserv": () => null,
    ".rum3d-gain": () => ({ click() { timers.push([nu + 300, () => { g = rigg.gaIn({ sd, start, klocka: () => nu }); g.scen.storlek({ bredd: 1366, hojd: 768 }); peka(); }]); } }), // figuren ritas först
    ".rum3d-vy [aria-label='Kväll']": () => ({ click() { kvall = true; scen().satKvall(true); } }),
  };
  const document = {
    querySelector(v) { assert.ok(v in knappar, v); return knappar[v](); },
    querySelectorAll: () => [0, 1].map((i) => ({ getAttribute: () => String(g.m.rum.index === i), click() { const fran = g.m.rum.index; g.m.bytRum(i); g.inne.satRum(g.m.rum, { fran }); g.scen.visaRum(g.ritas()); } })),
  };
  const varden = {
    window, document, tre: { then() {} }, sessionStorage: { getItem: () => null }, WebGL2RenderingContext: Gl, HTMLCanvasElement: class { getContext() {} },
    PointerEvent: Handelse, KeyboardEvent: Handelse, addEventListener() {}, performance: { now: () => nu }, requestAnimationFrame: (fn) => window.requestAnimationFrame(fn),
    setTimeout: (fn, ms) => timers.push([nu + ms, fn]),
  };
  new Function(...Object.keys(varden), SIDA)(...Object.values(varden));
  const m = window.__m;
  const peka = () => Object.assign(m, { T: rigg.T, r: { render() { gl.drawElements(); }, getContext: () => gl, info: { memory: {}, render: {} } }, scen: scen().tre.scen, kamera: scen().tre.kamera });
  peka();
  m.rutt = rutt(husetsRum(o).rummen[start]);
  /** Kör klockan tills spelaren är klar. */
  async function kor(lofte) {
    let klar = false, svar, fel = null;
    lofte.then((v) => { klar = true; svar = v; }, (err) => { klar = true; fel = err; });
    for (let i = 0; i < 60 * 200 && !klar; i++) {
      nu += RUTA;
      for (const t of timers.filter(([nar]) => nar <= nu)) { timers.splice(timers.indexOf(t), 1); t[1](); }
      const [dessa] = [ko, (ko = [])];
      for (const fn of dessa) fn(nu);
      if (scen().ruta(RUTA / 1000, nu)) gl.drawElements();
      await new Promise(setImmediate);
    }
    if (fel) throw fel;
    assert.ok(klar, "spelaren blev aldrig klar");
    return svar;
  }
  return {
    m, get g() { return g; }, get kvall() { return kvall; },
    async mat(spel) { m.start(); const svar = await kor(spel()); return { svar, ...m.stopp() }; },
  };
}

for (const [namn, o, start, meter] of [["40 saker", { rum: 2 }, 0, 14], ["litet rum", { litet: true }, 1, 4]]) {
  test(`${namn}: alla moment i en runda går att spela in, och rummet ritar hela tiden`, async () => {
    const s = oppna(o, start), jamn = (r, vad) => assert.ok(r.medel > 55 && r.samst > 50 && r.langst < 100, `${vad}: ${JSON.stringify(r)}`);
    jamn(await s.mat(() => s.m.snurra(6000)), "snurrar");
    assert.ok(s.m.kostar() >= 0); // precis efter en inspelning, utan någon bildruta emellan
    const inne = await s.mat(() => s.m.gaIn(3000));
    jamn(inne, "går in");
    assert.ok(s.g && inne.sek > 3.7 && inne.svar.meter > 1, JSON.stringify(inne));
    const dag = await s.mat(() => s.m.ga(12000));
    jamn(dag, "går, dag");
    assert.ok(dag.svar.meter > meter && dag.svar.fast === 0, JSON.stringify(dag));
    assert.equal(s.kvall, false);
    jamn(await s.mat(() => s.m.kvall("ga", 4000)), "blir kväll");
    assert.equal(s.kvall, true);
    jamn(await s.mat(() => s.m.ga(12000)), "går, kväll");
    assert.ok(s.m.kostar() >= 0);
    if (start === 0) {
      const byten = await s.mat(() => s.m.dorrar(20));
      jamn(byten, "rumsbyten");
      assert.equal(byten.svar, 20);
      assert.ok(s.g.logg.byten.length >= 20);
    }
  });
}

test("utan rutt är gången ett fel, inte ett tyst godkänt moment", async () => {
  const s = oppna({ rum: 2 }, 0);
  s.m.rutt = [];
  await assert.rejects(s.mat(() => s.m.gaIn(3000)), /ingen rutt/);
});

test("en tom inspelning ger noll, så att momentet blir en brist", () => {
  for (const film of [[], [{ t: 1, bilder: [[70, 0]], arbete: 1 }]]) {
    const { medel, samst } = globalThis.__rakna(film);
    assert.deepEqual([medel, samst], [0, 0]);
  }
});
