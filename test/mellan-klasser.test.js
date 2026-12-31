// MELLAN_KLASSER (src/gamemode-visibility.js, #1011): det enda stället som styr vyerna
// över klassgränsen. Varje del går att slå på för sig, och ingen annan vy följer med.
// Kör: node --test test/mellan-klasser.test.js

import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";

installeraFirebaseStubbe();
const { MELLAN_KLASSER, visar } = await import("../src/gamemode-visibility.js");
const { startsidaHtml } = await import("../src/hitta-ratt/hr-start-vy.js");
const { flikarFor } = await import("../src/matchdagen/md-app.js");
const { listFormats, requireFormat } = await import("../src/live/formats/index.js");
const { liveFormatChoices } = await import("../src/teacher-role-core.js");
const { valbart } = await import("../src/live/live-setup-fields.js");

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const las = (f) => readFileSync(join(SRC, f), "utf8");
const DELAR = ["grannbyar", "besok", "topplistor", "utmaningar", "live"];

afterEach(() => { delete globalThis.__PP_MELLAN_KLASSER; });

/** Det som går att räkna ut utan DOM: vilka vyer som visas just nu. */
const vyer = () => ({
  topplistor: [/hr-topplistor-knapp/.test(startsidaHtml([])), flikarFor(null).some(([id]) => id === "topplista")],
  live: [liveFormatChoices(listFormats(), null).some((f) => f.id === "klassmatch"), valbart(requireFormat("meteorstorm")).maxClasses > 1],
});

test("allt är av som standard, och en okänd del är av", () => {
  assert.deepEqual(Object.keys(MELLAN_KLASSER).sort(), [...DELAR].sort());
  for (const del of [...DELAR, "okand"]) assert.equal(visar(del), false, del);
  assert.deepEqual(vyer(), { topplistor: [false, false], live: [false, false] });
});

test("varje del slås på för sig", () => {
  for (const del of DELAR) {
    globalThis.__PP_MELLAN_KLASSER = { [del]: true };
    assert.deepEqual(DELAR.filter(visar), [del]);
    for (const [namn, synliga] of Object.entries(vyer())) assert.deepEqual(synliga, [namn === del, namn === del], `${namn} när ${del} är på`);
  }
});

test("adresserna till andra klassers byar och hus går till egna byn när delen är av", () => {
  const app = las("app.js");
  for (const [vag, del, niva] of [["skolan", "grannbyar", "skola"], ["grannby", "grannbyar", "grannby"], ["grannhus", "besok", "grannhus"]]) {
    assert.ok(app.includes(`"/elev/${vag}": () => (visar("${del}") ? pageElevVarld("${niva}") : go("#/elev/by"))`), vag);
  }
  assert.match(las("pages-varld.js"), /const flerByar = visar\("grannbyar"\) && /);
  // Rummet: kontrollen av klasskamrat kommer före första läsningen av den andra eleven.
  const rum = las("pages-klasskamrat.js");
  const kontroll = rum.indexOf('if (!visar("besok"))');
  assert.ok(kontroll > 0 && kontroll < rum.indexOf("data.getStudentData(otherId)"));
});

test("Mattematchens panel: klassens lista utan flikar, Klasskampen följer utmaningar", () => {
  const panel = las("tavling/mm-panels.js");
  assert.match(panel, /visar\("topplistor"\) \? loadTop25\(id\) : loadKlassTopp\(id, participatingClassIds\)/);
  assert.match(panel, /const kamp = visar\("utmaningar"\);/);
});

test("ingen vy har en egen brytare: konstanten finns bara i gamemode-visibility.js", () => {
  const filer = (dir) => readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? filer(p) : f.endsWith(".js") ? [p] : [];
  });
  const kod = (f) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.deepEqual(filer(SRC).filter((f) => /MELLAN_KLASSER/.test(kod(f))).map((f) => f.slice(SRC.length)), ["gamemode-visibility.js"]);
  const delar = new Set(filer(SRC).flatMap((f) => [...kod(f).matchAll(/\bvisar\("(\w+)"\)/g)].map((m) => m[1])));
  assert.deepEqual([...delar].sort(), [...DELAR].sort(), "alla delar används, inga andra namn");
});
