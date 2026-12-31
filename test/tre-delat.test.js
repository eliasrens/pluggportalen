// Enhetstester: de delade 3D-modulerna i src/tre/ (#955, utbrutna ur Kurragömma).
//   • nivån sparas på spelets egen nyckel – två spel skriver inte över varandra
//   • Kurragömma sparar och läser på pp:kg:niva
//   • inget i src/tre/ importerar från Kurragömma (som kan komma att tas bort) eller äventyren (#966)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { lasSparadNiva, sparaNiva } from "../src/tre/niva.js";

const TRE = "src/tre";
const filer = readdirSync(TRE).filter((n) => n.endsWith(".js"));

describe("sparad nivå med valbar nyckel (src/tre/niva.js)", () => {
  it("två spel med olika nycklar skriver inte över varandra", () => {
    const lager = new Map();
    const storage = { getItem: (k) => (lager.has(k) ? lager.get(k) : null), setItem: (k, v) => lager.set(k, v) };
    sparaNiva(storage, "pp:kg:niva", 2);
    assert.equal(lasSparadNiva(storage, "pp:aventyr:niva"), null, "det andra spelet har inget val än");
    sparaNiva(storage, "pp:aventyr:niva", 0);
    assert.equal(lasSparadNiva(storage, "pp:kg:niva"), 2);
    assert.equal(lasSparadNiva(storage, "pp:aventyr:niva"), 0);
    assert.deepEqual([...lager], [["pp:kg:niva", "2"], ["pp:aventyr:niva", "0"]]);
  });

  it("kg-scen.js läser och sparar med sin egen nyckel", () => {
    const src = readFileSync("src/live/formats/kurragomma/scen/kg-scen.js", "utf8");
    assert.match(src, /NIVA_NYCKEL = "pp:kg:niva"/);
    assert.match(src, /lasSparadNiva\(lagret, NIVA_NYCKEL\)/);
    assert.match(src, /sparaNiva\(lagret, NIVA_NYCKEL, aktuellNiva\)/);
  });
});

describe("filerna i src/tre/", () => {
  it("importerar inget från Kurragömma eller äventyren", () => {
    assert.ok(filer.includes("avatar-bild.js") && filer.includes("niva.js") && filer.includes("figur.js") && filer.includes("vakt.js"));
    for (const n of [...filer, "../helskarmsram.js", "../nytt-tryck.js"]) {
      const src = readFileSync(join(TRE, n), "utf8");
      const sokvagar = [...src.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]);
      assert.deepEqual(sokvagar.filter((s) => /kurragomma|\/kg-|adventure/.test(s)), [], n);
    }
  });

  it("ingen fil över 400 rader och inga emojier från Emoji 13+", () => {
    const ny = (cp) => cp >= 0x1fa70 && cp <= 0x1faff;
    for (const n of filer) {
      const src = readFileSync(join(TRE, n), "utf8");
      assert.ok(src.split("\n").length <= 401, `${n} ≤ 400 rader`);
      assert.ok(![...src].some((c) => ny(c.codePointAt(0))), `${n}: Emoji 13+`);
    }
  });
});
