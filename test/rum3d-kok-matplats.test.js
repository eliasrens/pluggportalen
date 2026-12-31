// ============================================================================
// Köket och matplatsen i 3D (#1017): bänkarna möts i en rad, småsaker står på skivorna, stolarna går att sitta på.
// Kör: node --test test/rum3d-kok-matplats.test.js
//
// Mäter på formen som ritas, inte på talen i recepten. Jämför bara tal, aldrig three-objekt (#970).
// ============================================================================
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { skapaRumRigg } from "./helpers/rum3d-scen.js";
import { byggSak, visaKontur } from "../src/rum3d/rum-bygg.js";
import { harRecept, receptFor } from "../src/rum3d/recept.js";
import { KOK } from "../src/rum3d/recept/kok.js";
import { lada } from "../src/rum3d/recept/delar.js";
import { BANK } from "../src/rum3d/recept/kok-delar.js";
import { MATPLATS } from "../src/rum3d/recept/matplats.js";
import { RUM_MATT } from "../src/rum3d/rum-tal.js";

let rigg, T, prova;
before(async () => {
  rigg = await skapaRumRigg();
  T = rigg.T;
  ({ prova } = await import("../src/rum3d/rum-ledigt.js"));
});
after(() => rigg.stada());

const ALLA = { ...KOK, ...MATPLATS };
const LAGA = ["kok-bank", "kok-hornbank", "kok-diskho", "kok-diskmaskin", "kok-spis", "kok-o"];
const HOGA = ["kok-ugn", "kok-kylfrys"];
const nara = (a, b, vad, tal = 0.0015) => assert.ok(Math.abs(a - b) <= tal, `${vad}: ${a} mot ${b}`);

/** Måtten på det som syns av saken, utan konturen, mellan höjderna fran och till. */
function matt(id, fran = -9, till = 9) {
  const geo = byggSak(T, receptFor(id).delar), p = geo.attributes.position, ut = { x: [9, -9], y: [9, -9], z: [9, -9] };
  for (let i = 0; i < geo.userData.kropp; i++) {
    const v = { x: p.getX(i), y: p.getY(i), z: p.getZ(i) };
    if (v.y < fran || v.y > till) continue;
    for (const a in ut) ut[a] = [Math.min(ut[a][0], v[a]), Math.max(ut[a][1], v[a])];
  }
  return { ...ut, trianglar: p.count / 3 };
}

test("varje sak har recept, håller sig inom sin yta och är inte tyngre än de första möblerna", () => {
  for (const [id, r] of Object.entries(ALLA)) {
    assert.ok(harRecept(id), id);
    const m = matt(id), [b, d] = r.yta, vagg = r.sort === "vagg";
    assert.ok(m.x[0] >= -b / 2 - 0.005 && m.x[1] <= b / 2 + 0.005, `${id}: bredd ${m.x}`);
    assert.ok(vagg ? m.z[0] >= -0.005 && m.z[1] <= 0.5 : m.z[0] >= -d / 2 - 0.005 && m.z[1] <= d / 2 + 0.03, `${id}: djup ${m.z}`);
    if (vagg) assert.ok(m.y[0] >= -r.hojd / 2 - 0.005 && m.y[1] <= r.hojd / 2 + 0.005, `${id}: höjd ${m.y}`);
    else {
      assert.ok(Math.abs(m.y[0]) < 0.035, `${id} står på golvet: ${m.y[0]}`);
      assert.ok(m.y[1] >= r.hojd - 0.03 && m.y[1] <= r.hojd + 0.35, `${id}: ${m.y[1]} hög, receptet säger ${r.hojd}`);
    }
    assert.ok(m.trianglar <= 7392, `${id}: ${m.trianglar} trianglar`);
  }
});

test("väggsakerna är väggsaker, och det går att sitta på stolarna och bänken", () => {
  assert.equal(Object.keys(ALLA).filter((id) => ALLA[id].sort === "vagg").sort().join(), "kok-flakt,kok-hylla,kok-overskap");
  assert.equal(Object.keys(ALLA).filter((id) => ALLA[id].sitt).sort().join(), "barnstol,barstol,koksstol,matbank,stol");
  assert.equal(Object.keys(ALLA).filter((id) => ALLA[id].lyser).join(), "bordslopare");
});

