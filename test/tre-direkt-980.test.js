// ============================================================================
// Direkt till full skärpa (#980): en stark dator är skarp inom två sekunder och fastnar inte, en svag går
// exakt samma väg som förut. Facit för den svaga är skärpan före ändringen (fixtures/skarpa-fore-980.js).
// Datorn och grafikkortet är påhittade. Samma fall på riktiga kort: docs/qa-skarpa/skript/fall.mjs.
// ============================================================================

import { test, before } from "node:test";
import assert from "node:assert/strict";
import { NYCKEL, dator, lagret, minne, nyFlik, ojamnDator, omgang, stark, vidVarjeTest } from "./helpers/skarpa-rig.js";
import { bilder, renderare } from "./helpers/tre-rig.js";
import { skapaSkarpa as gamlaSkarpan } from "./fixtures/skarpa-fore-980.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { BIOM } from "../src/hopp/biom/index.js";
import { skapaTreScen as skapaHopp } from "../src/hopp/hopp-scen-tre.js";
import { skapaTreScen as skapaGruvan } from "../src/adventure/tre/scen-tre.js";
import { satDuk } from "../src/tre/duk.js";
import { skapaKostnad } from "../src/tre/kostnad.js";
import { ytfaktor } from "../src/tre/niva.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

let T;
before(async () => { T = await laddaThree(); });
vidVarjeTest();

const FULLHD = [1656, 953], GRUND = ytfaktor(1, 1, ...FULLHD);
const snabbt = (punkter) => 0.3 + (0.7 * punkter) / 1e6; // ms, ungefär som ett eget grafikkort
const spelat = (o) => ({ faktor: o.faktor, logg: o.logg, handelser: o.handelser });

/** Samma dator i en ny flik med skärpan före ändringen och med den nya. */
function bada(datorn, { s = 120, kort, ...o } = {}) {
  return [{ skarpan: gamlaSkarpan }, { kort }].map((val) => {
    nyFlik();
    const g = omgang({ yta: FULLHD, ...o, ...val }).spela(s, datorn());
    g.slut();
    return g;
  });
}

// --- Den starka datorn ------------------------------------------------------------------------

test("en stark dator når skärmens egen täthet inom två sekunder, i alla storlekar, tätheter och takter", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080]]) for (const dpr of [1, 1.25, 1.5]) for (const hz of [60, 75, 120, 144, 165, 240]) {
    nyFlik();
    const yta = [w / dpr - 264, h / dpr], namn = `${w}×${h}, täthet ${dpr}, ${hz} Hz`;
    const o = omgang({ yta, dpr, kort: snabbt });
    assert.equal(o.faktor, ytfaktor(1, dpr, ...yta), `${namn}: börjar som förut`);
    o.spela(30, stark(hz));
    assert.equal(o.faktor, dpr, namn);
    assert.ok(o.logg[0][0] < 2000, `${namn}: ${o.logg[0][0]} ms`);
    assert.deepEqual([o.logg.length, o.sankningar, minne().last], [1, 0, false], namn);
    o.slut();
  }
});

test("de sex fallen: full skärpa inom några sekunder", () => {
  const d = stark(60), full = (o, namn, ms = 2000) => {
    const [nar] = o.logg.find(([, f]) => f === 1) ?? [Infinity];
    assert.ok(nar - (o.fran ?? 0) < ms, `${namn}: ${nar}`);
    assert.equal(o.faktor, 1, namn);
  };
  const ny = (mer) => { nyFlik(); return omgang({ yta: FULLHD, kort: snabbt, ...mer }); };
  full(ny().spela(10, d), "ny flik");

  let o = ny();
  o.spela(1.5, d);
  o.ruta(8000, true); // fliken göms mitt i försöket
  o.spela(10, d);
  full(o, "dold");

  o = ny().spela(1.5, d);
  o.lamna();
  o = omgang({ yta: FULLHD, kort: snabbt }).spela(10, d);
  full(o, "omladdad mitt i försöket");

  o = ny();
  const slump = rng(5);
  while (o.nu < 10000) o.ruta(1000 / (120 + 45 * slump()));
  full(o, "120–165 Hz");

  o = ny();
  for (let i = 0; i < 8; i++) { o.spela(1.7, d); o.nyYta([FULLHD[0] - 10 * i, FULLHD[1]]); }
  o.logg.length = 0;
  o.fran = o.nu;
  o.spela(10, d);
  assert.equal(o.faktor, 1, "många storlekar");

  o = ny().spela(0.4, d);
  o.ruta(300);
  o.spela(10, d);
  full(o, "ett hack i starten");
});

