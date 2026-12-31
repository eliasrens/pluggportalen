// ============================================================================
// Badrummet och maten i 3D (#1015): mått på den färdiga formen, och matens fyra tuggsteg.
// Kör: node --test test/rum3d-badrum-mat.test.js   (mått och trianglar för varje sak skrivs ut)
//
// Jämför bara tal, aldrig three-objekt (#970).
// ============================================================================
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { ritanrop, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { MAT_VAROR, MAT_TUGGOR } from "../src/mat-katalog.js";
import { GRUPPER, receptFor } from "../src/rum3d/recept.js";
import { matDelar } from "../src/rum3d/recept/mat.js";
import { byggMaterial, byggSak, visaKontur } from "../src/rum3d/rum-bygg.js";
import { RUM_MATT } from "../src/rum3d/rum-tal.js";

installeraFirebaseStubbe();
installeraWebbStubbe();
const { matSteg } = await import("../src/data-room.js");

let rigg, T;
before(async () => { rigg = await skapaRumRigg(); T = rigg.T; });
after(() => rigg.stada());

const BADRUM = Object.keys(GRUPPER.badrum), MAT = Object.keys(GRUPPER.mat), STEG = [0, 1, 2, 3];
const TAL = 0.0015;

/** Måtten på formen utan konturen, mellan höjderna fran och till. */
function matt(delar, fran = -9, till = 9) {
  const geo = byggSak(T, delar), p = geo.attributes.position.array, ut = { min: [9, 9, 9], max: [-9, -9, -9], trianglar: p.length / 9 };
  for (let i = 0; i < geo.userData.kropp * 3; i += 3) {
    if (p[i + 1] < fran || p[i + 1] > till) continue;
    for (const a of [0, 1, 2]) {
      ut.min[a] = Math.min(ut.min[a], p[i + a]);
      ut.max[a] = Math.max(ut.max[a], p[i + a]);
    }
  }
  geo.dispose();
  return ut;
}

test("alla saker i badrummet och all mat har recept, med rätt sort", () => {
  const med = (ids, villkor) => ids.filter((id) => villkor(receptFor(id))).join();
  assert.equal(BADRUM.length, 8);
  assert.equal([...MAT].sort().join(), MAT_VAROR.map((v) => v.id).sort().join());
  assert.equal(med([...BADRUM, ...MAT], (r) => !r.delar?.length), "");
  assert.equal(med(BADRUM, (r) => r.sort === "matta"), "badrumsmatta");
  assert.equal(med(BADRUM, (r) => r.sitt), "toalett");
  assert.equal(med(BADRUM, (r) => r.bord), "tvattmaskin");
  assert.equal(med([...BADRUM, ...MAT], (r) => r.lyser), "");
  assert.equal(med(BADRUM, (r) => r.sort === "vagg" || r.sort === "smasak"), "");
  assert.equal(med(MAT, (r) => r.sort !== "smasak" || r.bord || r.sitt), "");
});

test("formen ryms i ytan, är så hög som receptet säger, står på golvet och är inte för tung", (t) => {
  const fel = [];
  for (const id of [...BADRUM, ...MAT]) for (const steg of receptFor(id).steg ? STEG : [0]) {
    const { yta: [b, d], hojd } = receptFor(id), { min, max, trianglar } = matt(steg ? matDelar(id, steg) : receptFor(id).delar);
    t.diagnostic(`${id} ${steg}: x ${min[0].toFixed(2)}…${max[0].toFixed(2)}  y ${min[1].toFixed(2)}…${max[1].toFixed(2)}  z ${min[2].toFixed(2)}…${max[2].toFixed(2)}  ${trianglar} trianglar`);
    const krav = {
      bredd: Math.max(-min[0], max[0]) <= b / 2 + 0.03, // skärbrädans handtag får sticka ut lite
      djup: Math.max(-min[2], max[2]) <= d / 2 + 0.02,
      hojd: steg ? max[1] <= hojd + 0.05 : Math.abs(max[1] - hojd) <= 0.05,
      golv: Math.abs(min[1]) <= 0.02,
      trianglar: trianglar <= 7392,
    };
    for (const [namn, ok] of Object.entries(krav)) if (!ok) fel.push(`${id} ${steg}: ${namn}`);
  }
  assert.equal(fel.join(", "), "");
});

test("matSteg väljer rättens utseende, och de fyra är olika", () => {
  for (const id of MAT) {
    const { delar, steg } = receptFor(id);
    assert.equal(steg.length, MAT_TUGGOR - 1, id);
    [delar, ...steg].forEach((lista, i) => assert.ok(matDelar(id, matSteg({ matTugg: { [id]: i } }, id)) === lista, `${id} efter ${i} tuggor`));
    assert.ok(matDelar(id, matSteg({}, id)) === delar && matDelar(id) === delar, `${id} utan sparat steg är hel`);
    assert.equal(new Set(STEG.map((s) => JSON.stringify(matDelar(id, s)))).size, 4, `${id}: fyra olika utseenden`);
  }
});

test("rätten står kvar när man tuggar: samma fat på samma plats, och aldrig högre än den hela", () => {
  for (const id of MAT) {
    const hel = matt(matDelar(id)), fot = matt(matDelar(id), -9, 0.021);
    for (const steg of [1, 2, 3]) {
      const m = matt(matDelar(id, steg)), f = matt(matDelar(id, steg), -9, 0.021);
      for (const a of [0, 2]) {
        assert.ok(Math.abs(f.min[a] - fot.min[a]) < TAL && Math.abs(f.max[a] - fot.max[a]) < TAL, `${id} ${steg}: foten`);
        assert.ok(m.min[a] >= hel.min[a] - TAL && m.max[a] <= hel.max[a] + TAL, `${id} ${steg}: större än hel`);
      }
      assert.ok(m.max[1] <= hel.max[1] + TAL, `${id} ${steg}: ${m.max[1]} hög, hel ${hel.max[1]}`);
    }
  }
});

test("pizzan och tårtan: fjärdedelarna försvinner fram till höger, fram till vänster och bak till höger", () => {
  // Över fatet, och under det som ligger ovanpå.
  for (const [id, fran, till] of [["mat-pizza", 0.05, 0.056], ["mat-tarta", 0.1, 0.231]]) {
    const [, tre, tva, en] = STEG.map((s) => matt(matDelar(id, s), fran, till));
    assert.ok(tre.max[2] > 0.15 && tre.max[0] > 0.15, `${id}: tre kvar`);
    assert.ok(tva.max[2] < 0.02 && tva.min[0] < -0.15 && tva.max[0] > 0.15, `${id}: bakre halvan kvar`);
    assert.ok(en.max[2] < 0.02 && en.max[0] < 0.02 && en.min[0] < -0.15, `${id}: bak till vänster kvar`);
  }
});

test("varje sak och varje tuggsteg kostar högst tre ritanrop, med skuggan", async () => {
  const { skapaSaker } = await import("../src/rum3d/rum-saker.js"), material = byggMaterial(T);
  const saker = skapaSaker(T, { material }), kamera = new T.PerspectiveCamera(50, 1, 0.1, 50);
  kamera.position.set(0, 2, 6);
  for (const id of [...BADRUM, ...MAT]) {
    saker.visa({ [id]: { x: 0, z: 0, r: 0 } }, RUM_MATT.normal);
    const { grupp, kropp } = saker.objekt(id), hel = kropp.geometry;
    for (const steg of MAT.includes(id) ? STEG : [0]) {
      kropp.geometry = steg ? byggSak(T, matDelar(id, steg)) : hel;
      let skugga = 0;
      grupp.traverse((o) => { if (o.isMesh && o.castShadow) skugga++; });
      const antal = ritanrop(T, grupp, kamera);
      assert.ok(antal === 1 && antal + skugga <= 3, `${id} ${steg}: ${antal} och ${skugga} för skuggan`);
    }
    kropp.geometry = hel;
  }
  saker.slapp();
});

test("tvättmaskinens skiva är på höjden `bord`, och maten får plats på den", () => {
  const { delar, bord, yta } = receptFor("tvattmaskin"), { min, max } = matt(delar, 0.8);
  assert.ok(Math.abs(max[1] - bord) <= 0.005, `skivan är på ${max[1]}`);
  for (const id of MAT) {
    const fot = matt(matDelar(id), -9, 0.01), ut = yta[0] / 2 - 0.25;
    for (const a of [0, 2]) assert.ok(ut + fot.max[a] <= max[a] + 0.03 && -ut + fot.min[a] >= min[a] - 0.03, `${id} når utanför`);
  }
});

test("toalettens cistern sitter ihop med foten och skålen, sedd rakt från sidan", () => {
  const geo = byggSak(T, receptFor("toalett").delar);
  visaKontur(geo, false);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })), stral = new T.Raycaster();
  const tomt = (y, z) => {
    stral.set(new T.Vector3(3, y, z), new T.Vector3(-1, 0, 0));
    return !stral.intersectObject(mesh).length;
  };
  const steg = (fran, till) => Array.from({ length: Math.round((till - fran) / 0.01) + 1 }, (_, i) => fran + i * 0.01);
  assert.equal(steg(0.03, 0.85).filter((y) => tomt(y, -0.303)).map((y) => y.toFixed(2)).join(), "", "luft under cisternen");
  assert.equal(steg(-0.4, 0.3).filter((z) => tomt(0.425, z)).map((z) => z.toFixed(2)).join(), "", "luft mellan cisternen och sitsen");
});
