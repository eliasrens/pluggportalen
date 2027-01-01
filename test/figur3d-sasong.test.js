// Figurerna i 3D (#1035): de tolv köpbara säsongsfigurerna mot dagens bild. Färgerna, att inget är löst, fästena för
// kläder, det egna plagget under ett köpt, och vad som laddas. Likheten i siluetten mäts på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CHARACTERS, avatarKonstKlar } from "../src/avatars.js";
import { BLACK } from "../src/figur3d/delar.js";
import { HATT } from "../src/figur3d/fasten.js";
import { medDetalj, normaler } from "../src/figur3d/nat.js";
import { recept as halsband } from "../src/figur3d/plagg/parlhalsband.js";
import { kulle } from "../src/figur3d/plagg/keps.js";
import { REGISTER } from "../src/figur3d/register.js";
import { RORELSER, stallning } from "../src/figur3d/rorelser.js";
import { KOP_AVATARER } from "../src/shop-items.js";
import { SAKNAS } from "./helpers/figur3d-saknas.js";

await avatarKonstKlar();
const IDN = KOP_AVATARER.map((it) => it.id), recept = new Map();
for (const id of IDN) recept.set(id, (await REGISTER.figurer[id]()).recept);

const hex = (f) => (/^#[0-9a-f]{3}$/i.test(f) ? `#${[...f.slice(1)].map((c) => c + c).join("")}` : f).toLowerCase();
const fargerI = (svg) => new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]+)"/g)].map((m) => hex(m[1])));
const trianglar = (lista) => lista.reduce((s, d) => s + d.nat.tri.length * (d.kant ? 2 : 1), 0);
/** Halvt genomskinliga färger i bilden. I 3D är de den färg som de får där. */
const BLANDADE = { "jul-av-isbjorn": ["#bfe3f2"] };

test("alla tolv finns, och ingen figur saknar 3D", () => {
  assert.equal(IDN.length, 12);
  assert.deepEqual(SAKNAS.figurer, []);
});

