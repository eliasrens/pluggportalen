// ============================================================================
// Rummet i 3D (#1013): ritanropen med 40 och 60 saker, i samma rum som mäts på Intel-kortet
// (admin/qa-rum3d-matning.mjs), och att en kort hackning aldrig tar bort rummet.
// Kör: node --test test/rum3d-matning.test.js
// ============================================================================
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { ritanrop, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { lager, matRum, paketId, utanRecept } from "../admin/qa-rum3d/matrum.mjs";
import { GRUPPER, arKand, harRecept, receptFor } from "../src/rum3d/recept.js";
import { lada } from "../src/rum3d/recept/delar.js";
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

/** De platta bilderna och deras skuggfläckar syns först när bilderna är laddade (#1042). */
const bilderna = () => new Promise((r) => setImmediate(r));

async function flest(rum, o = {}) {
  const { scen } = rigg.starta({ rum: medDjur(rum), lugnt: true, ...o });
  await bilderna();
  let mest = 0, skugga = 0;
  for (let i = 0; i < 16; i++) {
    scen.ruta(0, 0);
    mest = Math.max(mest, ritanrop(T, scen.tre.scen, scen.tre.kamera));
    skugga = Math.max(skugga, skuggor(scen.tre.scen));
    scen.snurra(Math.PI / 8);
  }
  return { mest, medSkugga: mest + skugga };
}

/** Kör `prova` som om alla riktiga saker hade fått recept: de som saknar får en låda i sakens egna mått. */
async function medAllaRecept(prova) {
  const utan = Object.values(GRUPPER).flatMap((g) => Object.keys(g)).filter((id) => !harRecept(id)).map(receptFor);
  for (const r of utan) r.delar = [lada([r.yta[0], r.hojd, r.yta[1] || 0.05], "#c98a55", [0, r.hojd / 2, 0])];
  try {
    await prova();
  } finally {
    for (const r of utan) delete r.delar;
  }
}

test("40 saker och 5 djur: högst 120 ritanrop också i bilden där skuggan räknas om", async () => {
  for (const o of [{}, { litet: true }]) for (const kvall of [false, true]) {
    const rum = matRum({ antal: 40, ...o });
    assert.equal(Object.keys(rum.saker).length, 40);
    assert.ok(utanRecept(rum) >= 10, "minst tio platta bilder");
    const { mest, medSkugga } = await flest(rum, { kvall });
    assert.ok(mest > 40 && medSkugga <= 120, `${mest} ritanrop, ${medSkugga} med skuggan ${JSON.stringify({ ...o, kvall })}`);
  }
});

test("60 saker och 5 djur: högst 120 ritanrop, och högst 150 när skuggan räknas om", async () => {
  for (const litet of [false, true]) {
    const { mest, medSkugga } = await flest(matRum({ antal: 60, litet }));
    assert.ok(mest > 60 && mest <= 120 && medSkugga <= 150, `${mest} ritanrop, ${medSkugga} med skuggan, litet=${litet}`);
  }
});

test("när alla riktiga saker har recept håller samma gränser, med och utan platta bilder", async () => {
  const fore = utanRecept(matRum({ paket: false }));
  await medAllaRecept(async () => {
    for (const antal of [40, 60]) for (const litet of [false, true]) for (const paket of [true, false]) {
      const rum = matRum({ antal, litet, paket }), vad = JSON.stringify({ antal, litet, paket });
      assert.equal(Object.keys(rum.saker).length, antal, vad);
      assert.ok(paket ? utanRecept(rum) >= 10 : utanRecept(rum) === 0, `${utanRecept(rum)} platta bilder ${vad}`);
      const { mest, medSkugga } = await flest(rum);
      assert.ok(mest > antal && mest <= 120 && medSkugga <= (antal > 40 ? 150 : 120), `${mest} ritanrop, ${medSkugga} med skuggan ${vad}`);
    }
  });
  assert.equal(utanRecept(matRum({ paket: false })), fore, "recepten är som förut igen");
});

test("en påhittad sak går samma väg som en okänd sak i appen: den räknas som ägd, står kvar och ritas som ett paket", async () => {
  const { lasRum3d } = await import("../src/rum3d/rum-data.js"), { sakSvg } = await import("../src/rum3d/rum-bild.js");
  assert.ok(!arKand(paketId(0)) && !harRecept(paketId(0)));
  assert.equal(sakSvg(paketId(0)), sakSvg("sak-fran-framtiden"));
  await medAllaRecept(() => {
    const { rum: [rum], bort } = lasRum3d(lager()["studentData/elev1"]);
    assert.equal(bort.length, 0);
    assert.ok(utanRecept(rum) >= 10 && rum.saker[paketId(0)]);
  });
});

test("en möbel är ett ritanrop, en platt bild två och alla skuggfläckar tillsammans ett", async () => {
  const { scen } = rigg.starta({ antal: 0, lugnt: true });
  const antal = async () => { await bilderna(); scen.ruta(0, 0); return ritanrop(T, scen.tre.scen, scen.tre.kamera); };
  const tomt = await antal();
  scen.visaSaker({ stol: { x: 0, z: 0, r: 0 } });
  assert.equal(await antal() - tomt, 1);
  scen.visaSaker({ [paketId(0)]: { x: 0, z: 0, r: 0 } });
  assert.equal(await antal() - tomt, 2 + 1);
  scen.visaSaker({ [paketId(0)]: { x: 0, z: 0, r: 0 }, [paketId(1)]: { x: 1, z: 0, r: 1 }, [paketId(2)]: { x: 2, z: 0, r: 0 } });
  assert.equal(await antal() - tomt, 3 * 2 + 1);
  scen.visaSaker({});
  assert.equal(await antal(), tomt);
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
