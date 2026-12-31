// Figurerna i 3D (#1036): hattarna och halssakerna mot kropparna. Armarna går fria från det som sitter runt halsen, inget är
// löst, undersidan är hattens och hatten sitter på huvudet. Likheten med dagens bild granskas på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { BLACK } from "../src/figur3d/delar.js";
import { HATT } from "../src/figur3d/fasten.js";
import { medUppstick, stickUt } from "../src/figur3d/genom.js";
import { insida } from "../src/figur3d/hattar.js";
import { normaler } from "../src/figur3d/nat.js";
import { urBild } from "../src/figur3d/plaggbild.js";
import { REGISTER } from "../src/figur3d/register.js";
import { stallning } from "../src/figur3d/rorelser.js";
import { avstand, franArmen, minus } from "./helpers/figur3d-avstand.js";
import { BILDYTOR, GOMDA } from "./helpers/figur3d-bildytor.js";
import { synligYta } from "./helpers/figur3d-synligt.js";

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
  // Den breda boan ligger utanpå plattorna. Halsdukarna är smalare och ligger mellan dem, som i dagens bild.
  for (const [namn, ut] of [["robot kraft", 30], ["robot 2", 26.5]]) {
    const boa = bar(namn, "fjaderboa").filter((d) => d.farg !== BLACK).flatMap((d) => d.nat.pos).filter(([x, y, z]) => Math.hypot(x - 50, z) > ut && y < 63);
    assert.ok(boa.length > 20, `${namn}: boan syns utanför plattorna`);
  }
  const kraft = figur("robot kraft"), plattor = kraft.delar(kraft.matt).filter((d) => d.farg === "#6E87A8" && d.led === "bal" && d.kant && Math.max(...d.nat.pos.map((p) => p[1])) < 63.5);
  assert.equal(plattor.length, 2);
  for (const id of ["halsduk", "jul-stickad-halsduk", "myst-prickscarf", "slips", "hw-vampyrkrage", "fluga"]) {
    const ut = bar("robot kraft", id).filter((d) => d.kant).flatMap((d) => d.nat.pos).filter(([x, y]) => Math.abs(x - 50) > 19 && y < 62);
    assert.ok(ut.length === 0 || inne(ut.map(([x, y, z]) => [x, y, z]), plattor) > 0, `${id} ligger på plattorna`);
    assert.ok(Math.max(0, ...ut.map(([, , z]) => Math.abs(z))) < 17, `${id} sticker ut framför plattorna`);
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

/** Huvudet tar över där det är bredare än hatten: där räknas inget, varken i bilden eller i 3D. */
const utanforHuvudet = (namn) => (x, y) => y < 22 && ({
  "robot 2": !(x >= 22.9 && x <= 77.1 && y >= 11.9), "robot vass": !(x >= 19.9 && x <= 80.1 && y >= 8.9),
}[namn] ?? Math.hypot(x - 50, y - 36) >= 23);

test("öron, horn, antenner och tofsar som syns tydligt bredvid hatten i dagens bild syns i 3D också", () => {
  const fel = [];
  for (const [namn, ytor] of Object.entries(BILDYTOR)) {
    const f = figur(namn), kropp = f.delar(f.matt).filter((d) => d.led === "huvud" && !d.uppstick);
    for (const [id, bild] of Object.entries(ytor)) {
      const hatt = hattar.find((h) => h.id === id), antal = hatt.delar(f.matt).length, alla = medUppstick(f, hatt, f.matt);
      const syns = synligYta(kropp, alla.slice(0, antal), alla.slice(antal).filter((d) => d.uppstick), utanforHuvudet(namn));
      if (syns < 0.6 * bild) fel.push(`${namn} ${id}: ${syns} av ${bild}`);
    }
  }
  assert.deepEqual(fel, []);
});

test("det som inte syns i dagens bild är borta under hatten, från alla håll", () => {
  const gomda = {};
  for (const { namn, matt, delar } of figurer) {
    const uppe = delar(matt).filter((d) => d.uppstick);
    for (const h of uppe.length ? hattar : []) if (uppe.every((d) => !stickUt(d, h, matt))) (gomda[namn] ??= []).push(h.id);
  }
  assert.deepEqual(gomda, GOMDA);
  // Snett och från sidan också: bara hatten ritas, utan delen och utan streck. Kroppen hoppar över delen när en hatt är på.
  for (const [namn, ids] of Object.entries(GOMDA)) for (const id of ids) {
    const f = figur(namn), h = hattar.find((x) => x.id === id);
    assert.equal(medUppstick(f, h, f.matt).length, h.delar(f.matt).length, `${namn} ${id}`);
  }
  // Enhörningens horn är borta där hatten täcker det. Öronen är kvar.
  const enhorning = figur("unicorn"), horn = (id) => medUppstick(enhorning, hattar.find((h) => h.id === id), enhorning.matt).filter((d) => d.uppstick && d.farg === "#F7C948").length;
  assert.deepEqual(["partyhatt", "kockmossa", "hw-pumpahuvud", "hw-kattoron"].map(horn), [0, 0, 0, 1]);
  // Taggrobotens mittagg syntes som en prick under partyhattens boll. Sidotaggarna är kvar.
  const vass = figur("robot vass"), taggar = medUppstick(vass, hattar.find((h) => h.id === "partyhatt"), vass.matt).filter((d) => d.uppstick);
  assert.equal(taggar.length, 2);
  for (const d of taggar) assert.ok(d.nat.pos.every(([x]) => Math.abs(x - 50) > 8));
});

test("delar som sticker ut skärs av vid hatten, så att inget av dem ligger kvar inne i den", () => {
  for (const [namn, id] of [["dragon", "tomtemossa"], ["bjorn", "tomtemossa"], ["fox", "krona"], ["mouse", "kockmossa"]]) {
    const f = figur(namn), h = hattar.find((x) => x.id === id), hatten = h.delar(f.matt).filter((d) => d.kant), uppe = medUppstick(f, h, f.matt).filter((d) => d.uppstick && d.kant);
    assert.ok(uppe.length === 2, `${namn} ${id}`);
    for (const d of uppe) assert.ok(inne(d.nat.pos, hatten) < 0.3, `${namn} ${id}: ${inne(d.nat.pos, hatten).toFixed(2)} in i hatten`);
  }
});

test("där en del går genom hatten går strecket hela vägen runt, och ringarna kostar högst 4 000 trianglar", () => {
  for (const namn of ["deer", "dragon", "robot 2"]) for (const id of ["tomtemossa", "vintermossa", "strahatt"]) {
    const f = figur(namn), h = hattar.find((x) => x.id === id), ringar = medUppstick(f, h, f.matt).slice(h.delar(f.matt).length).filter((d) => !d.uppstick);
    if (namn !== "robot 2") assert.ok(ringar.length >= 2, `${namn} ${id}`); // Megarobotens pinne är svart och behöver inget streck
    for (const { nat: { pos } } of ringar) assert.ok(Math.hypot(...minus(pos[0], pos.at(-1))) < 4, `${namn} ${id}: strecket är öppet`); // rörets två ändar, som är runda
  }
  for (const f of figurer) for (const h of hattar) {
    const alla = medUppstick(f, h, f.matt), ringar = alla.slice(h.delar(f.matt).length).filter((d) => !d.uppstick);
    const n = ringar.reduce((s, d) => s + d.nat.tri.length, 0);
    assert.ok(n <= 4000, `${f.namn} ${h.id}: ${n}`);
  }
});