test("två hack i ett försök låser inte: snart full skärpa igen", () => {
  const d = stark(60), o = omgang({ yta: FULLHD, kort: snabbt }).spela(1.2, d);
  assert.equal(o.faktor, 1);
  o.spela(2, 10);
  assert.equal(o.faktor, GRUND, "tillbaka");
  o.spela(8, d);
  assert.deepEqual([o.faktor, minne().last], [1, false]);
  o.slut();
});

test("en flik som är låst sedan förut låses upp när mätningen visar god marginal", () => {
  lagret.set(NYCKEL, JSON.stringify({ punkter: 0, takt: 60, last: true }));
  const utan = omgang({ yta: FULLHD }).spela(60, stark(60));
  assert.equal(utan.faktor, GRUND, "utan mätning: låst som förut");
  utan.slut();
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(10, stark(60));
  assert.deepEqual([o.faktor, minne().last], [1, false]);
  assert.ok(o.logg[0][0] < 2000);
  o.slut();
});

test("en låst dator som bara räcker till några steg kommer också loss, och pendlar inte", () => {
  const kort = (p) => 4 + (2.6 * p) / 1e6; // full skärpa 8,1 ms: för dyrt för att gå direkt
  const d = (p) => (p > 1.45e6 ? 25 : 1000 / 60);
  lagret.set(NYCKEL, JSON.stringify({ punkter: 0, takt: 60, last: true }));
  const o = omgang({ yta: FULLHD, kort }).spela(1800, d);
  assert.ok(o.faktor > 0.9 && o.faktor < 1, String(o.faktor));
  assert.ok(o.logg.length <= 12, JSON.stringify(o.logg));
  o.slut();
});

test("omladdning och krasch är olika saker: efter en krasch mitt i ett försök höjs inget mer i fliken", () => {
  for (const kort of [snabbt, null]) {
    nyFlik();
    let o = omgang({ yta: FULLHD, kort });
    while (!o.hojningar) o.ruta(1000 / 60);
    assert.equal(minne().krasch, true, "så länge försöket pågår");
    // Kraschen: inget pagehide, inget stada().
    o = omgang({ yta: FULLHD, kort }).spela(120, stark(60));
    assert.deepEqual([o.faktor, o.hojningar, o.matningar.length], [GRUND, 0, 0]);
    o.slut();

    nyFlik();
    o = omgang({ yta: FULLHD, kort });
    while (!o.hojningar) o.ruta(1000 / 60);
    o.lamna();
    assert.equal(minne().krasch, undefined);
    assert.equal(omgang({ yta: FULLHD, kort }).spela(30, stark(60)).faktor, 1, "omladdad");
  }
});

test("tappad WebGL på en höjd bild: inget höjs mer i fliken, inte ens direkt", () => {
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(10, stark(60));
  o.tappa();
  o.slut();
  const igen = omgang({ yta: FULLHD, kort: snabbt }).spela(60, stark(60));
  assert.deepEqual([igen.faktor, igen.matningar.length], [GRUND, 0]);
});

test("en skärm mellan 120 och 165 Hz når full skärpa också med bara stegen", () => {
  const slump = rng(5), o = omgang({ yta: FULLHD });
  while (o.nu < 30000) o.ruta(1000 / (120 + 45 * slump()));
  assert.deepEqual([o.faktor, o.sankningar], [1, 0]);
});

// --- Den svaga datorn --------------------------------------------------------------------------

