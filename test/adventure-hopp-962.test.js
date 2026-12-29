// ============================================================================
// Hoppa i 3D-Gruvan (#962): bågen för sig, sedan hela kedjan tangent/tap → motor → scen.
// Mellanslag och tap hoppar bara när inget är inom räckhåll, E och Enter aldrig. Hoppet är bara
// i höjdled på bilden. Skymningen i hoppets topp: adventure-tre-skymning.test.js.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { THEMES } from "../src/adventure/themes/index.js";
import { WORLD } from "../src/adventure/themes/gruvan-map.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { BREDD, HOJD, HOPP_HOJD, HOPP_HOJD_LUGN, HOPP_TID, hoppBage } from "../src/adventure/tre/figur.js";
import { LUFT } from "../src/adventure/tre/figur-bild.js";
import { BILD_BREDD } from "../src/tre/avatar-bild.js";
import { tillVarld } from "../src/adventure/tre/skala.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";

const { gruvan } = THEMES;
const MARK = 0.1; // fötterna när figuren står still
const LANG = 2300; // px: kristallerna långt bort, i slutkammaren
const nara = (a, b, d = 1e-6, vad = "") => assert.ok(Math.abs(a - b) <= d, `${vad} ${a} ≈ ${b}`);

let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => { rig = await skapaRigg(); duk(rig.doc); });
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

/** Gruvan från start. kristallX = var alla kristallerna står. */
function starta({ kristallX = LANG, kristallY = WORLD.h / 2 } = {}) {
  let scen;
  const theme = Object.create(gruvan, { stationsAt: { value: Array.from({ length: 10 }, () => ({ x: kristallX / WORLD.w, y: kristallY / WORLD.h })) } });
  rig.starta({ theme, createScene: (o) => (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), ...o })) });
  rig.tryckStarta();
  rig.ruta(2);
  const { figur } = scen.tre;
  return Object.assign(scen, {
    y: () => figur.kropp.position.y,
    plats: () => { const { x, y } = tillVarld(figur.kropp.position); return { x, y }; },
    prompt: () => !scen.stage.querySelector(".adv-prompt").hidden,
  });
}
/** Höjden över marken i varje bildruta, n rutor. */
const hojder = (scen, n) => Array.from({ length: n }, () => { rig.ruta(); return scen.y() - MARK; });
const tap = (scen) => {
  rig.pek(scen.stage, "pointerdown", 300, 300);
  rig.pek(rig.fonster, "pointerup", 302, 301);
};
const RUTOR = Math.ceil((HOPP_TID * 1000) / 40); // en bildruta i riggen är 40 ms

test("bågen: en halv figurhöjd, en halv sekund, mjuk och lika upp som ner", () => {
  assert.equal(HOPP_TID, 0.5);
  assert.equal(HOPP_HOJD, HOJD / 2);
  assert.deepEqual([hoppBage(0), hoppBage(HOPP_TID), hoppBage(9)], [0, 0, 0]);
  assert.equal(hoppBage(HOPP_TID / 2), 1);
  for (let t = 0; t < HOPP_TID; t += 0.01) {
    nara(hoppBage(t), hoppBage(HOPP_TID - t));
    assert.ok(Math.abs(hoppBage(t + 0.01) - hoppBage(t)) < 0.09);
  }
});

test("mellanslag och tap på öppen yta: lyfter och landar på samma höjd, plats, riktning och kamera orörda", () => {
  const scen = starta();
  const { kamera, styrning } = scen.tre;
  for (const hoppa of [() => rig.tangent(" "), () => tap(scen)]) {
    const p = scen.plats(), kam = kamera.position.toArray(), sikte = scen.getAimOrigin(), hall = styrning.riktning;
    assert.equal(scen.prompt(), false);
    hoppa();
    let topp = 0;
    for (let i = 0; i < RUTOR; i++) {
      rig.ruta();
      topp = Math.max(topp, scen.y() - MARK);
      assert.deepEqual(scen.plats(), p);
      assert.deepEqual(kamera.position.toArray(), kam);
      assert.deepEqual(scen.getAimOrigin(), sikte, "fingrets riktning rycker inte");
    }
    assert.ok(topp > HOPP_HOJD * 0.95 && topp <= HOPP_HOJD, `${topp}`);
    assert.equal(scen.y(), MARK);
    assert.equal(styrning.riktning, hall);
    assert.equal(rig.los, null, "ingen fråga");
  }
});

