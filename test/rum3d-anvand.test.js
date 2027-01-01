// Använda saker i 3D-rummet (#1012): E, sitta, lampor och TV, registret och det som göms framför figuren.
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { skapaInneRigg } from "./helpers/rum3d-inne.js";

installeraFirebaseStubbe();
let rigg, receptAv, registrera;
before(async () => {
  rigg = await skapaInneRigg();
  ({ receptAv } = await import("../src/rum3d/rum-ledigt.js"));
  ({ registrera } = await import("../src/rum3d/rum-anvand.js"));
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const vinkel = (x, z) => Math.atan2(z, x);
const SODER = Math.PI / 2, NORR = -Math.PI / 2;
const nara = (a, b, tal = 0.05) => Math.abs(a - b) <= tal;

test("E sätter figuren i soffan och E reser den på samma plats. Pil framåt reser den också", () => {
  const g = rigg.gaIn({ rum: [{ soffa: { x: 0, z: -2.5, r: 0 } }], plats: { rum: 0, x: 0.5, z: -1.7, riktning: NORR } });
  assert.equal(g.logg.tips, "sätt dig");
  g.ner("w"); // hålls nere när eleven sätter sig: då ska den inte resa sig direkt
  g.steg(3);
  const stod = g.inne.plats;
  g.tryck("e");
  g.steg(5);
  assert.deepEqual([g.inne.sitter, g.logg.tips, g.inne.figur.vy], ["soffa", "res dig", "fram"]);
  assert.ok(g.inne.figur.grupp.position.y > 0.2 && nara(g.inne.figur.kropp.position.x, 0.5) && nara(g.inne.figur.kropp.position.z, -2.5 + receptAv("soffa").sitt[1]));
  g.upp("w");
  g.steg();
  g.tryck("e");
  assert.deepEqual([g.inne.sitter, g.inne.plats.x, g.inne.plats.z], [null, stod.x, stod.z]);
  for (const key of ["w", " "]) {
    g.tryck("e");
    assert.equal(g.inne.sitter, "soffa");
    g.ner(key);
    g.steg(2);
    g.upp(key);
    assert.equal(g.inne.sitter, null, key);
  }
});

test("alla sorters sittplatser: figuren sitter på möbeln, vänd åt samma håll som den", () => {
  for (const id of ["soffa", "fatolj", "stol", "sang", "sittpuff"]) for (const r of [0, 1, 2, 3]) {
    const { yta: [, d] } = receptAv(id), v = (r * Math.PI) / 2, bort = d / 2 + 0.3;
    const g = rigg.gaIn({ rum: [{ [id]: { x: 0.25, z: 0.25, r } }], plats: { rum: 0, x: 0.25 + Math.sin(v) * bort, z: 0.25 + Math.cos(v) * bort, riktning: vinkel(-Math.sin(v), -Math.cos(v)) } });
    g.tryck("e");
    g.steg(2);
    assert.equal(g.inne.sitter, id, `${id} ${r}`);
    const { x, z } = g.inne.figur.kropp.position;
    assert.ok(Math.hypot(x - 0.25, z - 0.25) < 0.6 && g.inne.figur.vy === "fram", `${id} ${r}: ${x}, ${z} ${g.inne.figur.vy}`);
    assert.equal(g.scen.tre.saker.objekt(id).grupp.visible, true);
    g.stang();
  }
});

test("lampor och TV tänds och släcks var för sig, och är släckta när eleven kommer tillbaka", () => {
  const g = rigg.gaIn({ rum: [{ lampa: { x: 0.25, z: 0.25, r: 0 }, "lampa#2": { x: 3.25, z: -2.75, r: 0 }, tv: { x: -2.75, z: -2.75, r: 0 } }, {}], plats: { rum: 0, x: 0.25, z: 1, riktning: NORR } });
  g.scen.satKvall(true);
  const lyser = () => g.scen.tre.ljus.lampor.filter((l) => l.intensity > 0).length;
  assert.deepEqual([g.logg.tips, lyser()], ["släck lampan", 2]);
  g.tryck("e");
  assert.deepEqual([g.logg.tips, lyser(), [...g.slackta].join()], ["tänd lampan", 1, "lampa"]);
  g.m.bytRum(1);
  g.inne.satRum(g.m.rum, { fran: 0 });
  g.scen.visaRum(g.ritas());
  g.m.bytRum(0);
  g.inne.satRum(g.m.rum, { fran: 1 });
  g.scen.visaRum(g.ritas());
  g.steg();
  assert.equal(lyser(), 1);
  g.stang();
  const tv = rigg.gaIn({ rum: [{ tv: { x: 0.25, z: 0.25, r: 0 } }], plats: { rum: 0, x: 0.25, z: 1, riktning: NORR } });
  assert.equal(tv.logg.tips, "stäng av TV:n");
  tv.tryck("e");
  assert.equal(tv.logg.tips, "sätt på TV:n");
});

test("högst tre lampor lyser: de närmaste som är tända", () => {
  const rum = Object.fromEntries([-3.75, -1.75, 0.25, 2.25, 3.75].map((x, i) => [i ? `lampa#${i + 1}` : "lampa", { x, z: -2.75, r: 0 }]));
  const g = rigg.gaIn({ rum: [rum], plats: { rum: 0, x: 3, z: -1, riktning: NORR } });
  g.scen.satKvall(true);
  const vid = () => g.scen.tre.ljus.lampor.filter((l) => l.intensity > 0).map((l) => l.position.x).sort((a, b) => a - b).join();
  assert.equal(vid(), "0.25,2.25,3.75");
  g.scen.tand("lampa#5", false);
  assert.equal(vid(), "-1.75,0.25,2.25");
});

test("Tryck E visas bara vid saker som gör något, och en lampa på ett bord nås", () => {
  const vid = (saker) => {
    const g = rigg.gaIn({ rum: [saker], plats: { rum: 0, x: 0.25, z: 1.1, riktning: NORR } }), { tips } = g.logg;
    g.tryck("e");
    g.stang();
    return tips;
  };
  for (const id of ["bokhylla", "krukvaxt", "matbord", "garderob"]) assert.equal(vid({ [id]: { x: 0.25, z: 0.25, r: 0 } }), null, id);
  assert.equal(vid({ matbord: { x: 0, z: 0.25, r: 0 }, lavalampa: { pa: "matbord", x: 0, z: 0, r: 0 } }), "släck lampan");
});

test("lampan bredvid soffan: det figuren tittar på gäller", () => {
  const saker = { soffa: { x: -0.25, z: -2.5, r: 0 }, lampa: { x: 1.25, z: -2.75, r: 0 }, sang: { x: 2.25, z: -1.75, r: 0 } };
  const tips = (x, z, riktning) => {
    const g = rigg.gaIn({ rum: [saker], plats: { rum: 0, x, z, riktning } }), { tips: t } = g.logg;
    g.stang();
    return t;
  };
  assert.equal(tips(1.25, -1.9, NORR), "släck lampan");
  assert.equal(tips(0.95, -1.9, vinkel(0.3, -0.85)), "släck lampan"); // vid soffans hörn, vänd mot lampan
  assert.equal(tips(1.25, -1.9, Math.PI), "sätt dig");
  assert.equal(tips(0.25, -1.9, NORR), "sätt dig");
});

test("en ny del lägger till sitt i registret utan att ändra något här", () => {
  const gjort = [];
  const bort = registrera({ id: "klappa", passar: (s) => s.nyckel.startsWith("djur:"), text: () => "klappa", gor: (s, v) => { gjort.push([s.nyckel, v.rum.index]); v.sag("Voff!"); } });
  const o = { rum: [{}], djur: [{ "hund#1": { x: 0, z: 0 } }], plats: { rum: 0, x: 0, z: 0.9, riktning: NORR } };
  const g = rigg.gaIn(o);
  assert.equal(g.logg.tips, "klappa");
  g.tryck("e");
  assert.deepEqual([gjort, g.logg.sagt], [[["djur:hund~1", 0]], ["Voff!"]]);
  bort();
  assert.equal(rigg.gaIn(o).logg.tips, null);
});

test("det som står mellan kameran och figuren göms med det som står på det, och syns igen", () => {
  const g = rigg.gaIn({
    rum: [{ bokhylla: { x: 0.25, z: 1.75, r: 0 }, nallebjorn: { pa: "bokhylla", x: 0, z: 0, r: 0 }, garderob: { x: 3.5, z: 1.75, r: 0 }, matta: { x: 0.25, z: 1, r: 0 } }],
    plats: { rum: 0, x: 0.25, z: -0.5, riktning: NORR },
  });
  const syns = () => ["bokhylla", "nallebjorn", "garderob", "matta"].map((n) => g.scen.tre.saker.objekt(n).grupp.visible).join();
  assert.equal(syns(), "false,false,true,true");
  g.vand(SODER);
  g.steg(60);
  assert.equal(syns(), "true,true,true,true");
  assert.equal(g.scen.tre.skal.vaggar[0].visible, false, "väggen mellan kameran och figuren");
  g.vand(NORR);
  g.steg(60);
  assert.equal(g.scen.tre.skal.vaggar[0].visible, true);
});
