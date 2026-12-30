// ============================================================================
// Rummet i 3D (#1010): recepten, reservbilderna och husets regler för src/rum3d/.
// Kör: node --test test/rum3d-recept.test.js   (listan över saker utan recept skrivs ut)
// ============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

installeraFirebaseStubbe();
installeraWebbStubbe();
await (await import("../src/art-items.js")).loadCollectionArt();
const { rumsvaror } = await import("./helpers/rum3d-elev.js");
const { GRUPPER, arKand, harRecept, receptFor } = await import("../src/rum3d/recept.js");
const { bildMatt, sakSvg, svgForm } = await import("../src/rum3d/rum-bild.js");

const ALLA = Object.entries(GRUPPER).flatMap(([grupp, saker]) => Object.entries(saker).map(([id, r]) => ({ grupp, id, r })));
// Skissens katalog. Med fönstret och dörren är det rummet i skissen.
const SKISSEN = ["soffa", "fatolj", "tv", "lampa", "matta", "bokhylla", "sittpuff", "sang", "byra", "nattduksbord", "skrivbord", "matbord",
  "stol", "kylskap", "krukvaxt", "dator", "nallebjorn", "lavalampa", "akvarium", "tavla", "vaggklocka", "poster-varld", "fonster", "dorr"];

test("alla saker i butiken som kan stå i ett rum har mått i en gruppfil", () => {
  assert.equal(rumsvaror().map((v) => v.id).filter((id) => !arKand(id)).join(), "");
  for (const id of ["hrpokal-varlden", "hrpokal-schack-kung", "mystery-egg"]) assert.ok(arKand(id), id);
});

test("ingen sak finns i två grupper", () => {
  const ids = ALLA.map((s) => s.id);
  assert.equal(ids.filter((id, i) => ids.indexOf(id) !== i).join(), "");
});

test("skissens saker har recept. Alla som saknar recept skrivs ut", (t) => {
  assert.equal(SKISSEN.filter((id) => !harRecept(id)).join(), "");
  const saknar = ALLA.filter((s) => !s.r.delar).map((s) => s.id);
  t.diagnostic(`${saknar.length} av ${ALLA.length} saknar recept: ${saknar.join(", ")}`);
  for (const id of saknar) assert.match(sakSvg(id), /^<svg[^>]* viewBox="/, `${id} har en bild att stå med`);
});

test("recepten har rätt form: mått, sort, färger och delar", () => {
  for (const { id, r } of ALLA) {
    const { yta, hojd, sort = "golv", bord, lyser, sitt, delar } = r;
    assert.ok(yta.length === 2 && yta.every((v) => v >= 0 && v % 0.5 === 0), `${id}: ytan går i halvmeter`);
    assert.ok(yta[0] > 0 && (sort === "vagg" ? yta[1] === 0 || !delar : yta[1] > 0), `${id}: yta ${yta}`);
    assert.ok(hojd > 0 && hojd <= 3, `${id}: höjd ${hojd}`);
    assert.ok(["golv", "matta", "vagg", "smasak"].includes(sort), `${id}: ${sort}`);
    for (const tal of [bord, lyser, sitt?.[0]]) assert.ok(tal === undefined || (tal > 0 && tal <= hojd), `${id}: ${tal} är högre än saken`);
    for (const { form, matt, farg, pos } of delar ?? []) {
      assert.equal(matt.length, { lada: 3, cyl: 3, kula: 1 }[form], `${id}: ${form}`);
      assert.match(farg, /^#[0-9a-f]{6}$/, `${id}: ${farg}`);
      assert.ok([...matt, ...pos].every(Number.isFinite), `${id}: ${matt} ${pos}`);
    }
  }
});

test("en okänd sak blir ett paket med mått, aldrig ingenting", () => {
  for (const id of ["sak-fran-framtiden", "toString", "constructor", ""]) {
    assert.ok(!arKand(id) && !harRecept(id), id);
    assert.match(sakSvg(id), /^<svg/);
    assert.ok(receptFor(id).hojd > 0);
  }
});

test("den platta bilden får plats i sakens mått och behåller formen", () => {
  for (const { id, r } of ALLA.filter((s) => !s.r.delar && s.r.sort !== "matta")) {
    const form = svgForm(sakSvg(id)), { b, h } = bildMatt(receptFor(id), form);
    assert.ok(h <= r.hojd + 1e-9 && b <= Math.max(...r.yta) + 1e-9, `${id}: ${b} × ${h}`);
    assert.ok(Math.abs(b / h - form) < 1e-9, id);
  }
});

const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src");
const MAPP = join(SRC, "rum3d");
const filer = (mapp) => readdirSync(mapp).flatMap((f) => (statSync(join(mapp, f)).isDirectory() ? filer(join(mapp, f)) : [join(mapp, f)]));
const statiska = (fil) => {
  const kod = readFileSync(fil, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  return [...kod.matchAll(/\b(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?["'](\.[^"']+)["']/g)].map((m) => resolve(dirname(fil), m[1]));
};
const graf = (start) => {
  const sedda = new Set([start]);
  for (const fil of sedda) for (const f of statiska(fil)) sedda.add(f);
  return [...sedda].map((f) => relative(SRC, f));
};

test("3D-rummet finns inte i bootgrafen, och ingen fil utanför importerar det statiskt", () => {
  const boot = graf(join(SRC, "app.js"));
  assert.ok(boot.length > 50, "grafen hittades");
  assert.equal(boot.filter((f) => f.startsWith("rum3d/")).join(), "");
  for (const fil of filer(SRC).filter((f) => f.endsWith(".js") && !f.startsWith(MAPP) && !f.includes("/vendor/")))
    assert.ok(!statiska(fil).some((f) => f.startsWith(MAPP)), relative(SRC, fil));
});

test("scenen och three laddas lat, filerna är under 400 rader och alla importer finns", () => {
  const ladda = graf(join(MAPP, "rum-ladda.js"));
  assert.equal(ladda.filter((f) => f.startsWith("vendor/") || f.endsWith("rum-scen.js")).join(), "");
  for (const fil of filer(MAPP)) {
    assert.ok(readFileSync(fil, "utf8").split("\n").length < 400, fil);
    for (const f of statiska(fil)) assert.ok(existsSync(f), `${relative(SRC, fil)} importerar ${f}`);
  }
});