test("bänkarna är lika höga och djupa, och når ut till grannen på båda sidor", () => {
  for (const id of LAGA) {
    const r = ALLA[id], m = matt(id, BANK.hojd - BANK.skiva - 0.001, BANK.hojd + 0.0001);
    assert.equal(r.hojd, BANK.hojd, id);
    nara(m.y[1], BANK.hojd, `${id} skivans höjd`);
    nara(m.z[0], BANK.bak, `${id} baksidan`);
    if (id !== "kok-hornbank") nara(m.z[1], BANK.kant, `${id} framkanten`); // hörnets högra del når längre fram, se nästa test
    nara(m.x[0], -r.yta[0] / 2, `${id} vänster`);
    nara(m.x[1], r.yta[0] / 2, `${id} höger`);
  }
  for (const id of HOGA) nara(matt(id).z[0], BANK.bak, `${id} baksidan`);
});

test("hörnbänken möter bänken på nästa vägg utan glipa", () => {
  const { yta: [b, d] } = ALLA["kok-hornbank"];
  nara(matt("kok-hornbank", BANK.hojd - 0.05, BANK.hojd + 0.0001).z[1], d / 2, "höger del når rutans framkant");
  // Grannen står mot höger vägg, vriden, med sin ruta direkt framför. Där den har skiva ska hörnbänken också ha det.
  const mitt = b / 2 - 0.5, traff = stralar("kok-hornbank");
  for (const djup of [BANK.kant - 0.04, 0, BANK.bak + 0.04]) nara(traff(mitt - djup, d / 2 - 0.03), BANK.hojd, `vid ${djup}`);
});

/** Höjden på det översta rakt ovanför (x, z). */
function stralar(id) {
  const geo = byggSak(T, receptFor(id).delar);
  visaKontur(geo, false);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })), stral = new T.Raycaster();
  return (x, z) => {
    stral.set(new T.Vector3(x + 0.0007, 5, z + 0.0004) /* aldrig mitt i en skarv */, new T.Vector3(0, -1, 0));
    return stral.intersectObject(mesh)[0]?.point.y ?? -1;
  };
}

test("en småsak som får stå på ett bord eller en bänk står på skivan, och inget sticker upp i den", () => {
  const bord = Object.keys(ALLA).filter((id) => ALLA[id].bord);
  assert.equal(bord.sort().join(), "cafebord,kok-bank,kok-diskmaskin,kok-hornbank,kok-o,langbord,matbord,rundbord");
  for (const id of bord) {
    const { yta: [b, d], bord: hojd } = ALLA[id], traff = stralar(id);
    const start = { x: b % 1 ? 0.25 : 0, z: d % 1 ? 0.25 : 0 }, rum = { index: 0, antalRum: 1, matt: RUM_MATT.normal, fonster: { borta: true }, saker: { [id]: { ...start, r: 0 } }, djur: {} };
    let antal = 0;
    for (let x = 0.25 - b / 2; x < b / 2; x += 0.5) for (let z = 0.25 - d / 2; z < d / 2; z += 0.5) {
      if (!prova(rum, "mat-pizza", { x: start.x + x, z: start.z + z, r: 0 }).ok) continue;
      antal++;
      // Mitten och en ring med radien 0,14: foten på en sak som är 0,28 bred.
      const punkter = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * 0.14, Math.sin((i * Math.PI) / 4) * 0.14])];
      for (const [dx, dz] of punkter) nara(traff(x + dx, z + dz), hojd, `${id} vid ${x + dx}, ${z + dz}`, 0.005);
      // Längre ut får skivan ta slut, men inget får sticka upp.
      for (let i = 0; i < 16; i++) {
        const v = (i * Math.PI) / 8;
        assert.ok(traff(x + Math.cos(v) * 0.24, z + Math.sin(v) * 0.24) <= hojd + 0.005, `${id}: något sticker upp vid ${x}, ${z}`);
      }
    }
    assert.ok(antal >= 4, `${id}: ${antal} platser`);
  }
});

