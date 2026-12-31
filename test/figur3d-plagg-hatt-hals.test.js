// Figurerna i 3D (#1036): hattarna och halssakerna mot kropparna. Armarna går fria från det som sitter runt halsen, inget är
// löst, undersidan är hattens och hatten sitter på huvudet. Likheten med dagens bild granskas på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { BLACK } from "../src/figur3d/delar.js";
import { HATT } from "../src/figur3d/fasten.js";
import { insida } from "../src/figur3d/hattar.js";
import { kroppYta, normaler } from "../src/figur3d/nat.js";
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
        // Spöket har ingen hals, och armen ligger tätt mot tofsarna.
        if (varst > (namn === "hw-av-spoke" ? 2 : 1.2)) fel.push(`${namn} ${id} ${arm}: ${varst.toFixed(1)} ${nar}`);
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
