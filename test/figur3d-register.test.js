// Figurerna i 3D (#1032): registret mot appens kataloger, recepten som rena tal, den enklare formen och laddningen.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { TESTREGISTER } from "../preview/figurer-3d/testplagg.js";
import { AVATARS, DEFAULT_AVATAR } from "../src/avatars.js";
import { LEDER, PER_METER } from "../src/figur3d/delar.js";
import { medDetalj } from "../src/figur3d/nat.js";
import { REGISTER, STANDARD, saknasI3d } from "../src/figur3d/register.js";
import { RORELSER, stallning } from "../src/figur3d/rorelser.js";
import { HW_KOSTYMER_KATALOG } from "../src/halloween/hw-kostymer.js";
import { JUL_KOSTYMER_KATALOG } from "../src/jul/jul-kostymer.js";
import { KOP_AVATARER, SHOP_ITEMS } from "../src/shop-items.js";
import { HOJD } from "../src/tre/figur.js";
import { SAKNAS } from "./helpers/figur3d-saknas.js";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src");
const PLATSER = ["hatt", "ansikte", "hals", "hand", "rygg"];
const plagg = [...SHOP_ITEMS.filter((it) => it.category === "klader"), ...HW_KOSTYMER_KATALOG, ...JUL_KOSTYMER_KATALOG];
const figurer = [...Object.keys(AVATARS), ...KOP_AVATARER.map((it) => it.id)];

test("alla figurer och plagg i katalogerna: det som saknar 3D är exakt det som står i listan", (t) => {
  assert.ok(figurer.length >= 42 && plagg.length >= 70, "katalogerna är lästa");
  const saknas = { figurer: figurer.filter((id) => saknasI3d(id).length) };
  for (const plats of PLATSER) saknas[plats] = plagg.filter((it) => it.slot === plats && saknasI3d(null, [it.id]).length).map((it) => it.id);
  assert.equal(plagg.filter((it) => !PLATSER.includes(it.slot)).length, 0, "ett plagg på en okänd plats");
  for (const [namn, ids] of Object.entries(saknas)) {
    t.diagnostic(`${namn}: ${ids.length} saknar 3D: ${ids.join(", ") || "inga"}`);
    assert.deepEqual([...SAKNAS[namn]].sort(), [...ids].sort(), `${namn}: uppdatera test/helpers/figur3d-saknas.js`);
  }
  assert.deepEqual(Object.keys(SAKNAS).sort(), Object.keys(saknas).sort());
});

test("registret har bara id:n som finns i katalogerna, och varje plagg sitter på katalogens plats", async () => {
  assert.equal(STANDARD, DEFAULT_AVATAR);
  assert.equal(PER_METER, 120 / HOJD);
  for (const id of Object.keys(REGISTER.figurer)) assert.ok(figurer.includes(id), id);
  for (const [id, ladda] of Object.entries(TESTREGISTER.plagg)) {
    const it = plagg.find((p) => p.id === id);
    assert.ok(it, id);
    assert.equal((await ladda()).recept.plats, it.slot, id);
  }
});

const alltTal = (v) => (typeof v === "number" ? Number.isFinite(v) : Object.values(v).every(alltTal));
const antalTrianglar = (delar) => delar.reduce((s, d) => s + d.nat.tri.length * (d.kant ? 2 : 1), 0);
const recepten = (lador) => Promise.all(Object.entries(lador).map(async ([id, ladda]) => [id, (await ladda()).recept]));

