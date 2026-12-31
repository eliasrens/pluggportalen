// ============================================================================
// Rummet i 3D (#1016): recepten för Halloween, jul, mysterylådan, pokalerna och äggen. Måtten räknas på den färdiga formen.
// Kör: node --test test/rum3d-sasong.test.js   (mått och trianglar för varje sak skrivs ut)
// ============================================================================
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { flimmer } from "./helpers/rum3d-form.js";
import { ritanrop, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { GRUPPER, receptFor } from "../src/rum3d/recept.js";
import { byggSak, visaKontur } from "../src/rum3d/rum-bygg.js";

let rigg, T, lasRum3d;
before(async () => {
  rigg = await skapaRumRigg();
  T = rigg.T;
  ({ lasRum3d } = await import("../src/rum3d/rum-data.js"));
});
after(() => rigg.stada());

const IDN = ["sasong", "mystery", "pokaler", "agg"].flatMap((g) => Object.keys(GRUPPER[g]));
const LYSER = ["hw-pumpalykta", "hw-ljusstake", "hw-spoklampa", "hw-kristallkula", "jul-adventsljusstake", "jul-julstjarna", "jul-ljusslinga",
  "jul-oppen-spis", "jul-julgran", "myst-lyktglob", "myst-svamplykta", "myst-kristallklunga", "myst-lyktstolpe", "myst-trollportal"];
const VAGG = ["hw-fladdermusgirlang", "hw-spindelnat", "hw-spokgardin", "jul-julstjarna", "jul-julstrumpa", "jul-ljusslinga", "jul-mistel"];
const MATTOR = ["hw-halloweenmatta", "jul-julmatta"];
const GOLV = ["hw-haxkvast", "hw-haxkittel", "hw-skelettfigur", "hw-spoklampa", "jul-julgran", "jul-oppen-spis",
  "myst-kristallklunga", "myst-lyktstolpe", "myst-regnbagsfontan", "myst-svamplykta", "myst-trollportal"];
const UT = 0.05; // en knopp, en gren eller ett löv får sticka ut lite

test("alla saker i grupperna har recept, med rätt sort, och lyser när de ska", () => {
  const med = (villkor) => IDN.filter((id) => villkor(receptFor(id))).sort().join();
  assert.equal(med((r) => !r.delar), "");
  assert.equal(med((r) => r.lyser), [...LYSER].sort().join());
  assert.equal(med((r) => r.sort === "vagg"), [...VAGG].sort().join());
  assert.equal(med((r) => r.sort === "matta"), [...MATTOR].sort().join());
  assert.equal(med((r) => r.sort === "golv"), [...GOLV].sort().join());
  assert.equal(med((r) => r.bord), "jul-oppen-spis");
  assert.equal(med((r) => r.sitt), "");
  for (const id of LYSER) assert.ok(receptFor(id).delar.some((d) => d.glod), `${id} har en del som lyser`);
});

test("formen ryms i sakens yta och höjd, står på golvet eller hänger mot väggen, och är inte för tung", (t) => {
  const fel = [];
  for (const id of IDN) {
    const { yta: [b, d], hojd, sort, delar } = receptFor(id), vagg = sort === "vagg", geo = byggSak(T, delar), trianglar = geo.attributes.position.count / 3;
    const lada = new T.Box3(), v = new T.Vector3();
    for (let i = 0; i < geo.userData.kropp; i++) lada.expandByPoint(v.fromBufferAttribute(geo.attributes.position, i));
    const { min, max } = lada;
    t.diagnostic(`${id}: x ${min.x.toFixed(2)}…${max.x.toFixed(2)}  y ${min.y.toFixed(2)}…${max.y.toFixed(2)}  z ${min.z.toFixed(2)}…${max.z.toFixed(2)}  ${trianglar} trianglar`);
    const krav = {
      bredd: Math.max(-min.x, max.x) <= b / 2 + UT,
      djup: vagg ? min.z >= -0.015 && max.z <= 0.2 : Math.max(-min.z, max.z) <= d / 2 + UT,
      hojd: vagg ? Math.max(-min.y, max.y) <= hojd / 2 + 0.03 : max.y >= hojd - 0.07 && max.y <= hojd + 0.2,
      golv: vagg || Math.abs(min.y) <= 0.03,
      trianglar: trianglar <= 7392,
      siffror: Number.isFinite(min.x + max.x + min.y + max.y + min.z + max.z),
    };
    for (const [namn, ok] of Object.entries(krav)) if (!ok) fel.push(`${id}: ${namn}`);
  }
  assert.equal(fel.join(", "), "");
});

test("två färger ligger aldrig i samma plan på en yta som syns", () => {
  assert.equal(IDN.map((id) => [id, flimmer(T, receptFor(id).delar)]).filter(([, f]) => f).map((r) => r.join(" ")).join("; "), "");
});

test("det går att ställa en småsak på spiselkransen: hyllan är på rätt höjd och inget sticker upp i saken", () => {
  const { yta: [b, d], bord, delar } = receptFor("jul-oppen-spis"), geo = byggSak(T, delar);
  visaKontur(geo, false);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })), stral = new T.Raycaster();
  const topp = (x, z) => {
    stral.set(new T.Vector3(x + 0.0007, 5, z + 0.0004), new T.Vector3(0, -1, 0));
    return stral.intersectObject(mesh)[0]?.point.y ?? -1;
  };
  assert.equal(`${b} ${d}`, "1.5 0.5");
  for (const x of [-0.5, 0, 0.5]) for (const [dx, dz] of [[0, 0], [0.14, 0], [-0.14, 0], [0, 0.14], [0, -0.14], [0.1, 0.1], [-0.1, -0.1]]) {
    assert.ok(Math.abs(topp(x + dx, dz) - bord) <= 0.005, `${x + dx}, ${dz}: ${topp(x + dx, dz)}`);
  }
});

