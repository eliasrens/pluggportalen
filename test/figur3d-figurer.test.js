// Figurerna i 3D (#1033): de 21 figurerna på standardkroppen mot dagens bild (art-characters-art.js). Färgerna, att inget
// är löst, och att fästena för kläder stämmer med det som ritas. Likheten i siluetten mäts på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { CHARACTER_ART } from "../src/art-characters-art.js";
import { BLACK } from "../src/figur3d/delar.js";
import { HATT, passaHatt } from "../src/figur3d/fasten.js";
import { kudde } from "../src/figur3d/bildform.js";
import { kulle } from "../src/figur3d/plagg/keps.js";
import { REGISTER } from "../src/figur3d/register.js";

const EGNA = ["fox", "cat", "penguin"]; // provets figurer (#1030)
const IDN = "dog panda frog unicorn dragon lion koala bjorn tiger rabbit pig cow monkey hamster mouse chick wolf deer raccoon elephant goat".split(" ");
const recept = new Map();
for (const id of IDN) recept.set(id, (await REGISTER.figurer[id]()).recept);

const hex = (f) => (/^#[0-9a-f]{3}$/i.test(f) ? `#${[...f.slice(1)].map((c) => c + c).join("")}` : f).toLowerCase();
const fargerI = (svg) => new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]+)"/g)].map((m) => hex(m[1])));

test("alla 21 finns i registret", () => {
  assert.equal(IDN.length, 21);
  assert.deepEqual([...EGNA, ...IDN].filter((id) => !REGISTER.figurer[id]), []);
});

for (const [id, { matt, delar }] of recept) {
  const lista = delar(matt);

  test(`${id}: alla färger i dagens bild finns i 3D`, () => {
    const i3d = new Set([...lista.map((d) => hex(d.farg)), hex(BLACK)]);
    assert.deepEqual([...fargerI(CHARACTER_ART[id])].filter((f) => !i3d.has(f)), []);
  });

  test(`${id}: ingen del är lös`, () => {
    const kvar = lista.map((d) => ({ d, p: d.nat.pos.filter((_, i) => i % 2 === 0) }));
    const nara = (a, b) => a.p.some(([x, y, z]) => b.p.some(([u, v, w]) => (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2 < 36));
    const ko = kvar.splice(kvar.findIndex(({ d }) => d.led === "bal"), 1);
    while (ko.length) {
      const del = ko.pop();
      for (let i = kvar.length - 1; i >= 0; i--) if (nara(kvar[i], del)) ko.push(...kvar.splice(i, 1));
    }
    assert.deepEqual(kvar.map(({ d }) => `${d.led} ${d.farg}`), []);
  });

  test(`${id}: fästena stämmer med det som ritas`, () => {
    const huvudet = lista.filter((d) => d.led === "huvud").flatMap((d) => d.nat.pos);
    for (const { namn, spets, r } of matt.sticker) {
      assert.ok(huvudet.some(([x, y]) => Math.hypot(x - spets[0], y - spets[1]) < Math.max(4, r)), `${namn}: inget ritat vid spetsen`);
      assert.ok(spets[1] < matt.hatt.kant, `${namn}: sticker inte upp ur hatten`);
    }
    assert.equal(matt.svans !== null, lista.some((d) => d.led === "svans"), "svans");
    const { y, dx, r } = matt.ansikte.ogon, ogon = lista.filter((d) => d.led === "ogon").flatMap((d) => d.nat.pos);
    assert.ok(Math.abs(Math.max(...ogon.map((p) => p[0])) - (50 + dx + r + 1.1)) < 0.2, "ögonen sitter där matt säger");
    assert.equal(matt.leder.ogon.vid[1], y, "ögonen blinkar runt sin mitt");
    assert.ok(matt.hatt.kant < y, "hatten täcker inte ögonens mitt");
  });
}

/** Så långt utanför kepsens kulle når huvudets delar. */
function utanforKepsen(id) {
  const { matt, delar } = recept.get(id), { kant, bredd, djup } = matt.hatt;
  let ute = 0;
  for (const [x, y, z] of delar(matt).filter((d) => d.led === "huvud").flatMap((d) => d.nat.pos)) {
    const h = (kant - y) / 21.5; // 0 vid kepsens nederkant, 1 i toppen
    if (h > 0.02 && h < 1) ute = Math.max(ute, bredd * Math.hypot((x - 50) / bredd, z / djup) - kulle(h));
  }
  return ute;
}
test("hatten är lika stor som på dagens bild på alla utom grodan, som har den på sned", () => {
  for (const [id, { matt }] of recept) if (id !== "frog") assert.deepEqual(matt.hatt, HATT, id);
  assert.deepEqual([HATT.bredd, HATT.djup], [recept.get("frog").matt.hatt.bredd, recept.get("frog").matt.hatt.djup]);
});
test("öron och horn mot kepsen som i bilden: rådjurets och drakens horn döljs, grisens och hamsterns öron syns", () => {
  for (const id of ["deer", "dragon"]) assert.ok(utanforKepsen(id) < 0.01, `${id}: ${utanforKepsen(id).toFixed(1)} mått utanför kepsen`);
  for (const id of ["pig", "hamster", "mouse"]) assert.ok(utanforKepsen(id) > 0.5, `${id}: ${utanforKepsen(id).toFixed(1)}`);
});

test("grodans hatt lutar bakåt: nederkanten är lägre baktill än framtill", () => {
  const bak = [50, HATT.kant, -HATT.djup], fram = [50, HATT.kant, HATT.djup];
  const [{ nat }] = passaHatt([{ nat: { pos: [bak, fram], tri: [] } }], recept.get("frog").matt.hatt);
  assert.ok(nat.pos[0][1] > 18 && nat.pos[1][1] < 12, JSON.stringify(nat.pos));
});

test("kudde: håller sig innanför bildens kant, buktar ut på mitten, och ytan stämmer med formen", () => {
  const k = kudde("M10 10 L30 10 L30 30 L10 30 L10 10", [20, 20], { z: 5, fram: 4, bak: 2, inn: 1 });
  const x = k.pos.map((p) => p[0]), z = k.pos.map((p) => p[2]);
  assert.deepEqual([Math.min(...x), Math.max(...x)].map(Math.round), [11, 29]);
  assert.deepEqual([Math.min(...z), Math.max(...z)], [3, 9]);
  assert.equal(k.yta(20, 20), 9);
  assert.equal(k.yta(60, 20), 5, "utanför formen");
  for (const [a, b, c] of k.pos.filter((p) => p[2] > 5.01)) assert.ok(Math.abs(k.yta(a, b) - c) < 0.01);
});