test("12, 20, 27, 30 och 45 bilder/s vid dagens start: samma väg som förut på millisekunden, och inget mäts", () => {
  for (const yta of [FULLHD, [1102, 768]]) for (const fps of [12, 20, 27, 30, 45]) for (const jamn of [true, false]) for (const del of [0.2, 0.9]) {
    const start = yta[0] * yta[1] * ytfaktor(1, 1, ...yta) ** 2;
    const ms = (p) => (1000 / fps) * (1 - del + (del * p) / start); // del = så mycket av tiden beror på bildpunkterna
    // Kortet svarar till och med "snabbt": det får inte spela någon roll.
    const [fore, efter] = bada(() => (jamn ? ms : ojamnDator(60, ms)), { yta, kort: snabbt });
    const namn = `${yta}, ${fps} bilder/s, jämn ${jamn}, del ${del}`;
    assert.deepEqual(spelat(efter), spelat(fore), namn);
    assert.equal(efter.matningar.length, 0, namn);
  }
});

test("60 bilder/s på grunden men inte mer: samma nivå och skärpa som förut, och få mätningar", () => {
  for (const hz of [60, 120]) for (let perMiljon = 8; perMiljon < 40; perMiljon += 2) {
    const kostar = (p) => 1 + (perMiljon * p) / 1e6;
    const [fore, efter] = bada(() => dator({ hz, fast: 1, perMiljon }), { s: 300, kort: kostar });
    const namn = `${hz} Hz, ${perMiljon} ms per miljon`;
    assert.deepEqual([efter.faktor, efter.handelser], [fore.faktor, fore.handelser], namn);
    assert.ok(efter.hojningar <= fore.hojningar && efter.matningar.length <= 8, `${namn}: ${efter.matningar}`);
  }
});

test("mätningen saknas, är för grov eller orimlig: bara stegen, som förut", () => {
  for (const svar of [NaN, undefined, Infinity]) {
    const [fore, efter] = bada(() => stark(60), { kort: () => svar });
    assert.deepEqual(spelat(efter), spelat(fore), String(svar));
  }
});

// --- Kortet är snabbt i mätningen men inte i spelet -----------------------------------------------

test("för tungt trots mätningen: tillbaka inom två sekunder, och högst några försök på en timme", () => {
  // 60 bilder/s på grunden, 20 på full skärpa. Kortet säger att det går bra.
  const d = (p) => (p > 1.2e6 ? 50 : 1000 / 60);
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(3600, d);
  const forsok = o.logg.filter(([, f]) => f === 1);
  assert.ok(forsok.length >= 1 && forsok.length <= 6, JSON.stringify(o.logg));
  for (const [t, f] of o.logg) if (f === 1) {
    const ner = o.logg.find(([u]) => u > t);
    assert.ok(ner[0] - t < 2000, `${ner[0] - t} ms`);
  }
  assert.ok(o.faktor > GRUND && o.faktor < 1, "stegen hittar en skärpa som håller");
  assert.deepEqual(o.handelser, []);
  o.slut();
  // Nästa omgång i fliken börjar inte om från början med försöken.
  const igen = omgang({ yta: FULLHD, kort: snabbt }).spela(300, d);
  assert.ok(igen.hojningar <= 1, JSON.stringify(igen.logg));
});

test("datorn blir varm eller går över på batteri: ner till något som håller, och ingen pendling", () => {
  let varm = false;
  const d = (p) => (varm && p > 1.2e6 ? 1000 / 30 : 1000 / 60);
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(60, d);
  assert.equal(o.faktor, 1);
  varm = true;
  o.logg.length = 0;
  o.spela(1800, d);
  assert.ok(o.logg[0][0] - 60000 < 4500 && o.logg[0][1] < 1, JSON.stringify(o.logg[0]));
  assert.ok(o.logg.length <= 12, JSON.stringify(o.logg));
  assert.deepEqual(o.handelser, []);
  // Sval igen: full skärpa kommer tillbaka.
  varm = false;
  o.spela(6000, d);
  assert.equal(o.faktor, 1);
});

// --- Mätningen --------------------------------------------------------------------------------------

