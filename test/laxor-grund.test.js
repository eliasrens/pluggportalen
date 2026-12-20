// ============================================================================
// Läxor (#937, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §0 + §8): grunden.
//   • bootgrafen (#271): ingen fil i src/laxor/ laddas statiskt från app.js,
//     och grafen är kvar på 107 filer (som test/prov-grund.test.js)
//   • de rena modulerna (bilagetyper, veckans-laxor, laxa-validera, typerna)
//     importerar inget utanför src/laxor/ – Klassrumsverktyget ska kunna ta
//     veckans-laxor.js som den är (§0.1)
//   • Storage finns i firebase.json (regler + emulatorport) och deployas
//     felsäkert i deploy.yml
// Ren Node: node --test test/laxor-grund.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROT, "src");
const LAXOR = join(SRC, "laxor");

const utanKommentarer = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const STATISK = /\b(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?["'](\.[^"']+)["']/g;

/** Alla filer som nås med statiska import/export från start. */
function statiskGraf(start) {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const file = queue.shift();
    let src;
    try {
      src = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const m of utanKommentarer(src).matchAll(STATISK)) {
      const next = resolve(dirname(file), m[1]);
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

describe("bootgrafen (#271)", () => {
  it("src/laxor/ laddas aldrig statiskt från app.js", () => {
    const seen = statiskGraf(join(SRC, "app.js"));
    const laxor = [...seen].filter((f) => f.startsWith(LAXOR + "/"));
    assert.deepEqual(laxor, [], "src/laxor/ i den statiska bootgrafen");
    assert.equal(seen.size, 107, "bootgrafen ska vara kvar på 107 filer");
  });
});

describe("de rena modulerna", () => {
  const filer = ["bilagetyper.js", "veckans-laxor.js", "laxa-validera.js", "glosor-inklistring.js", "glosor-rattning.js",
    ...readdirSync(join(LAXOR, "typer")).filter((f) => f.endsWith(".js")).map((f) => `typer/${f}`)];
  it("importerar bara ur src/laxor/ (ingen DOM, ingen Firebase)", () => {
    for (const f of filer) {
      const graf = statiskGraf(join(LAXOR, f));
      const utanfor = [...graf].filter((x) => !x.startsWith(LAXOR + "/"));
      assert.deepEqual(utanfor, [], f);
      const src = utanKommentarer(readFileSync(join(LAXOR, f), "utf8"));
      assert.doesNotMatch(src, /\bdocument\.|\bwindow\.|firebase/, f);
    }
  });
  it("veckans-laxor.js har inga beroenden alls (§0.1, återanvänds i Klassrumsverktyget)", () => {
    assert.deepEqual([...statiskGraf(join(LAXOR, "veckans-laxor.js"))], [join(LAXOR, "veckans-laxor.js")]);
  });
});

describe("Storage i projektet", () => {
  const fb = JSON.parse(readFileSync(join(ROT, "firebase.json"), "utf8"));
  it("firebase.json: storage.rules och en egen emulatorport", () => {
    assert.equal(fb.storage.rules, "storage.rules");
    const portar = Object.values(fb.emulators).map((e) => e?.port).filter(Boolean);
    assert.equal(fb.emulators.storage.port, 9199);
    assert.equal(new Set(portar).size, portar.length, "ingen port används två gånger");
  });
  it("deploy.yml: storage-reglerna deployas felsäkert före Pages", () => {
    const yml = readFileSync(join(ROT, ".github/workflows/deploy.yml"), "utf8");
    const steg = yml.slice(yml.indexOf("- name: Deploya Storage-regler"));
    assert.ok(yml.includes("- name: Deploya Storage-regler"), "steget finns");
    assert.match(steg.slice(0, steg.indexOf("- name:", 10)), /continue-on-error: true/);
    assert.match(yml, /--only storage/);
    assert.ok(yml.indexOf("- name: Deploya Storage-regler") < yml.indexOf("- name: Deploya till Pages"), "före Pages");
  });
  it("test:rules:storage kör storage-testerna mot firestore + storage", () => {
    const s = JSON.parse(readFileSync(join(ROT, "package.json"), "utf8")).scripts;
    assert.match(s["test:rules:storage"], /--only firestore,storage/);
    assert.match(s["test:rules:storage"], /test\/storage-rules-laxor\.test\.js/);
    assert.match(s["test:rules"], /test\/firestore-rules-laxor\.test\.js/);
  });
});