test("E och Enter hoppar aldrig", () => {
  const scen = starta();
  for (const key of ["e", "E", "Enter"]) {
    rig.tangent(key);
    assert.ok(hojder(scen, RUTOR).every((h) => h === 0), key);
  }
});

test("inget dubbelhopp, och en hållen tangent hoppar en gång utan att skrolla sidan", () => {
  const scen = starta();
  rig.tangent(" ");
  const enkel = hojder(scen, RUTOR);
  rig.tangent(" ");
  const dubbel = Array.from({ length: RUTOR }, () => { rig.ruta(); const h = scen.y() - MARK; if (h) rig.tangent(" "); return h; });
  assert.deepEqual(dubbel, enkel);

  const tryck = (repeat) => { const e = new Handelse("keydown", { key: " ", repeat }); rig.fonster.dispatchEvent(e); return e.defaultPrevented; };
  assert.equal(tryck(false), true);
  hojder(scen, RUTOR);
  for (let i = 0; i < 20; i++) {
    assert.equal(tryck(true), true);
    rig.ruta();
    assert.equal(scen.y(), MARK);
  }
});

test("hoppa i gången: samma väg som utan hopp, och inga ryck mot studsen", () => {
  const ga = (hopp) => {
    const scen = starta();
    rig.tangent("ArrowUp"); rig.tangent("ArrowRight");
    const vag = [], h = [];
    for (let i = 0; i < 30; i++) {
      if (hopp && i % 15 === 2) rig.tangent(" ");
      rig.ruta();
      if (i === 5) rig.tangent("ArrowRight", "keyup");
      vag.push(scen.plats()); h.push(scen.y() - MARK);
    }
    rig.spel.destroy();
    return { vag, h };
  };
  const med = ga(true), utan = ga(false);
  assert.deepEqual(med.vag, utan.vag);
  assert.ok(Math.max(...med.h) > HOPP_HOJD * 0.95 && Math.max(...utan.h) < 0.08);
  const brantast = 0.04 * (4 * HOPP_HOJD) / HOPP_TID; // bågens lutning vid avstampet
  med.h.reduce((a, b) => { assert.ok(Math.abs(b - a) <= brantast + 1e-6, `${a} → ${b}`); return b; });
});

test("hoppa mot en vägg: figuren stannar där den gör utan hopp", () => {
  const ga = (hopp) => {
    const scen = starta();
    rig.tangent("ArrowRight"); rig.ruta(16); rig.tangent("ArrowRight", "keyup");
    rig.tangent("ArrowUp");
    for (let i = 0; i < 150; i++) { if (hopp && i % 13 === 0) rig.tangent(" "); rig.ruta(); assert.equal(scen.blockedAt(scen.plats().x, scen.plats().y), false); }
    const p = scen.plats();
    rig.spel.destroy();
    return p;
  };
  assert.deepEqual(ga(true), ga(false));
});

test("vid en kristall öppnar mellanslag och tap frågan och hoppar inte; texten och hoppet är aldrig oense", async () => {
  // Kristallen rakt fram: gå mot den med ett hopp i taget, och tryck i varje möjligt läge.
  const start = starta().plats();
  rig.spel.destroy();
  for (const tryck of [() => rig.tangent(" "), tap]) {
    const scen = starta({ kristallX: start.x + 130, kristallY: start.y });
    rig.tangent("ArrowUp");
    let fragor = 0;
    for (let i = 0; i < 40 && !fragor; i++) {
      rig.ruta();
      const text = scen.prompt(), luft = scen.y() > MARK + 0.08;
      tryck(scen);
      assert.equal(!!rig.los, text, "frågan öppnas precis när texten syns");
      if (rig.los) {
        fragor++;
        const h = hojder(scen, RUTOR + 1);
        if (!luft) assert.ok(h.every((v) => v <= 0));
        assert.equal(h.at(-1), 0, "landar medan frågan är öppen");
        rig.tangent(" ");
        assert.equal(hojder(scen, 2).at(-1), 0, "inget hopp bakom frågan");
        await rig.svara({ correct: true });
        rig.ruta();
        assert.equal(scen.y(), MARK);
      }
    }
    assert.equal(fragor, 1);
    rig.spel.destroy();
  }
});

test("håll mellanslag och gå fram till kristallen: frågan öppnas inte av sig själv", () => {
  const start = starta().plats();
  rig.spel.destroy();
  const scen = starta({ kristallX: start.x + 130, kristallY: start.y });
  rig.tangent(" ");
  rig.tangent("ArrowUp");
  for (let i = 0; i < 40; i++) { rig.fonster.dispatchEvent(new Handelse("keydown", { key: " ", repeat: true })); rig.ruta(); }
  assert.equal(scen.prompt(), true);
  assert.equal(rig.los, null);
});

