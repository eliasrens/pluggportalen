// ============================================================================
// Fråga klassen (#951): kopiera kärnan till Klassrumsverktyget
// (eliasrens/classroom), så att det räknar ihop svaren exakt som Pluggporten.
// Källan är alltid src/fraga/; kopian är genererad – redigera den aldrig.
//
//   src/fraga/<fil>  → <classroom>/js/vendor/pluggporten-fraga/<fil>
//
// Samma inbördes sökvägar, så importerna mellan filerna fungerar oförändrade.
// Överst i varje kopia står vilken commit den kommer från. Skriptet vägrar
// (exit 1, inget skrivs) om en fil importerar något utanför FILER – annars
// skulle kopian gå sönder i classroom. Bara src/fraga/delat.js KARNA_VERSION
// säger om en ändring påverkar sammanställningen.
//
//   npm run sync:fraga-karna -- <sökväg till classroom>
//   node admin/sync-fraga-karna.mjs <sökväg till classroom> --check
//       → exit 1 om en kopia saknas eller glidit (commit-raden jämförs inte)
// Tillägget: docs/TILLAGG_FRAGA_KLASSEN_KLASSRUMSVERKTYGET.md §3.
// ============================================================================

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SRC = join(ROOT, "src/fraga");
/** Kopians mapp i classroom. */
export const MAL = "js/vendor/pluggporten-fraga";
/** Kärnans filer, relativt src/fraga/ respektive MAL. */
export const FILER = [
  "delat.js", "ordmoln.js", "fragetyper.js", "typer/rosta.js", "typer/onska.js", "typer/skala.js", "fraga-modell.js",
];

const huvud = (commit) => `// KOPIA från pluggportalen ${commit} – ändra inte här\n`;
const HUVUD = /^\/\/ KOPIA från pluggportalen \S+ – ändra inte här\n/;

/**
 * Allt en fil importerar: import/export … from "x", import "x" och import("x").
 * En import() utan ren sträng ger källtexten (går inte att kontrollera → utanför).
 * Bara kommentarer som börjar raden tas bort – `//` kan annars vara en adress.
 */
export function importer(src) {
  const kod = src.replace(/^\s*\/\*[\s\S]*?\*\//gm, "").replace(/^\s*\/\/.*$/gm, "");
  return [
    ...[...kod.matchAll(/\b(?:from|import)\s*(["'])(.*?)\1/g)].map((m) => m[2]),
    ...[...kod.matchAll(/\bimport\s*\(\s*(?:(["'])(.*?)\1\s*\)|([^)\n]*))/g)].map((m) => m[2] ?? `import(${m[3]})`),
  ];
}

/** Importer som inte leder till en fil i FILER – "delat.js → ../auth.js". */
export function utanforListan(src = SRC) {
  return FILER.flatMap((f) => importer(readFileSync(join(src, f), "utf8"))
    .filter((i) => !/^\.\.?\//.test(i) || !FILER.includes(posix.join(posix.dirname(f), i)))
    .map((i) => `${f} → ${i}`));
}

/** Filer där kopian saknas, saknar commit-raden eller skiljer sig från källan. */
export function driftedFiles(classroom, src = SRC) {
  return FILER.filter((f) => {
    const d = join(classroom, MAL, f);
    if (!existsSync(d)) return true;
    const kopia = readFileSync(d, "utf8");
    return !HUVUD.test(kopia) || kopia.replace(HUVUD, "") !== readFileSync(join(src, f), "utf8");
  });
}

/** Kopierar kärnan. Kastar innan något skrivs om en fil importerar något utanför listan. */
export function syncAll(classroom, commit, src = SRC) {
  const fel = utanforListan(src);
  if (fel.length) throw new Error(`Kärnan importerar något utanför listan (${fel.join(", ")}) – inget kopierades.`);
  const kopior = FILER.map((f) => [join(classroom, MAL, f), huvud(commit) + readFileSync(join(src, f), "utf8")]);
  for (const [d, innehall] of kopior) {
    mkdirSync(dirname(d), { recursive: true });
    writeFileSync(d, innehall);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv.slice(2);
  const check = arg.includes("--check");
  const vagar = arg.filter((a) => a !== "--check");
  if (vagar.length !== 1 || vagar[0].startsWith("-")) {
    console.error("Användning: node admin/sync-fraga-karna.mjs <sökväg till classroom> [--check]");
    process.exit(1);
  }
  const classroom = resolve(vagar[0]);
  if (check) {
    const d = driftedFiles(classroom);
    if (d.length) {
      console.error(`${join(classroom, MAL)} är inte synkad (${d.join(", ")}) – kör npm run sync:fraga-karna -- ${vagar[0]}`);
      process.exit(1);
    }
    console.log(`${join(classroom, MAL)} är synkad.`);
  } else {
    try {
      const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
      syncAll(classroom, commit);
      console.log(`Kopierade ${FILER.length} filer (${commit}) → ${join(classroom, MAL)}`);
    } catch (err) {
      console.error(err.message);
      process.exit(1);
    }
  }
}
