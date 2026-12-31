// ============================================================================
// Det Havshoppet lånar av Gruvan (#966): figuren utan verktyg, hoppets tid och höjd,
// egna lagringsnycklar och helskärmsramen som går att avsluta utan att sidan byts.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk } from "./helpers/tre-rig.js";
import { HOJD, HOPP_HOJD, HOPP_TID, byggFigur } from "../src/tre/figur.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { skapaSkarpa } from "../src/tre/skarpa.js";
import { skapaVakt } from "../src/tre/vakt.js";
import { skapaVal } from "../src/tre/val.js";
import * as aventyr from "../src/adventure/val.js";
import { skapaHelskarmsram } from "../src/helskarmsram.js";

const MARK = 0.1; // fötterna när figuren står still
const DT = 0.01;
let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => { rig = await skapaRigg(); duk(rig.doc); });
afterEach(() => rig.stada());

const lagret = () => {
  const m = new Map();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const steg = (figur) => { figur.stega({ x: 0, z: 0 }, 0, { x: -5, z: 0 }, DT); return figur.kropp.position.y - MARK; };

/** Hoppa och mät: högsta höjden och hur länge figuren är i luften (sekunder). */
function mat(o, lugnt = false) {
  const figur = byggFigur(T, { bilder: bilder(), lugnt });
  figur.hoppa(o);
  let topp = 0, rutor = 0;
  for (let h = steg(figur); h > 0; h = steg(figur)) { topp = Math.max(topp, h); rutor++; }
  return { topp, tid: rutor * DT };
}
const nara = (a, b, d, vad) => assert.ok(Math.abs(a - b) <= d, `${vad}: ${a} ≈ ${b}`);

test("hoppa: Gruvans tid och höjd som standard, och valfria för andra spel", () => {
  for (const [o, tid, hojd] of [[undefined, HOPP_TID, HOPP_HOJD], [{ tid: 0.8 }, 0.8, HOPP_HOJD], [{ hojd: HOJD }, HOPP_TID, HOJD], [{ tid: 0.6, hojd: 2 }, 0.6, 2]]) {
    const m = mat(o);
    nara(m.tid, tid, 0.021, "tid");
    nara(m.topp, hojd, hojd * 0.01, "höjd");
    nara(mat(o, true).topp, hojd / 3, hojd * 0.01, "reducerad rörelse");
  }
});

test("hoppa: ett nytt hopp i luften ändrar inte det pågående, och nästa hopp är standard igen", () => {
  const figur = byggFigur(T, { bilder: bilder(), lugnt: false });
  const topp = (n) => { let h = 0; for (let i = 0; i < n; i++) h = Math.max(h, steg(figur)); return h; };
  figur.hoppa({ tid: 0.6, hojd: 2 });
  topp(5);
  figur.hoppa({ tid: 5, hojd: 9 });
  nara(topp(70), 2, 0.02, "första hoppet");
  assert.equal(steg(figur), 0);
  figur.hoppa();
  nara(topp(70), HOPP_HOJD, 0.02, "standard");
});

test("figuren utan verktyg: samma bild med handsaken hela tiden, också nära något, i sving och i hopp", () => {
  const figur = byggFigur(T, { bilder: { ...bilder(), verktyg: null, handsak: null }, lugnt: false });
  let meshar = 0;
  figur.kropp.traverse((o) => { if (o.isMesh) meshar++; });
  assert.equal(meshar, 2, "bara fram och bak");
  assert.equal(figur.verktyg, null);
  for (const gor of [() => {}, () => figur.satNara(true), () => figur.svinga(), () => figur.hoppa(), () => figur.satNara(false)]) {
    gor();
    for (let i = 0; i < 60; i++) { steg(figur); assert.deepEqual([figur.sidor.bak.visible, figur.sidor.fram.visible], [true, false]); }
  }
});

test("två spel skriver inte över varandras val, och Gruvans nycklar är som förut", () => {
  rig.fonster.localStorage = lagret();
  rig.fonster.sessionStorage = lagret();
  assert.deepEqual([aventyr.VAL_NYCKEL, aventyr.LANGSAM_NYCKEL, aventyr.NIVA_NYCKEL], ["pp:aventyr:val", "pp:aventyr:langsam", "pp:aventyr:niva"]);
  const hopp = skapaVal({ valNyckel: "pp:hopp:val", langsamNyckel: "pp:hopp:langsam" });

  // Ett val som Gruvan sparade före flytten gäller fortfarande, och bara där.
  rig.fonster.localStorage.m.set("pp:aventyr:val", "2d");
  assert.deepEqual([aventyr.vill2d(), hopp.vill2d()], [true, false]);
  aventyr.valj3d();
  hopp.valj2d();
  assert.deepEqual([aventyr.vill2d(), hopp.vill2d()], [false, true]);
  assert.deepEqual([...rig.fonster.localStorage.m], [["pp:aventyr:val", "3d"], ["pp:hopp:val", "2d"]]);
  hopp.valj3d();

  // Vakten i det ena spelet: sänkt nivå och långsam dator sparas bara på dess nycklar.
  let reserv = 0, nu = 0;
  const vakt = skapaVakt({
    canvas: rig.doc.createElement("canvas"), niva: 1, satNiva() {}, tillReserv: () => reserv++,
    skarpa: skapaSkarpa({ nyckel: "pp:hopp:skarpa" }), satSkarpa() {},
    nivaNyckel: "pp:hopp:niva", langsamNyckel: "pp:hopp:langsam",
  });
  while (!reserv && nu < 60000) vakt.bildruta((nu += 100));
  vakt.stada();
  assert.equal(reserv, 1);
  assert.deepEqual([...rig.fonster.sessionStorage.m], [["pp:hopp:niva", "0"], ["pp:hopp:langsam", "1"]]);
  assert.deepEqual([aventyr.vill2d(), hopp.vill2d()], [false, true]);
});

test("ramen: stada tar bort lyssnarna när spelet stängs på samma sida, och får anropas igen vid sidbyte", () => {
  Object.assign(rig.doc, { fullscreenEnabled: true });
  rig.doc.documentElement ||= rig.doc.createElement("html");
  rig.doc.documentElement.requestFullscreen = () => {};
  const antal = () => rig.lyssnare(rig.fonster) + rig.lyssnare(rig.doc);
  const fore = antal();
  const ram = skapaHelskarmsram(rig.doc.createElement("div"));
  assert.ok(antal() > fore);
  ram.stada();
  assert.equal(antal(), fore);
  ram.stada();
});
