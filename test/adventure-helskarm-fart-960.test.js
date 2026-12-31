// ============================================================================
// Farten i helskärm (#960): stora ytor BÖRJAR med lika många bildpunkter som den vanliga
// spelytan, och nivåvakten börjar om när storleken ändras. Scenen, vakten och three är de
// riktiga; renderaren räknar bara.
//
// ÄNDRAT I #976: förut var 840 × 600 ett tak som aldrig passerades, och då blev bilden suddig även på
// en dator som orkar mer. Nu är det grunden: där börjar varje ny flik, dit går en dator tillbaka
// som inte håller farten, och först därifrån sänks nivån. Höjningen testas i tre-skarpa-976.test.js.
// Allt om ytfaktor() och om vakten gäller som förut: gränserna, omstarten vid byte av storlek och
// vägen till Låg och 2D. Vakten provas därför på en yta där grunden redan är full skärpa.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { NIVAER, pixelfaktor, ytfaktor } from "../src/tre/niva.js";
import { skapaSkarpa } from "../src/tre/skarpa.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { skapaVakt } from "../src/tre/vakt.js";
import { LANGSAM_NYCKEL, NIVA_NYCKEL, SKARP_NYCKEL } from "../src/adventure/val.js";

const VANLIG = 840 * 600;
const punkter = (niva, w, h, dpr = 1) => (w * ytfaktor(niva, dpr, w, h)) * (h * ytfaktor(niva, dpr, w, h));

let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  const m = new Map();
  rig.fonster.sessionStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
});
afterEach(() => rig.stada());

// --- Bildpunkterna ------------------------------------------------------------------

test("upp till den vanliga spelytan är pixelfaktorn exakt nivåns egen", () => {
  for (const [w, h] of [[840, 600], [840, 476], [700, 380], [390, 523], [360, 780], [1, 1]]) {
    for (const n of NIVAER) for (const dpr of [1, 1.5, 3]) assert.equal(ytfaktor(n.id, dpr, w, h), pixelfaktor(n.id, dpr), `${n.namn} ${w}×${h}`);
  }
});

test("grunden: i helskärm ritas lika många bildpunkter som i den vanliga ytan på samma nivå, och Låg är billigast", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1440], [3840, 2160]]) {
    for (const n of NIVAER) {
      const tak = VANLIG * pixelfaktor(n.id, 1) ** 2;
      assert.ok(Math.abs(punkter(n.id, w, h) / tak - 1) < 1e-9, `${n.namn} ${w}×${h}`);
    }
    assert.ok(punkter(0, w, h) < punkter(1, w, h) * 0.4);
  }
});

test("scenen, innan något har höjts: faktorn sänks när ytan växer, CSS-storleken är oförändrad, och allt är som förut efteråt", () => {
  const ritat = { bilder: 0, slappt: 0 };
  let andrad;
  const forr = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class { constructor(fn) { andrad = fn; } observe() {} disconnect() {} };
  try {
    const world = { start: { x: 100, y: 100 }, stations: [], goal: { x: 200, y: 200 }, blockedAt: () => false };
    const scen = skapaTreScen({
      T, bilder: bilder(), world, progressIcon: "", goal: 10,
      skapaRenderare: () => renderare(ritat),
    });
    const storlek = (w, h) => Object.defineProperties(scen.stage, { clientWidth: { configurable: true, value: w }, clientHeight: { configurable: true, value: h } });
    storlek(840, 600);
    scen.begin();
    assert.deepEqual([ritat.faktor, ...ritat.yta], [1, 840, 600]);
    storlek(1920, 1080);
    andrad();
    assert.deepEqual(ritat.yta, [1920, 1080], "bara faktorn ändras");
    assert.ok(Math.abs(ritat.faktor - 0.493) < 0.001, String(ritat.faktor));
    assert.ok(Math.abs(scen.tre.kamera.aspect - 16 / 9) < 1e-9);
    storlek(840, 600);
    andrad();
    assert.equal(ritat.faktor, 1);
    scen.teardown();
  } finally {
    globalThis.ResizeObserver = forr;
  }
});

// --- Vakten -------------------------------------------------------------------------