for (const [id, { matt, delar }] of recept) {
  const lista = delar(matt), bal = lista.filter((d) => d.led === "bal");

  test(`${id}: alla färger i dagens bild finns i 3D`, () => {
    const i3d = new Set([...lista.map((d) => hex(d.farg)), hex(BLACK), ...(BLANDADE[id] ?? [])]);
    assert.deepEqual([...fargerI(CHARACTERS[id].art)].filter((f) => !i3d.has(f)), []);
  });

  test(`${id}: ingen del är lös`, () => {
    const kvar = lista.map((d) => ({ d, p: d.nat.pos.filter((_, i) => i % 2 === 0) }));
    const nara = (a, b) => a.p.some(([x, y, z]) => b.p.some(([u, v, w]) => (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2 < 42));
    const ko = kvar.splice(kvar.findIndex(({ d }) => d.led === "bal" || typeof d.led === "function"), 1);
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
    // Ryggens djup är det längst bak på bålen, med konturen: det figuren ligger på i sängen.
    const bak = Math.max(0, ...bal.filter((d) => d.kant).flatMap((d) => { const n = normaler(d.nat); return d.nat.pos.map((p, i) => -p[2] - n[i][2] * d.kant); }));
    if (bak) assert.ok(Math.abs(bak - (matt.rygg.djup + 3)) < 0.8, `ryggen: ritad ${bak.toFixed(1)}, matt säger ${matt.rygg.djup + 3}`);
  });

  test(`${id}: hatten har samma storlek och plats som på dagens bild`, () => {
    const { luva, ...hatt } = matt.hatt; // de smala hattarna står högre på en egen luva
    assert.deepEqual(hatt, HATT);
    assert.equal(luva, id === "jul-av-tomtenisse" ? 9.5 : undefined);
  });

  test(`${id}: högst 13 000 trianglar, och den enklare formen högst 4 000 och 35 %`, () => {
    const hel = trianglar(lista), enkel = medDetalj(0.5, () => trianglar(delar(matt)));
    assert.ok(hel <= 13000 && enkel <= 4000 && enkel < 0.35 * hel, `${hel} och ${enkel}`);
  });

  test(`${id}: varje pärla i halsbandet syns utanpå kroppen och figurens egen halsduk`, () => {
    const kropp = lista.filter((d) => (d.led === "bal" || typeof d.led === "function") && d.kant).flatMap((d) => d.nat.pos);
    for (const { nat } of halsband.delar(matt).slice(1)) {
      const c = [0, 1, 2].map((k) => (Math.min(...nat.pos.map((p) => p[k])) + Math.max(...nat.pos.map((p) => p[k]))) / 2);
      const a = Math.atan2(c[0] - 50, c[2]), ut = Math.hypot(c[0] - 50, c[2]) + 1.7;
      if (Math.cos(a) < -0.2 && (matt.rygg.vingar || id === "hw-av-vampyr")) continue; // under vingarna och manteln
      const inne = kropp.filter(([x, y, z]) => Math.abs(y - c[1]) < 1.5 && Math.abs(Math.atan2(x - 50, z) - a) < 0.12).map(([x, , z]) => Math.hypot(x - 50, z));
      assert.ok(Math.max(0, ...inne) < ut, `pärlan vid ${Math.round((a * 180) / Math.PI)}°: ${Math.max(0, ...inne).toFixed(1)} mot ${ut.toFixed(1)}`);
    }
  });
}

/** Så långt utanför kepsens kulle når huvudets delar. */
function utanforKepsen(id, med = () => true) {
  const { matt: { hatt: { kant, bredd, djup } }, delar, matt } = recept.get(id);
  let ute = 0;
  for (const [x, y, z] of delar(matt).filter((d) => d.led === "huvud").flatMap((d) => d.nat.pos).filter(med)) {
    const h = (kant - y) / 21.5;
    if (h > 0.02) ute = Math.max(ute, h < 1 ? bredd * Math.hypot((x - 50) / bredd, z / djup) - kulle(h) : 1);
  }
  return ute;
}
test("under kepsen ryms det som den döljer i bilden: stjälken, håret, luvans vänstra sida", () => {
  for (const id of ["hw-av-pumpgubbe", "hw-av-mumie", "hw-av-vampyr", "jul-av-pepparkaksgubbe", "jul-av-snogubbe"]) assert.ok(utanforKepsen(id) < 0.05, `${id}: ${utanforKepsen(id).toFixed(1)}`);
  assert.ok(utanforKepsen("jul-av-tomtenisse", ([x]) => x < 58) < 0.05, "luvans vänstra sida och framsida");
});
test("det som syns utanför kepsen i bilden gör det i 3D: öronen, hornen, luvans spets", () => {
  for (const id of ["hw-av-fladdermus", "hw-av-haxkatt", "jul-av-ren", "jul-av-isbjorn", "jul-av-tomtenisse"]) assert.ok(utanforKepsen(id) > 2, id);
});

test("de breda kropparna håller armarna längre ut, också när de sitter, och de andra som förut", async () => {
  const { matt } = (await REGISTER.figurer.fox()).recept;
  assert.ok(Math.abs(stallning("sitta", 0, matt).armV.ut - (24 * Math.PI) / 180) < 1e-9);
  for (const id of ["hw-av-spoke", "jul-av-snogubbe"]) for (const rorelse of Object.keys(RORELSER)) {
    const { matt: m } = recept.get(id), p = stallning(rorelse, 0, m);
    assert.ok(p.armV.ut > (30 * Math.PI) / 180, `${id}, ${rorelse}: armen går in i den breda kroppen`);
  }
});

test("en säsongsfigur laddar inte säsongens konst, och ingen annan figur", () => {
  const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src");
  for (const id of IDN) {
    const sedda = new Set([join(SRC, `figur3d/figurer/${id}.js`)]);
    for (const fil of sedda) for (const [, m] of readFileSync(fil, "utf8").matchAll(/^import [^"]*"(\.[^"]+)"/gm)) sedda.add(resolve(dirname(fil), m));
    const andra = [...sedda].map((f) => f.slice(SRC.length + 1)).filter((f) => !f.startsWith("figur3d/") && f !== "art-style.js");
    assert.deepEqual(andra, [], id);
  }
});
