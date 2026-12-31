// Figurerna i 3D (#1036): hattarna och halssakerna mot kropparna. Armarna går fria från det som sitter runt halsen, inget är
// löst, undersidan är hattens och hatten sitter på huvudet. Likheten med dagens bild granskas på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { BLACK } from "../src/figur3d/delar.js";
import { HATT } from "../src/figur3d/fasten.js";
import { insida } from "../src/figur3d/hattar.js";
import { normaler } from "../src/figur3d/nat.js";
import { urBild } from "../src/figur3d/plaggbild.js";
import { REGISTER } from "../src/figur3d/register.js";
import { stallning } from "../src/figur3d/rorelser.js";
import { avstand, franArmen, minus } from "./helpers/figur3d-avstand.js";

const G = Math.PI / 180;
const plagg = await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => ({ id, ...(await ladda()).recept })));
const hattar = plagg.filter((p) => p.plats === "hatt"), halssaker = plagg.filter((p) => p.plats === "hals");
const alla = Object.entries(REGISTER.figurer);
for (const [id, senare] of Object.entries(REGISTER.utveckling)) for (const [namn, ladda] of Object.entries(senare)) alla.push([`${id} ${namn}`, ladda]);
const figurer = await Promise.all(alla.map(async ([namn, ladda]) => ({ namn, ...(await ladda()).recept })));
const fox = figurer.find((f) => f.namn === "fox").matt;

test("alla 23 hattar och 10 halssaker finns", () => assert.deepEqual([hattar.length, halssaker.length], [23, 10]));

test("urBild lägger plaggets bild där CSS-rutan har den", () => {
  const keps = urBild("hatt", 60, 36), parlor = urBild("hals", 48, 34);
  assert.ok(Math.abs(keps.s - 31.2 / 36) < 1e-9 && keps.x(30) === 50 && keps.y(36) === 24);
  assert.ok(Math.abs(parlor.y(20) - fox.hals.fram) < 0.2, "pärlhalsbandets smycke sitter på hals.fram");
  assert.equal(keps.d("M30 36 L30 36 Z"), "M50.000 24.000 L50.000 24.000 L50.000 24.000");
});

test("hattens undersida är vänd neråt och har en riktig normal, så att den inte blir svart", () => {
  const { nat, farg } = insida(18, 21, "#D95550");
  assert.equal(farg, "#D95550");
  for (const n of normaler(nat)) assert.ok(n[1] > 0.99);
});

const TIDER = { sta: [0], ga: [0.1, 0.21, 0.42, 0.63], hoppa: [0.5, 0.65], sitta: [0], sova: [0], vinka: [0, 0.17, 0.52] };
const TUNNA = new Set(["parlhalsband", "amulett", "medalj"]); // ett tunt band får gå in under armen där den sitter fast
test("armarna skär inte av halssakerna i någon rörelse", () => {
  const fel = [];
  for (const { namn, matt, delar } of figurer) {
    const lista = delar(matt);
    for (const { id, delar: plaggets } of halssaker) {
      if (TUNNA.has(id)) continue;
      const punkter = plaggets(matt).filter((d) => d.farg !== BLACK && d.nat.pos.length > 40).flatMap((d) => d.nat.pos.filter((_, i) => i % 5 === 0));
      for (const [arm, sida] of [["armV", 1], ["armH", -1]]) {
        const nat = lista.filter((d) => d.led === arm && d.kant).map((d) => d.nat), axel = matt.leder[arm].vid;
        const hor = nat.flatMap((n) => n.pos), min = [0, 1, 2].map((k) => Math.min(...hor.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...hor.map((p) => p[k])));
        let varst = 0, nar = "";
        for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) {
          const { ut, fram } = stallning(rorelse, t, matt)[arm];
          for (const p0 of punkter) {
            const p = franArmen(p0, axel, sida * (matt.vila[arm] * G - ut), fram);
            if (p.some((v, k) => v < min[k] || v > max[k])) continue;
            const djup = -Math.min(...nat.map((n) => avstand(p, n)));
            if (djup > varst) { varst = djup; nar = `${rorelse} ${t} vid ${minus(p0, [50, 0, 0]).map(Math.round)}`; }
          }
        }
        if (varst > 1.2) fel.push(`${namn} ${id} ${arm}: ${varst.toFixed(1)} ${nar}`);
      }
    }
  }
  assert.deepEqual(fel, []);
});

test("varje hatt når ner i huvudet och slutar på bildens höjd", () => {
  for (const { id, delar } of hattar) {
    const p = delar({ hatt: HATT }).filter((d) => !d.genom).flatMap((d) => d.nat.pos);
    assert.ok(p.some(([x, y, z]) => Math.hypot((x - 50) / 20.5, (y - 36) / 20.5, z / 19.5) < 1), `${id} rör huvudet`);
    const topp = Math.min(...p.map((v) => v[1])), bredd = Math.max(...p.map((v) => Math.abs(v[0] - 50)));
    assert.ok(topp > -9 && topp < 13 && bredd < 31, `${id}: topp ${topp.toFixed(1)}, bredd ${bredd.toFixed(1)}`);
  }
});