/** En vakt med egen klocka. spela() ger bildrutor i en viss takt, som i webbläsaren: händelser före bildrutan. */
function vaktrigg(niva = 1) {
  const r = { nu: 0, nivaer: [], reserv: 0 };
  const canvas = rig.doc.createElement("canvas");
  const skarpa = skapaSkarpa({ nyckel: SKARP_NYCKEL });
  skarpa.faktor(niva, 1, 840, 600); // den vanliga ytan på en vanlig skärm: det finns inget att höja
  r.vakt = skapaVakt({ canvas, niva, skarpa, satSkarpa: () => assert.fail("inget ska höjas"), satNiva: (n) => r.nivaer.push(n), tillReserv: () => r.reserv++, nivaNyckel: NIVA_NYCKEL, langsamNyckel: LANGSAM_NYCKEL });
  r.spela = (s, fps, vila = false) => { for (let i = 0; i < Math.round(s * fps); i++) r.vakt.bildruta((r.nu += 1000 / fps), vila); };
  r.helskarm = () => rig.doc.dispatchEvent(new Handelse("fullscreenchange"));
  r.fonster = () => rig.fonster.dispatchEvent(new Handelse("resize"));
  r.orord = () => assert.deepEqual([r.nivaer, r.reserv], [[], 0]);
  return r;
}

for (const [namn, handelse] of [["helskärm", "helskarm"], ["nytt fönstermått", "fonster"]]) {
  test(`${namn}: långsamma sekunder före och under bytet sänker inget`, () => {
    for (const niva of [1, 0]) for (const fore of [0.5, 1.3, 2, 2.9]) {
      const r = vaktrigg(niva);
      r.spela(5, 60);
      r.spela(fore, 10);
      r[handelse]();
      r.spela(1.4, 5); // själva bytet
      r.spela(20, 60);
      r.orord();
      r.vakt.stada();
    }
  });

  test(`${namn}: är det långsamt även efteråt sänks nivån, med tre hela sekunder att gå på`, () => {
    const r = vaktrigg();
    r.spela(5, 60);
    r[handelse]();
    r.spela(4.4, 10);
    r.orord();
    r.spela(1, 10);
    assert.deepEqual(r.nivaer, [0]);
    r.vakt.stada();
  });
}

test("nivån som redan sänkts gäller efter bytet: nästa steg är vanliga kartan", () => {
  const r = vaktrigg();
  r.spela(6, 10);
  assert.deepEqual(r.nivaer, [0]);
  r.helskarm();
  r.spela(6, 10);
  assert.deepEqual([r.nivaer, r.reserv], [[0], 1]);
  assert.equal(rig.fonster.sessionStorage.getItem(NIVA_NYCKEL), "0");
  r.vakt.stada();
});

test("upprepade byten stänger inte av vakten", () => {
  const r = vaktrigg();
  for (let i = 0; i < 10; i++) { r.helskarm(); r.spela(2, 10); }
  r.orord();
  r.spela(5, 10);
  assert.deepEqual(r.nivaer, [0], "efter sista helskärmsbytet mäts det igen");
  r.vakt.stada();

  for (const mellan of [0.2, 1, 3]) { // ett fönster som ändras hela tiden
    const f = vaktrigg();
    for (let s = 0; s < 20; s += mellan) { f.fonster(); f.spela(mellan, 10); }
    assert.equal(f.nivaer[0], 0, `var ${mellan}:e sekund`);
    f.vakt.stada();
  }
});

test("byte medan en fråga är öppen: mätningen börjar om först när spelet går igen", () => {
  const r = vaktrigg();
  r.spela(5, 60);
  r.spela(2, 10);
  r.helskarm();
  r.spela(10, 5, true);
  r.spela(1.4, 5);
  r.spela(10, 60);
  r.orord();
  r.vakt.stada();
});

test("stada tar bort alla lyssnare", () => {
  const antal = () => rig.lyssnare(rig.fonster) + rig.lyssnare(rig.doc);
  const fore = antal();
  const r = vaktrigg();
  assert.ok(antal() > fore);
  r.vakt.stada();
  assert.equal(antal(), fore);
});
