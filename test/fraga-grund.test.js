// ============================================================================
// Fråga klassen (#930, spec docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md §0, §7):
// bootgrafen – inget ur src/fraga/ laddas statiskt från app.js (#271), som
// test/prov-grund.test.js. Dessutom att modulerna som körs i Node (typerna,
// modellen, ordmolnet) inte drar in Firebase, och att reglerna och modellen
// är överens om frågornas id och gränserna.
// Ren Node: node --test test/fraga-grund.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FRAGA_IDS, STATUS, statusOvergangOk } from "../src/fraga/fraga-modell.js";
import { GRANS } from "../src/fraga/delat.js";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const FRAGA = join(SRC, "fraga");

/** Statiska importer (import/export … from) från en fil, rekursivt. */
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
    src = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const re = /\b(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?["'](\.[^"']+)["']/g;
    let m;
    while ((m = re.exec(src))) {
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
  it("src/fraga/ laddas aldrig statiskt från app.js", () => {
    const seen = statiskGraf(join(SRC, "app.js"));
    const fraga = [...seen].filter((f) => f.startsWith(FRAGA + "/"));
    assert.deepEqual(fraga, [], "src/fraga/ i den statiska bootgrafen");
    assert.equal(seen.size, 107, "bootgrafen ska vara kvar på 107 filer");
  });
  it("ingen fil utanför src/fraga/ importerar statiskt från den", () => {
    const filer = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
      const p = join(dir, d.name);
      if (d.isDirectory()) return p === FRAGA ? [] : filer(p);
      return p.endsWith(".js") ? [p] : [];
    });
    const statisk = /\b(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?["'][^"']*\/fraga\/[^"']+["']/;
    const fel = filer(SRC).filter((f) => statisk.test(readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")));
    assert.deepEqual(fel, [], "statisk import av src/fraga/ – använd import()");
  });
  it("typerna, modellen och ordmolnet drar inte in Firebase (testbara i Node)", () => {
    const graf = statiskGraf(join(FRAGA, "fraga-modell.js"));
    for (const f of graf) assert.ok(f.startsWith(FRAGA + "/"), `${f} utanför src/fraga/`);
    for (const f of graf) assert.doesNotMatch(readFileSync(f, "utf8"), /gstatic\.com|firebase-config/, f);
  });
});

describe("modellen speglar firestore.rules", () => {
  const rules = readFileSync(join(SRC, "..", "firestore.rules"), "utf8");
  const block = rules.slice(rules.indexOf("FRÅGA KLASSEN"), rules.indexOf("// Allt annat nekas."));
  it("frågornas id f1 … f10 är exakt svarets tillåtna nycklar", () => {
    const lista = FRAGA_IDS.map((id) => `'${id}'`).join(", ");
    assert.ok(block.includes(`s.keys().hasOnly([${lista}])`), "hasOnly-listan i fkSvarMapOk");
    for (const id of FRAGA_IDS) assert.ok(block.includes(`(!('${id}' in s) || fkVardeOk(s.${id}))`), id);
    assert.equal(FRAGA_IDS.length, GRANS.fragor);
  });
  it("gränserna: titel 1–80, 1–10 frågor, skala 1–5, 8 alternativ, 3 önskningar", () => {
    assert.match(block, /d\.titel\.size\(\) >= 1 && d\.titel\.size\(\) <= 80/);
    assert.match(block, /d\.fragor\.size\(\) >= 1 && d\.fragor\.size\(\) <= 10/);
    assert.match(block, /v in \[1, 2, 3, 4, 5\]/);
    assert.match(block, /v\.hasOnly\(\[0, 1, 2, 3, 4, 5, 6, 7\]\)/);
    assert.match(block, /v\.size\(\) <= 3 &&/);
    assert.equal(GRANS.titel, 80);
    assert.equal(GRANS.maxAlternativ, 8);
    assert.equal(GRANS.onskningar, 3);
    assert.equal(GRANS.skalaMax, 5);
  });
  it("statusflödet: forberedd → oppen → stangd → oppen", () => {
    assert.match(block, /fore == 'forberedd' && efter == 'oppen'/);
    assert.match(block, /fore == 'oppen' && efter == 'stangd'/);
    assert.match(block, /fore == 'stangd' && efter == 'oppen'/);
    const { FORBEREDD: F, OPPEN: O, STANGD: S } = STATUS;
    assert.ok(statusOvergangOk(F, O));
    assert.ok(statusOvergangOk(O, S));
    assert.ok(statusOvergangOk(S, O));
    assert.ok(statusOvergangOk(O, O));
    assert.ok(!statusOvergangOk(F, S));
    assert.ok(!statusOvergangOk(S, F));
    assert.ok(!statusOvergangOk(O, F));
  });
});