test("kostnaden: väntar på kortet efter varje bild, och räknar inte den första i en ny storlek", () => {
  const forr = performance.now;
  let nu = 0, vantar = 0, faktor = 0.5;
  performance.now = () => nu;
  try {
    const kostar = skapaKostnad({
      gl: () => ({ readPixels() { nu += vantar; vantar = 0; } }),
      faktor: () => faktor,
      stall(f) { faktor = f; vantar += 40; }, // minnet
      rita() { vantar += 8 * faktor; }, // ritanropet återvänder direkt, arbetet görs sedan
    });
    vantar = 30; // det som redan var på väg
    assert.equal(kostar(0.5), 4);
    assert.equal(kostar(1), 8);
    assert.equal(faktor, 1);
    assert.ok(Number.isNaN(skapaKostnad({ gl: () => ({ readPixels() {} }), faktor: () => 1, stall() {}, rita() {} })(1)), "klockan står still");
    assert.ok(Number.isNaN(skapaKostnad({ gl() { throw new Error("nej"); }, faktor: () => 1, stall() {}, rita() {} })(1)));
  } finally {
    performance.now = forr;
  }
});

test("förstorad skärm: duken blir ett helt antal bildpunkter, lika många som den tar på skärmen", () => {
  const forr = window.devicePixelRatio;
  try {
    for (const [css, dpr, hela] of [[635, 1.5, 953], [763, 1.25, 954], [829, 1.25, 1037], [1016, 1.5, 1524], [953, 1, 953], [871, 1.1, 959]]) {
      window.devicePixelRatio = dpr;
      const canvas = { style: {} };
      let punkter;
      satDuk({ setDrawingBufferSize: (b, h, f) => { punkter = [b, h].map((v) => Math.floor(v * f)); } }, canvas, css, css, dpr);
      assert.deepEqual(punkter, [hela, hela], `${css} × ${dpr}`);
      assert.ok(Math.abs((parseFloat(canvas.style.width) || css) * dpr - hela) < 0.02, `${css} × ${dpr}: ${canvas.style.width}`);
    }
  } finally {
    window.devicePixelRatio = forr;
  }
});

/** En renderare med ett kort som hinner klart direkt. Duken töms när storleken sätts. */
function provduk() {
  const r = { bilder: 0, slappt: 0, tom: false };
  const grund = renderare(r);
  return Object.assign(r, { renderare: () => ({
    ...grund,
    getContext: () => ({ readPixels() { for (const s = performance.now(); performance.now() - s < 0.01;); } }),
    setDrawingBufferSize(...a) { grund.setDrawingBufferSize(...a); r.tom = true; },
    render(...a) { grund.render(...a); r.tom = false; },
  }) });
}

test("Havshoppet och Gruvan: full skärpa inom två sekunder, och duken är aldrig tom", () => {
  const r = provduk();
  const scen = skapaHopp({ T, bilder: bilder(), biomen: BIOM, skapaRenderare: r.renderare });
  scen.storlek({ bredd: 1656, hojd: 953, topp: 120 });
  scen.start({ biom: 0, flagga: false });
  scen.nyFraga({ antal: 4, biom: 0, varv: 1 });
  for (let i = 1; i <= 120; i++) { scen.ruta(1 / 60, (i * 1000) / 60); assert.equal(r.tom, false); }
  assert.deepEqual([r.faktor, r.yta], [1, [1656, 953]]);
  scen.stada();

  const g = provduk();
  const world = { start: { x: 100, y: 100 }, stations: [], goal: { x: 200, y: 200 }, blockedAt: () => false };
  const gruvan = skapaGruvan({ T, bilder: bilder(), world, progressIcon: "", goal: 10, skapaRenderare: g.renderare });
  Object.defineProperties(gruvan.stage, { clientWidth: { value: 1656 }, clientHeight: { value: 953 } });
  gruvan.bevaka(() => assert.fail("2D"));
  gruvan.begin();
  for (let i = 1; i <= 120; i++) { gruvan.frame(world.start, 1 / 60, { nu: (i * 1000) / 60 }); assert.equal(g.tom, false); }
  assert.deepEqual([g.faktor, g.yta], [1, [1656, 953]]);
  gruvan.teardown();
});
