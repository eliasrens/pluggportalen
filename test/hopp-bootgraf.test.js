// Havshoppet (#968): bootgrafen (#271) och husets regler för src/hopp/.
// Ren Node: node --test test/hopp-bootgraf.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "../src");
const filer = (mapp) => readdirSync(mapp).flatMap((f) => {
  const p = join(mapp, f);
  return statSync(p).isDirectory() ? filer(p) : [p];
});
const HOPP_MAPP = join(SRC, "hopp");
const statiska = (fil) => {
  const kod = readFileSync(fil, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  return [...kod.matchAll(/\b(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?["'](\.[^"']+)["']/g)].map((m) => resolve(dirname(fil), m[1]));
};

test("src/hopp/ finns inte i bootgrafen, och ingen fil utanför importerar den statiskt", () => {
  const sedda = new Set([join(SRC, "app.js")]);
  for (const fil of sedda) for (const f of statiska(fil)) sedda.add(f);
  assert.ok(sedda.size > 50, "grafen hittades");
  assert.deepEqual([...sedda].filter((f) => f.startsWith(HOPP_MAPP)), []);
  for (const fil of filer(SRC).filter((f) => f.endsWith(".js") && !f.startsWith(HOPP_MAPP) && !f.includes("/vendor/")))
    assert.ok(!statiska(fil).some((f) => f.startsWith(HOPP_MAPP)), relative(SRC, fil));
});

test("filerna i src/hopp/ är under 400 rader och importerar inte från äventyret. Scenen och three laddas lat", () => {
  for (const fil of filer(HOPP_MAPP)) {
    assert.ok(readFileSync(fil, "utf8").split("\n").length < 400, fil);
    assert.ok(!statiska(fil).some((f) => f.includes("/adventure/")), fil);
  }
  assert.ok(!statiska(join(HOPP_MAPP, "hopp-spel.js")).some((f) => f.endsWith("hopp-scen-tre.js")));
});