test("hattarna står på tomtenissens luva, och kepsen går utanpå den", () => {
  const nisse = figurer.find((f) => f.namn === "jul-av-tomtenisse").matt, topp = (id, matt) => Math.min(...plagg.find((p) => p.id === id).delar(matt).flatMap((d) => d.nat.pos.map((v) => v[1])));
  assert.ok(Math.abs(topp("partyhatt", fox) - topp("partyhatt", nisse) - nisse.hatt.luva) < 1e-6);
  assert.ok(Math.abs(topp("keps", fox) - topp("keps", nisse)) < 1e-6);
});

const figur = (namn) => figurer.find((f) => f.namn === namn), bar = (namn, id) => plagg.find((p) => p.id === id).delar(figur(namn).matt);
/** Hur djupt inne i kroppens delar plaggets punkter ligger som mest. */
const inne = (punkter, delar) => Math.max(...punkter.map((p) => -Math.min(...delar.map((d) => avstand(p, d.nat)))));

test("det som sitter runt halsen ligger utanpå igelkottens taggar, robotens axelplattor och tomtenissens skägg", () => {
  const taggar = figur("hedgehog").delar(figur("hedgehog").matt).filter((d) => d.led === "bal" && d.kant && Math.max(...d.nat.pos.map((p) => p[1])) < 72);
  for (const [id, farg] of [["medalj", "#7FC7E8"], ["amulett", null]]) {
    const band = bar("hedgehog", id).find((d) => d.farg !== BLACK && (!farg || d.farg === farg)).nat.pos.filter(([, , z]) => z > 6);
    assert.ok(taggar.length && band.length > 20 && inne(band, taggar) < 1, `${id}: ${inne(band, taggar).toFixed(1)} in i taggarna`);
  }
  const kraft = figur("robot kraft"), plattor = kraft.delar(kraft.matt).filter((d) => d.farg === "#6E87A8" && d.led === "bal" && d.kant && Math.max(...d.nat.pos.map((p) => p[1])) < 63.5);
  assert.equal(plattor.length, 2);
  for (const id of ["fjaderboa", "jul-stickad-halsduk"]) {
    const mitt = bar("robot kraft", id).filter((d) => d.farg !== BLACK && d.kant !== 0).flatMap((d) => d.nat.pos).filter(([x, y, z]) => Math.hypot(x - 50, z) > 30 && y < 63);
    assert.ok(mitt.length > 20, `${id} syns utanför plattorna`);
  }
  const nisse = figur("jul-av-tomtenisse"), { skagg } = nisse.matt.hals;
  const lila = bar("jul-av-tomtenisse", "hw-vampyrkrage").filter((d) => d.farg === "#7E62B8").flatMap((d) => d.nat.pos).filter(([x, y, z]) => z > 8 && y < 60 && Math.abs(x - 50) < 16);
  assert.ok(lila.length > 20);
  for (const [x, y, z] of lila) assert.ok(z > skagg(x, y) + 1, `kragen in i skägget vid ${[x, y, z].map(Math.round)}`);
});

test("vampyrkragen når ner till plattan med broschen, också på elefanten", () => {
  for (const { namn, matt } of figurer) {
    const delar = bar(namn, "hw-vampyrkrage"), krage = delar.filter((d) => d.farg === "#7E62B8").flatMap((d) => d.nat.pos).filter(([x]) => Math.abs(x - 50) < 5);
    const platta = Math.min(...delar.find((d) => d.farg === "#4C4661").nat.pos.map((p) => p[1]));
    assert.ok(Math.max(...krage.map((p) => p[1])) > platta - 2.5, `${namn}: ${(platta - Math.max(...krage.map((p) => p[1]))).toFixed(1)} mellan (${matt.hals.fram})`);
  }
});

test("en tät hatt döljer horn och antenner, och spetsarna som ritas i stället har egen kontur", () => {
  const med = figurer.filter((f) => f.delar(f.matt).some((d) => d.doljs)).map((f) => f.namn);
  assert.deepEqual(med.sort(), ["bee", "deer", "dragon", "rabbit", "robot 2"]);
  assert.deepEqual(plagg.filter((p) => p.tacker).map((p) => p.id).sort(), ["keps", "kockmossa", "strahatt", "tomtemossa", "vikinghjalm", "vintermossa"]);
  for (const { namn, spetsar } of figurer) for (const d of spetsar?.() ?? []) assert.ok(d.led === "huvud" && (d.kant > 0 || d.farg === BLACK), namn);
});