test("byte till vanliga kartan mitt i hoppet: samma plats, och mellanslag gör inget mer där", () => {
  const scen = starta();
  rig.tangent(" "); rig.ruta(5);
  assert.ok(scen.y() > MARK + 0.5);
  const p = scen.plats();
  rig.spel.bytTill2d();
  const figur = () => { const s = rig.mount.querySelector(".adventure-player").style; return { x: parseFloat(s.left), y: parseFloat(s.top) }; };
  const fore = figur();
  nara(fore.x, p.x); nara(fore.y, p.y);
  rig.tangent(" "); rig.ruta(5);
  assert.deepEqual(figur(), fore);
  const e = new Handelse("keydown", { key: " ", repeat: true });
  rig.fonster.dispatchEvent(e);
  assert.ok(!e.defaultPrevented, "hållen tangent i 2D är som förut");
});

test("omspel och stängning mitt i hoppet: nästa runda börjar på marken", () => {
  starta();
  rig.tangent(" "); rig.ruta(5);
  rig.spel.destroy();
  assert.equal(rig.vantandeRutor(), 0);
  assert.equal(starta().y(), MARK);
});

test("skuggan ligger kvar på marken, mindre och ljusare i luften, utan nytt material eller nya ritanrop", () => {
  const scen = starta();
  const { skugga, grupp } = scen.tre.figur;
  const antal = () => { let n = 0; grupp.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const fore = { y: skugga.position.y, s: skugga.scale.x, o: skugga.material.opacity, v: skugga.material.version, n: antal() };
  rig.tangent(" "); rig.ruta(6);
  assert.equal(skugga.position.y, fore.y);
  assert.ok(skugga.scale.x < fore.s * 0.75 && skugga.scale.x > 0.4);
  assert.ok(skugga.material.opacity < fore.o * 0.7 && skugga.material.opacity > 0.1);
  assert.deepEqual([skugga.material.version, antal()], [fore.v, fore.n]);
  rig.ruta(RUTOR);
  assert.deepEqual([skugga.scale.x, skugga.material.opacity], [fore.s, fore.o]);
});

test("bildens överkant (hög hatt) ryms i rutan i hoppets topp, i gång och i alla format", () => {
  const luft = (LUFT * BREDD) / BILD_BREDD;
  const scen = starta();
  for (const [w, h] of [[840, 600], [360, 420], [740, 300], [1920, 1080]]) {
    scen.stage.clientWidth = w; scen.stage.clientHeight = h;
    scen.begin();
    rig.tangent("ArrowUp"); rig.ruta(8);
    rig.tangent(" "); rig.ruta(6);
    const { figur, kamera } = scen.tre;
    assert.ok(scen.y() - MARK > HOPP_HOJD * 0.9);
    scen.tre.scen.updateMatrixWorld(true);
    kamera.updateMatrixWorld();
    const v = figur.kropp.localToWorld(new T.Vector3(0, HOJD + luft, 0)).project(kamera);
    assert.ok(v.y < 0.75, `${w}×${h}: ${v.y}`); // 1 = rutans överkant
    rig.tangent("ArrowUp", "keyup"); rig.ruta(RUTOR);
  }
});

test("prefers-reduced-motion: ett lågt och långsamt hopp", () => {
  rig.fonster.matchMedia = () => ({ matches: true });
  const scen = starta();
  rig.tangent(" ");
  const h = hojder(scen, RUTOR);
  assert.ok(Math.max(...h) <= HOPP_HOJD_LUGN && Math.max(...h) > HOPP_HOJD_LUGN * 0.9);
  assert.ok(HOPP_HOJD_LUGN < HOJD / 5);
  assert.equal(h.at(-1), 0);
});

test("äventyren i 2D har inget hopp, och bara 3D:s startskärm nämner det", () => {
  for (const tema of Object.values(THEMES)) {
    rig.starta({ theme: tema });
    assert.doesNotMatch(rig.mount.querySelector(".hint").innerHTML + rig.mount.children[0].innerHTML, /hoppar/, tema.id);
    rig.spel.destroy();
  }
  rig.starta({ theme: gruvan, createScene: (o) => skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), ...o }) });
  assert.match(rig.mount.children[0].innerHTML, /<b>hoppar<\/b> du med <b>mellanslag<\/b>/);
});