test("varje sak är ett ritanrop, och två med skuggan", () => {
  const { scen } = rigg.starta({ antal: 0, litet: true });
  const { scen: varld, kamera } = scen.tre, alla = () => ritanrop(T, varld, kamera), tomt = alla();
  for (const id of IDN.filter((i) => !i.startsWith("hrpokal")).concat("hrpokal-sverige-lan")) {
    scen.visaSaker({ [id]: receptFor(id).sort === "vagg" ? { vagg: 0, u: 0, y: 1.5 } : { x: 0, z: 0, r: 0 } });
    scen.ruta(0, 0);
    assert.equal(alla() - tomt, 1, id);
  }
});

test("ett rum med 40 av sakerna klarar 120 ritanrop, med jul i fönstret", () => {
  rigg.rig.doc.documentElement = { dataset: { sasong: "vinter", jul: "1" } };
  const saker = {};
  for (let i = 0; i < 40; i++) {
    const id = GOLV[i % GOLV.length], nyckel = i < GOLV.length ? id : `${id}#${1 + Math.floor(i / GOLV.length)}`;
    saker[nyckel] = { x: (i % 8) - 3.5, z: Math.floor(i / 8) - 2, r: 0 };
  }
  const { scen } = rigg.starta({ antal: 0, kvall: true });
  scen.visaSaker(saker);
  scen.ruta(0, 0);
  const antal = ritanrop(T, scen.tre.scen, scen.tre.kamera) + Object.keys(saker).length; // skuggan ritar varje sak en gång till
  delete rigg.rig.doc.documentElement;
  assert.ok(antal <= 120, `${antal} ritanrop`);
});

test("säsongens saker står kvar i rummet när säsongen är av, som i 2D", () => {
  const ids = ["jul-julgran", "hw-pumpalykta"];
  const { rum } = lasRum3d({ ownedItems: ids, room: { tre: { v: 1, saker: { "jul-julgran": { x: 0, z: 0, r: 0 }, "hw-pumpalykta": { x: 2, z: 0, r: 0 } } } } }, { pokaler: [] });
  assert.equal(Object.keys(rum[0].saker).sort().join(), ids.sort().join());
  const { scen } = rigg.starta({ rum: rum[0] });
  assert.equal(scen.tre.saker.alla().filter((o) => o.recept.delar && o.grupp.visible).length, 2);
});