test("mikron och bordslöparen går fria från väggskåpet, blommorna och ljusen", () => {
  // Väggskåpet hänger som lägst 1,25 upp när eleven klickar ut det (rum-ledigt.js).
  assert.ok(BANK.hojd + matt("kok-mikro").y[1] < 1.25);
  for (const id of ["kok-mikro", "bordslopare"]) {
    const m = matt(id), [b, d] = ALLA[id].yta;
    assert.ok(m.x[1] <= b / 2 - 0.015 && d / 2 - Math.max(m.z[1], -m.z[0]) >= 0.05, `${id}: ${m.x} ${m.z}`);
  }
  assert.ok(matt("kok-spis").y[1] < 1.25, "grytan når inte fläkten");
});

/** Ytor i olika färg som ligger i samma plan ytterst på saken, sedda rakt från sidorna och uppifrån. De flimrar när kameran rör sig. */
function flimmer(delar) {
  const RUTNAT = 0.01, SAMMA = 0.0005, geo = byggSak(T, delar), p = geo.attributes.position, c = geo.attributes.color, ut = [];
  const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), n = new T.Vector3();
  // [namn, axeln man ser längs, från vilket håll, de två andra axlarna]
  for (const [namn, djup, hall, u, v] of [["höger", "x", 1, "y", "z"], ["vänster", "x", -1, "y", "z"], ["ovan", "y", 1, "x", "z"], ["fram", "z", 1, "x", "y"], ["bak", "z", -1, "x", "y"]]) {
    const rutor = new Map(); // ruta → { ytterst, plana: [[djup, färg]] }
    for (let i = 0; i < geo.userData.kropp; i += 3) {
      [a, b, d].forEach((h, j) => h.fromBufferAttribute(p, i + j));
      n.copy(b).sub(a).cross(d.clone().sub(a)).normalize();
      if (!(n[djup] * hall > 0.01)) continue; // baksidor ritas inte
      const farg = [c.getX(i), c.getY(i), c.getZ(i)].map((t) => t.toFixed(3)).join(), plan = n[djup] * hall > 0.9999;
      const yta = (b[u] - a[u]) * (d[v] - a[v]) - (d[u] - a[u]) * (b[v] - a[v]);
      const [u0, u1, v0, v1] = [u, v].flatMap((k) => [Math.min(a[k], b[k], d[k]), Math.max(a[k], b[k], d[k])]);
      for (let gu = Math.ceil(u0 / RUTNAT - 0.37); (gu + 0.37) * RUTNAT <= u1; gu++) for (let gv = Math.ceil(v0 / RUTNAT - 0.41); (gv + 0.41) * RUTNAT <= v1; gv++) {
        const pu = (gu + 0.37) * RUTNAT, pv = (gv + 0.41) * RUTNAT;
        const wb = ((pu - a[u]) * (d[v] - a[v]) - (d[u] - a[u]) * (pv - a[v])) / yta, wd = ((b[u] - a[u]) * (pv - a[v]) - (pu - a[u]) * (b[v] - a[v])) / yta;
        if (wb < 0 || wd < 0 || wb + wd > 1) continue;
        const langst = hall * (a[djup] + wb * (b[djup] - a[djup]) + wd * (d[djup] - a[djup])), nyckel = `${gu},${gv}`;
        const ruta = rutor.get(nyckel) ?? rutor.set(nyckel, { ytterst: -Infinity, plana: [] }).get(nyckel);
        ruta.ytterst = Math.max(ruta.ytterst, langst);
        if (plan) ruta.plana.push([langst, farg]);
      }
    }
    let antal = 0;
    for (const { ytterst, plana } of rutor.values()) if (new Set(plana.filter(([l]) => l > ytterst - SAMMA).map(([, f]) => f)).size > 1) antal++;
    if (antal) ut.push(`${namn}: ${antal} cm²`);
  }
  return ut.join(", ");
}

test("två färger ligger aldrig i samma plan på en yta som syns", () => {
  const tva = (x) => [lada([1, 1, 1], "#9ed9c0", [0, 0.5, 0], { runda: 0 }), lada([0.5, 0.8, 0.5], "#7fc4a8", [x, 0.5, 0], { runda: 0 })];
  assert.match(flimmer(tva(0.25)), /^höger: \d+ cm²$/, "mätningen hittar felet");
  assert.equal(flimmer(tva(0.24)), "", "gömd inuti");
  assert.equal(flimmer(tva(0.26)), "", "utanpå");
  assert.equal(Object.entries(ALLA).map(([id, r]) => [id, flimmer(r.delar)]).filter(([, f]) => f).map((r) => r.join(" ")).join("; "), "");
});
