// ============================================================================
// Fråga klassen (#951): admin/sync-fraga-karna.mjs kopierar kärnan till
// Klassrumsverktyget – exakt de sju filerna, med commit-raden överst – och
// vägrar om en fil importerar något utanför listan.
// Ren Node: node --test test/fraga-karna-sync.test.js
// ============================================================================

import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FILER, MAL, SRC, driftedFiles, importer, syncAll, utanforListan } from "../admin/sync-fraga-karna.mjs";
import { sammanstallFragestund, validateFragestund } from "../src/fraga/fraga-modell.js";
import { egetRepo, git, utanGit } from "./helpers/eget-repo.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SKRIPT = "admin/sync-fraga-karna.mjs";
const SJU = [
  "delat.js", "fraga-modell.js", "fragetyper.js", "ordmoln.js", "typer/onska.js", "typer/rosta.js", "typer/skala.js",
];

let dir;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "fraga-karna-")); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

const kor = (rot, ...arg) => spawnSync(process.execPath, [join(rot, SKRIPT), ...arg], { encoding: "utf8", env: utanGit() });
const filerI = (d) => readdirSync(d, { recursive: true }).filter((f) => statSync(join(d, f)).isFile()).sort();

describe("kopieringen", () => {
  it("exakt de sju filerna, commit-raden först och resten oförändrat", () => {
    const r = kor(ROOT, dir);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(filerI(dir), SJU.map((f) => `${MAL}/${f}`));
    const commit = git(ROOT, "rev-parse", "--short", "HEAD");
    for (const f of SJU) {
      assert.equal(
        readFileSync(join(dir, MAL, f), "utf8"),
        `// KOPIA från pluggportalen ${commit} – ändra inte här\n${readFileSync(join(SRC, f), "utf8")}`,
        f,
      );
    }
  });
  it("kopian går att ladda och räknar som källan", async () => {
    syncAll(dir, "abc1234");
    writeFileSync(join(dir, "package.json"), '{ "type": "module" }');
    const kopia = await import(pathToFileURL(join(dir, MAL, "fraga-modell.js")));
    const { fragor } = validateFragestund({
      classId: "4a",
      fragor: [{ typ: "rosta", text: "A eller B?", alternativ: ["A", "B"] }, { typ: "onska", text: "Vad?" }, { typ: "skala", text: "Hur?" }],
    }).value;
    const svar = [{ svar: { f1: [0], f2: ["Film!"], f3: 4 } }, { svar: { f1: [1], f2: ["film"], f3: 2 } }];
    assert.equal(sammanstallFragestund(fragor, svar).antalSvar, 2);
    assert.deepEqual(kopia.sammanstallFragestund(fragor, svar), sammanstallFragestund(fragor, svar));
  });
  it("utan sökväg eller med en okänd flagga: användning, exit 1", () => {
    for (const arg of [[], ["--check"], ["--chek"], [dir, "--chek"]]) {
      const r = kor(ROOT, ...arg);
      assert.equal(r.status, 1, arg.join(" "));
      assert.match(r.stderr, /Användning/);
    }
    assert.deepEqual(filerI(dir), []);
  });
});

describe("git i testerna skriver bara i en egen temporär mapp (#999)", () => {
  it("utanGit tar bort alla GIT_*, och egetRepo vägrar utanför den temporära mappen", () => {
    assert.deepEqual(utanGit({ PATH: "/bin", GIT_DIR: "/a", GIT_WORK_TREE: "/b", GIT_CONFIG_COUNT: "1", DIGIT_X: "kvar" }), { PATH: "/bin", DIGIT_X: "kvar" });
    assert.throws(() => egetRepo("/"), /ingen temporär mapp/);
    assert.throws(() => egetRepo(tmpdir()), /ingen temporär mapp/);
  });
  it("inget test kör git init, commit eller config på egen hand", () => {
    const test = join(ROOT, "test");
    const egna = filerI(test).filter((f) => /\.(m?js|sh)$/.test(f) && f !== "helpers/eget-repo.js" && f !== "fraga-karna-sync.test.js")
      .filter((f) => /["'`]git["'`],\s*\[[^\]]*["'](init|commit|config)["']|["'`;&|]\s*git (-\S+ \S+ )*(init|commit|config)\b/.test(readFileSync(join(test, f), "utf8")));
    assert.deepEqual(egna, []);
  });
});

describe("--check", () => {
  it("godkänner en synkad kopia även från en äldre commit; fäller en ändrad eller saknad fil", () => {
    assert.deepEqual(driftedFiles(dir), FILER);
    assert.equal(kor(ROOT, dir, "--check").status, 1);
    assert.deepEqual(filerI(dir), [], "--check skriver inget");
    syncAll(dir, "abc1234");
    assert.equal(kor(ROOT, dir, "--check").status, 0);
    appendFileSync(join(dir, MAL, "ordmoln.js"), "// ändrad\n");
    rmSync(join(dir, MAL, "typer/skala.js"));
    writeFileSync(join(dir, MAL, "delat.js"), readFileSync(join(SRC, "delat.js"), "utf8"));
    assert.deepEqual(driftedFiles(dir), ["delat.js", "ordmoln.js", "typer/skala.js"]);
    const r = kor(ROOT, dir, "--check");
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ordmoln\.js/);
  });
});

describe("importer utanför listan", () => {
  it("kärnan importerar bara sig själv", () => {
    assert.deepEqual([...FILER].sort(), SJU);
    assert.deepEqual(utanforListan(), []);
    assert.ok(importer(readFileSync(join(SRC, "fragetyper.js"), "utf8")).includes("./typer/rosta.js"));
  });
  it("skriptet vägrar: exit 1 och inget skrivs", () => {
    const rot = join(dir, "pluggportalen");
    const mal = join(dir, "classroom");
    cpSync(join(ROOT, SKRIPT), join(rot, SKRIPT));
    cpSync(SRC, join(rot, "src/fraga"), { recursive: true });
    // Sist i listan: filerna före får inte hinna skrivas.
    appendFileSync(join(rot, "src/fraga/fraga-modell.js"), 'import { db } from "../firebase-config.js";\n');
    egetRepo(rot);
    const r = kor(rot, mal);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /fraga-modell\.js → \.\.\/firebase-config\.js/);
    assert.equal(existsSync(mal), false);
  });
  it("hittar alla sorters import", () => {
    const src = join(dir, "fraga");
    const utanfor = (rad) => {
      cpSync(SRC, src, { recursive: true });
      appendFileSync(join(src, "typer/skala.js"), `\n${rad}\n`);
      return utanforListan(src);
    };
    for (const [rad, vad] of [
      ['import "../fraga-data.js";', "../fraga-data.js"],
      ['import {\n  a,\n  b,\n} from "../../ui.js";', "../../ui.js"],
      ['export * from "./ny.js";', "./ny.js"],
      ["import x from 'lodash';", "lodash"],
      ['import { y } from "https://www.gstatic.com/firebasejs/x.js";', "https://www.gstatic.com/firebasejs/x.js"],
      ['const m = await import("../fraga-csv.js");', "../fraga-csv.js"],
      ["const m = await import(`./${namn}.js`);", "import(`./${namn}.js`)"],
      ['import { h } from "./delat.js";', "./delat.js"], // fel mapp: typer/delat.js finns inte
    ]) assert.deepEqual(utanfor(rad), [`typer/skala.js → ${vad}`], rad);
    assert.deepEqual(utanfor('// import "../ui.js"\n/* import("../ui.js") */\nimport { klipp } from "../delat.js";'), []);
  });
});
