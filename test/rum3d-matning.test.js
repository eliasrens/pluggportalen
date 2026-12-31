// ============================================================================
// Rummet i 3D (#1013): ritanropen med 40 och 60 saker, i samma rum som mäts på Intel-kortet
// (admin/qa-rum3d-matning.mjs), och att en kort hackning aldrig tar bort rummet.
// Kör: node --test test/rum3d-matning.test.js
// ============================================================================
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { ritanrop, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { matRum, utanRecept } from "../admin/qa-rum3d/matrum.mjs";
import { LANGSAM_NYCKEL } from "../src/rum3d/rum-ladda.js";

let rigg, T;
before(async () => { rigg = await skapaRumRigg(); T = rigg.T; });
afterEach(() => rigg.stangAlla());
after(() => rigg.stada());

/** Det som ritas en gång till, på skuggans yta, när något har flyttats. Allt räknas, som om inget låg utanför. */
function skuggor(scen) {
  let antal = 0;
  scen.traverseVisible((o) => { if (o.isMesh && o.castShadow) antal++; });
  return antal;
}

/** Djuren hör till rummet, men läggs i scenen av möbleringen (rum-mobler.js). */
const medDjur = (rum) => ({ ...rum, saker: { ...rum.saker, ...Object.fromEntries(Object.entries(rum.djur).map(([id, p]) => [`djur:${id.replaceAll("#", "~")}`, { ...p, r: 0 }])) } });

function flest(rum, o = {}) {
  const { scen } = rigg.starta({ rum: medDjur(rum), lugnt: true, ...o });
  let mest = 0, skugga = 0;
  for (let i = 0; i < 16; i++) {
    scen.ruta(0, 0);
    mest = Math.max(mest, ritanrop(T, scen.tre.scen, scen.tre.kamera));
    skugga = Math.max(skugga, skuggor(scen.tre.scen));
    scen.snurra(Math.PI / 8);
  }
  return { mest, medSkugga: mest + skugga };
}

test("40 saker och 5 djur: högst 120 ritanrop också i bilden där skuggan räknas om", () => {
  for (const o of [{}, { litet: true }]) for (const kvall of [false, true]) {
    const rum = matRum({ antal: 40, ...o });
    assert.equal(Object.keys(rum.saker).length, 40);
    assert.ok(utanRecept(rum) >= 10, "minst tio platta bilder");
    const { mest, medSkugga } = flest(rum, { kvall });
    assert.ok(mest > 40 && medSkugga <= 120, `${mest} ritanrop, ${medSkugga} med skuggan ${JSON.stringify({ ...o, kvall })}`);
  }
});

test("60 saker och 5 djur: högst 120 ritanrop, och högst 150 när skuggan räknas om", () => {
  for (const litet of [false, true]) {
    const { mest, medSkugga } = flest(matRum({ antal: 60, litet }));
    assert.ok(mest > 60 && mest <= 120 && medSkugga <= 150, `${mest} ritanrop, ${medSkugga} med skuggan, litet=${litet}`);
  }
});

test("en möbel är ett ritanrop, en platt bild två och alla skuggfläckar tillsammans ett", () => {
  const { scen } = rigg.starta({ antal: 0, lugnt: true });
  const antal = () => { scen.ruta(0, 0); return ritanrop(T, scen.tre.scen, scen.tre.kamera); };
  const tomt = antal();
  scen.visaSaker({ stol: { x: 0, z: 0, r: 0 } });
  assert.equal(antal() - tomt, 1);
  scen.visaSaker({ barstol: { x: 0, z: 0, r: 0 } });
  assert.equal(antal() - tomt, 2 + 1);
  scen.visaSaker({ barstol: { x: 0, z: 0, r: 0 }, garderob: { x: 1, z: 0, r: 1 }, cafebord: { x: 2, z: 0, r: 0 } });
  assert.equal(antal() - tomt, 3 * 2 + 1);
  scen.visaSaker({});
  assert.equal(antal(), tomt);
});

test("skuggan räknas om när saken får en ny plats, inte för varje rörelse med musen", () => {
  const { scen, ritat } = rigg.starta({ antal: 0 });
  let nu = 0;
  const visa = (x) => { scen.visaSaker({ stol: { x, z: 0, r: 0 } }); scen.visaFonster(null); scen.ruta(0.016, (nu += 16)); };
  visa(0);
  const fore = ritat.skuggor;
  for (let i = 0; i < 10; i++) visa(0);
  assert.equal(ritat.skuggor, fore);
  visa(0.5);
  assert.equal(ritat.skuggor, fore + 1);
});

test("konturen kastar ingen skugga, och kommer tillbaka när skuggan är ritad", () => {
  const { scen } = rigg.starta({ antal: 0 });
  scen.visaSaker({ stol: { x: 0, z: 0, r: 0 } });
  const { kropp } = scen.tre.saker.objekt("stol"), { geometry: geo } = kropp;
  assert.ok(geo.userData.kropp > 0 && geo.userData.kropp < geo.attributes.position.count);
  kropp.onBeforeShadow(null, kropp, null, null, geo);
  assert.equal(geo.drawRange.count, geo.userData.kropp);
  kropp.onAfterShadow(null, kropp, null, null, geo);
  assert.equal(geo.drawRange.count, Infinity);
});

// --- Vakten: rummet får bara försvinna när datorn är långsam länge.

function medVakt() {
  const lager = new Map(), reserv = [];
  rigg.rig.fonster.sessionStorage = { getItem: (n) => lager.get(n) ?? null, setItem: (n, v) => lager.set(n, v), removeItem: (n) => lager.delete(n) };
  const { scen } = rigg.starta({ fastNiva: null, tillReserv: (o) => reserv.push({ ...o, nu }) });
  let nu = 0;
  /** Kör i `sek` sekunder med `fps` bildrutor. `var_` = ms mellan rörelserna, 0 = något rör sig hela tiden. */
  function kor(sek, fps, var_ = 0) {
    let rord = nu;
    for (const slut = nu + sek * 1000; nu < slut && !reserv.length;) {
      nu += 1000 / fps;
      if (nu - rord >= var_) {
        rord = nu;
        scen.andrat();
      }
      scen.ruta(1 / fps, nu);
    }
  }
  return { scen, reserv, lager, kor, get nu() { return nu; } };
}

test("en elev som drar lite i taget på en snabb dator behåller rummet och nivån", () => {
  for (const mellan of [70, 150, 220, 450]) {
    const v = medVakt();
    v.kor(18, 60);
    v.kor(60, 60, mellan);
    assert.equal(`${v.reserv.length} ${v.scen.tre.niva} ${v.lager.get(LANGSAM_NYCKEL)}`, "0 1 undefined", `var ${mellan} ms`);
    rigg.stang(v.scen);
  }
});

test("är datorn långsam en stund går nivån ner, men rummet är kvar och får provas igen", () => {
  const v = medVakt();
  v.kor(18, 60);
  v.kor(14, 8);
  v.kor(30, 60);
  assert.equal(`${v.reserv.length} ${v.scen.tre.niva} ${v.lager.has(LANGSAM_NYCKEL)}`, "0 0 false");
});

test("är datorn långsam länge kommer reserven till slut", () => {
  const v = medVakt();
  v.kor(18, 60);
  const fran = v.nu;
  v.kor(60, 8);
  assert.equal(v.reserv.length, 1);
  assert.equal(v.reserv[0].tappad, false);
  const sek = (v.nu - fran) / 1000;
  assert.ok(sek > 18 && sek < 35, `${sek} s`);
  assert.equal(v.lager.get(LANGSAM_NYCKEL), "1");
});

test("tappar webbläsaren grafiken sägs det direkt, och datorn räknas inte som långsam", () => {
  const v = medVakt();
  v.kor(2, 60);
  v.scen.el.dispatchEvent({ type: "webglcontextlost", preventDefault() {} });
  assert.deepEqual(v.reserv.map((r) => r.tappad), [true]);
  assert.equal(v.lager.has(LANGSAM_NYCKEL), false);
});