test("alla figurer med alla plagg: riktiga hörn, leder som finns, och inom gränsen för trianglar", async (t) => {
  const klader = await recepten(TESTREGISTER.plagg);
  for (const [id, { matt, delar }] of await recepten(REGISTER.figurer)) {
    assert.deepEqual(Object.keys(matt.leder).sort(), Object.keys(LEDER).sort(), `${id}: leder`);
    const former = {};
    for (const [form, detalj] of [["hel", 1], ["enkel", 0.5]]) {
      const allt = medDetalj(detalj, () => [["kroppen", delar(matt)], ...klader.map(([p, r]) => [p, r.delar(matt)])]);
      for (const [namn, lista] of allt) for (const d of lista) {
        const vad = `${id}, ${namn}, ${form}`, antal = d.nat.pos.length;
        assert.ok(antal && d.nat.tri.length, `${vad}: tom del`);
        assert.ok(d.nat.pos.every((p) => p.length === 3 && alltTal(p)), `${vad}: hörn som inte är tal`);
        assert.ok(d.nat.tri.every((tr) => tr.every((i) => i >= 0 && i < antal)), `${vad}: triangel utan hörn`);
        for (const [led] of typeof d.led === "function" ? d.led(60) : [[d.led]]) assert.ok(led in matt.leder, `${vad}: leden ${led} saknas`);
        if (d.genom !== undefined) assert.equal(d.kant, 0, `${vad}: konturen syns genom en genomskinlig del`);
      }
      former[form] = allt.map(([namn, lista]) => [namn, antalTrianglar(lista)]);
      for (const [namn, antal] of former[form].slice(1)) assert.ok(antal <= { hel: 7000, enkel: 3200 }[form], `${namn}, ${form}: ${antal} trianglar`);
    }
    const [hel, enkel] = [former.hel[0][1], former.enkel[0][1]];
    t.diagnostic(`${id}: ${hel} trianglar, enklare ${enkel} (${Math.round((100 * enkel) / hel)} %)`);
    assert.ok(hel <= 13000, `${id}: ${hel} trianglar`);
    assert.ok(enkel <= 4000 && enkel < 0.35 * hel, `${id}, enklare form: ${enkel} trianglar`);
  }
});

test("alla figurer: varje rörelse ger riktiga ställningar", async () => {
  assert.equal(Object.keys(RORELSER).length, 6);
  for (const [id, { matt }] of await recepten(REGISTER.figurer)) for (const rorelse of Object.keys(RORELSER)) {
    for (let t = 0; t < 6; t += 0.13) assert.ok(alltTal(stallning(rorelse, t, matt, { langd: t })), `${id}: ${rorelse} vid ${t}`);
  }
});

// --- Laddningen -------------------------------------------------------------

const statiska = (fil) => {
  const kod = readFileSync(fil, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  return [...kod.matchAll(/\b(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?["'](\.[^"']+)["']/g)].map((m) => resolve(dirname(fil), m[1]));
};
function graf(start) {
  const sedda = new Set([join(SRC, start)]);
  for (const fil of sedda) for (const f of statiska(fil)) sedda.add(f);
  return [...sedda].map((f) => f.slice(SRC.length + 1));
}

test("modulen nås inte från appens startväg", () => {
  const start = graf("app.js");
  assert.ok(start.length > 50, "grafen hittades");
  assert.deepEqual(start.filter((f) => f.startsWith("figur3d/")), []);
});

test("svaret på vad som saknas laddar inget annat, och en figur drar inte in de andra", () => {
  assert.deepEqual(graf("figur3d/register.js"), ["figur3d/register.js"]);
  assert.deepEqual(graf("figur3d/figur3d.js").filter((f) => /vendor|figurer\/|plagg\/|avatars|shop-items/.test(f)), []);
  for (const mapp of ["figurer", "plagg"]) for (const fil of readdirSync(join(SRC, "figur3d", mapp))) {
    assert.deepEqual(graf(`figur3d/${mapp}/${fil}`).filter((f) => /\/(figurer|plagg)\//.test(f)), [`figur3d/${mapp}/${fil}`]);
    assert.ok(Object.hasOwn(REGISTER[mapp], fil.replace(".js", "")), `${mapp}/${fil} saknar en rad i registret`);
  }
});

test("filerna är under 400 rader", () => {
  const filer = ["figur3d", "figur3d/figurer", "figur3d/plagg", "../preview/figurer-3d"].map((m) => join(SRC, m));
  for (const mapp of filer) for (const fil of readdirSync(mapp).filter((f) => f.endsWith(".js"))) {
    assert.ok(readFileSync(join(mapp, fil), "utf8").split("\n").length < 400, fil);
  }
});
