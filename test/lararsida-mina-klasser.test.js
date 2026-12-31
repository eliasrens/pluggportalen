// ============================================================================
// #804 (epic #802 §3.1–3.3), #994 – sidorna under Klassen utan webbläsare:
//   * klassen: ?klass= (id eller namn) → sparad klass → första; sökningen
//     (klassväljaren i menyn: larare-ram.test.js)
//   * sidorna och vad de visar för årskurslärare resp. admin – årskurs ser
//     aldrig en admin-sektion (elevkonton/mynt, Klasscentret)
//   * vald klass + statistikens underflik kommer ihåg: adressen (?klass=&del=)
//     och lastStatsTab i localStorage (omladdning)
//   * avstängda moduler: modulAv + varje av/på-bar modul med statistik har
//     sin underflik markerad (modul:)
//   * gamla adresser: larare-adresser.test.js; nya filer laddas bara dynamiskt (#271)
//   * hela områdesnamn och mobil (inga ellipser, inget som skjuter ut sidan)
// Webbläsartestet (sidbyte, omladdning, 320/375 px): admin/qa-mina-klasser-e2e.mjs.
// Körs med: node --test
// ============================================================================

import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { KLASSEN_BASE, KLASS_SIDOR, klassHash, klassSida, sidSektioner, startVal } from "../src/teacher-mina-val.js";
import { filtreraKlasser, gallandeKlass, hittaKlass, saveClass } from "../src/teacher-classes-store.js";
import { PLACERING } from "../src/teacher-struktur.js";

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const KLASSER = [{ id: "4a", name: "4A" }, { id: "4b", name: "4B" }, { id: "5e", name: "5E" }];
const q = (s) => new URLSearchParams(s);

let shared, sections, statsAv, stats;
before(async () => {
  installeraFirebaseStubbe();
  installeraWebbStubbe();
  shared = await import("../src/teacher-shared.js");
  sections = await import("../src/teacher-classes-sections.js");
  statsAv = await import("../src/teacher-stats-av.js");
  stats = (await import("../src/teacher-class.js")).STATS_TABS;
});

describe("klassväljaren (§3.1)", () => {
  it("?klass= tar id eller namn (4B), annars sparad klass, annars första", () => {
    assert.equal(startVal(KLASSER, { sida: "hur", query: q("klass=4b") }).id, "4b");
    assert.equal(startVal(KLASSER, { sida: "hur", query: q("klass=4B") }).id, "4b");
    saveClass("5e");
    assert.equal(startVal(KLASSER, { sida: "ser", query: q("klass=finns-inte") }).id, "5e");
    assert.equal(gallandeKlass(KLASSER).id, "5e");
    saveClass("borttagen");
    assert.equal(startVal(KLASSER, { sida: "hur" }).id, "4a");
    assert.equal(startVal([], { sida: "hur" }).id, null);
    saveClass(null);
    assert.equal(hittaKlass(KLASSER, " 5e "), KLASSER[2]);
  });
  it("sökningen hittar på namn och id", () => {
    assert.deepEqual(filtreraKlasser(KLASSER, "4").map((k) => k.id), ["4a", "4b"]);
    assert.deepEqual(filtreraKlasser(KLASSER, "b").map((k) => k.id), ["4b"]);
    assert.equal(filtreraKlasser(KLASSER, "").length, 3);
  });
});

describe("sidorna under Klassen (#994)", () => {
  it("fem sidor i menyns ordning, samma som i TEACHER_TABS", () => {
    assert.deepEqual(KLASS_SIDOR.map((s) => s.key), ["hur", "elever", "ser", "schema", "klasscentret"]);
    const tabs = shared.TEACHER_TABS.filter((t) => t.group === "klassen");
    assert.deepEqual(tabs.map((t) => [t.key, t.hash]), KLASS_SIDOR.map((s) => [s.key, `${KLASSEN_BASE}/${s.key}`]));
  });
  it("varje sektion finns i CLASS_SECTIONS och på exakt en sida; årskurslärare ser aldrig en admin-sektion", () => {
    const finns = sections.CLASS_SECTIONS.map((s) => s.key);
    for (const admin of [false, true]) {
      const visas = KLASS_SIDOR.flatMap((s) => sidSektioner(s, admin));
      assert.equal(new Set(visas).size, visas.length, "ingen sektion på två sidor");
      for (const k of visas) assert.ok(finns.includes(k), k);
      if (!admin) for (const k of visas) assert.equal(PLACERING.sektioner[k].roll, "alla", `årskurs ser ${k}`);
    }
    const alla = new Set(KLASS_SIDOR.flatMap((s) => [...s.sections, ...(s.admin || [])]));
    assert.deepEqual(finns.filter((k) => !alla.has(k)), [], "ingen sektion har tappats");
    assert.deepEqual(sidSektioner(klassSida("elever"), false), ["inloggning", "anpassningar"]); // #867
    assert.deepEqual(sidSektioner(klassSida("elever"), true), ["elever", "anpassningar"]);
    assert.deepEqual(sidSektioner(klassSida("klasscentret"), false), []);
    assert.deepEqual(sidSektioner(klassSida("klasscentret"), true), ["klasscenter"]);
    assert.deepEqual(sidSektioner(klassSida("ser"), false), ["omraden", "synlighet", "lagen"]);
  });
  it("rollen kommer ur myRole(), inte ur adressen; Klasscentret är en admin-sida", () => {
    // Servern/reglerna spärrar ändå (#678).
    assert.match(src("teacher-mina-klasser.js"), /admin: !!role\.admin/);
    assert.match(src("teacher-mina-klasser.js"), /sidSektioner\(klassSida\(nu\.sida\), nu\.admin\)/);
    assert.equal(shared.TEACHER_TABS.find((t) => t.key === "klasscentret").admin, true);
  });
  it("Döp om / Ta bort klassen / Skapa klass finns inte i Mina klasser (bara Admin)", () => {
    const s = src("teacher-mina-klasser.js") + src("teacher-mina-ser.js");
    assert.doesNotMatch(s, /data-act="(rename|del)"|showCreate|renderCreateClass|deleteClass|upsertClass/);
  });
});

describe("kommer ihåg klass och underflik (sidbyte + omladdning)", () => {
  it("adressen speglar sidan, klassen och delen", () => {
    assert.equal(klassHash("4b", "hur", { del: "lasresan" }), `${KLASSEN_BASE}/hur?klass=4b&del=lasresan`);
    assert.equal(klassHash("4b", "ser", { del: "lasresan" }), `${KLASSEN_BASE}/ser?klass=4b`, "en underflik i Hur går det? hör inte hit");
    assert.equal(klassHash("4b", "ser", { del: "omraden", oppen: "lagen" }), `${KLASSEN_BASE}/ser?klass=4b&del=omraden&oppen=lagen`);
    assert.equal(klassHash(null, "hur"), `${KLASSEN_BASE}/hur`);
  });
  it("omladdning: adressen ger samma klass och del tillbaka", () => {
    for (const [id, sida, val] of [["5e", "hur", { del: "schack" }], ["4b", "ser", { del: "omraden", oppen: "lagen" }], ["4a", "klasscentret", { del: "kassa" }], ["4b", "schema", {}]]) {
      const hash = klassHash(id, sida, val);
      assert.deepEqual(startVal(KLASSER, { sida, query: q(hash.split("?")[1]) }), { id, del: null, oppen: null, ...val }, hash);
    }
  });
  it("menyn utan parametrar: den valda klassen + senaste underflik i Hur går det?", () => {
    saveClass("4b");
    assert.deepEqual(startVal(KLASSER, { sida: "hur", statsSaved: "ekvationsresan" }), { id: "4b", del: "ekvationsresan", oppen: null });
    assert.deepEqual(startVal(KLASSER, { sida: "ser", statsSaved: "ekvationsresan" }), { id: "4b", del: null, oppen: null });
    saveClass(null);
  });
  it("lastStatsTab sparas i localStorage och läses tillbaka (omladdning); utan lagring minns modulen", () => {
    const lager = new Map();
    globalThis.localStorage = { getItem: (k) => lager.get(k) ?? null, setItem: (k, v) => lager.set(k, String(v)), removeItem: (k) => lager.delete(k) };
    statsAv.sparaStatsTab("brakresan");
    assert.equal(lager.get(statsAv.STATS_TAB_KEY), "brakresan");
    assert.equal(statsAv.lastStatsTab(), "brakresan");
    globalThis.localStorage = { getItem: () => { throw new Error("blockerad"); }, setItem: () => { throw new Error("blockerad"); } };
    statsAv.sparaStatsTab("live");
    assert.equal(statsAv.lastStatsTab(), "live");
    delete globalThis.localStorage;
  });
  it("vald klass sparas i localStorage (delas med hela lärarsidan)", () => {
    const s = src("teacher-classes-store.js");
    assert.match(s, /localStorage\.setItem\(SELECTED_KEY, id\)/);
    assert.match(src("teacher-mina-klasser.js"), /saveClass\(id\)/);
    assert.match(src("teacher-mina-klasser.js"), /history\[steg \? "pushState" : "replaceState"\]\(history\.state, "", adress\(\)\)/);
  });
});

describe("avstängda moduler (§3.2)", () => {
  it("modulAv: dold modul är av; opt-in är av tills den slagits på (och inte dold)", () => {
    const { modulAv } = statsAv;
    assert.equal(modulAv({}, "lasresan"), false);
    assert.equal(modulAv({ hiddenModules: ["lasresan"] }, "lasresan"), true);
    assert.equal(modulAv({}, "ekvationsresan"), true);
    assert.equal(modulAv({ enabledModules: ["ekvationsresan"] }, "ekvationsresan"), false);
    assert.equal(modulAv({ enabledModules: ["schack"], hiddenModules: ["schack"] }, "schack"), true);
    assert.equal(modulAv({ hiddenModules: ["brakresan"] }, "brakresan"), true);
    assert.equal(modulAv({ hiddenModules: ["prov"] }, "prov"), false, "prov är inte av/på-bar");
  });
  it("underflikarna bär sin modul; Schack är en underflik", () => {
    const modul = Object.fromEntries(stats.map((t) => [t.key, t.modul || null]));
    assert.deepEqual(modul, {
      amnen: "plugga", omraden: "plugga", lasresan: "lasresan", ekvationsresan: "ekvationsresan", prov: null,
      brakresan: "brakresan", mattematchen: null, live: null, schack: "schack",
      matchdagen: null, // #869: per elev – aldrig "av" för klassen, fliken syns bara när någon elev har den
    });
  });
  it("spel som är av ligger sist i en egen grupp (#995) + texten med länk till Vad eleverna ser; statistiken står kvar under", () => {
    const tc = src("teacher-class.js");
    assert.match(tc, /h\("optgroup", \{ label: "Av för klassen" \}/);
    assert.match(tc, /av\(tab\) \? avNotis\(ctx, ruta, tab, .*: ruta;/);
    const a = src("teacher-stats-av.js");
    assert.match(a, /är avstängd för \$\{esc\(klass\)\}\.<\/b> Eleverna ser den inte\. Slå på den under/);
    assert.match(a, /#\/larare\/klassen\/ser\?.*del: "spel"/);
    assert.match(a, /opts\.visaSer\(\)/);
  });
  it("schackets inaktuella 'Inga pluggmynt' är borta (#798)", () => {
    const m = readFileSync(new URL("../src/schack/larare/schack-larare-markup.js", import.meta.url), "utf8");
    assert.doesNotMatch(m, /Inga pluggmynt/);
    assert.match(m, /Samma val finns under Vad eleverna ser/);
  });
});

describe("Vad eleverna ser (§3.3)", () => {
  const s = () => src("teacher-mina-ser.js");
  it("tre numrerade steg med specens rubriker och hjälptexter; steg 3 ihopfällt", () => {
    assert.match(s(), /"Vilka områden jobbar ni med nu\?"/);
    assert.match(s(), /Kryssar du inte i några områden ser eleverna alla\./);
    assert.match(s(), /"Vilka delar ska finnas i elevernas meny\?"/);
    assert.match(s(), /Det du slår på här får sin statistik och sina inställningar under <b>Hur går det\?<\/b>/);
    assert.match(s(), /"Avancerat: dölj vissa övningslägen i ett område", ihop: true/);
    assert.match(s(), /<details class="mk-steg mk-steg-ihop"/);
    assert.doesNotMatch(s(), /<details[^>]* open/);
  });
  it("Sparat ✓ per steg ur sektionens egen bekräftelse – bara när ingen sparegrupp har osparat (F1)", () => {
    assert.match(s(), /\["ok", "Sparat ✓"\]/);
    assert.match(s(), /osparade\.size \? \["andrat", "Inte sparat än"\]/);
    assert.match(s(), /osparade\.delete\(grupp\(ok\)\)/);
    assert.match(s(), /osparade\.add\(grupp\(n\)\)/);
  });
  it("Hjälp-guiden Fokusläge går direkt till Schema och fokus (F3; guiderna i #808)", () => {
    assert.match(src("teacher-hjalp-guider.js"), /key: "fokuslage"[\s\S]*?\$\{KLASSEN\}\/schema/);
  });
  it("admin: Elever har allt Inloggning har – samma tabell, admin får bara FLER val (#805)", () => {
    const sek = src("teacher-classes-sections.js");
    // Båda sektionerna är den kompakta elevtabellen; skillnaden är bara admin-flaggan.
    assert.match(sek, /render: elevSection\(false\)/);
    assert.match(sek, /render: elevSection\(true\)/);
    assert.match(sek, /admin: admin && isAdmin\(\)/);
    const tabell = src("teacher-elever-tabell.js");
    assert.match(tabell, /et-skriv-ut/);
    assert.match(tabell, /openLoginEditor\(s, \{\s*passwordOnly: !admin/);
  });
  it("hela områdesnamn: ingen ellips i stegen, bredare rutor", () => {
    const css = readFileSync(new URL("../src/styles/43-larare-mina-klasser.css", import.meta.url), "utf8");
    const regel = css.match(/\.teacher-dark \.mk-ser \.member-name \{([^}]*)\}/)[1];
    assert.match(regel, /white-space: normal/);
    assert.match(regel, /text-overflow: clip/);
    assert.match(css, /\.mk-ser \.member-grid \{ grid-template-columns: repeat\(auto-fill, minmax\(min\(240px, 100%\), 1fr\)\)/);
  });
});

describe("mobil (320–375 px)", () => {
  const css = () => readFileSync(new URL("../src/styles/43-larare-mina-klasser.css", import.meta.url), "utf8");
  it("statistikens val radbryts", () => {
    const hur = readFileSync(new URL("../src/larare-klassen/hur.css", import.meta.url), "utf8");
    assert.match(hur, /\.mk-page \.stats-val \{ display: flex; flex-wrap: wrap/);
  });
  it("styles.css är byggd av delarna", () => {
    const alla = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
    assert.ok(alla.includes(".teacher-dark .mk-namn"));
  });
});

describe("laddning", () => {
  it("nya filer laddas bara med import() – aldrig statiskt i bootgrafen (#271)", () => {
    for (const f of ["teacher-shared.js", "app.js", "teacher-classes.js"]) {
      assert.doesNotMatch(src(f), /^import .*teacher-(mina-|stats-av)/m, f);
    }
    assert.match(src("teacher-classes.js"), /import\("\.\/teacher-mina-klasser\.js"\)/);
    assert.match(src("teacher-mina-klasser.js"), /import\("\.\/teacher-mina-ser\.js"\)/);
  });
  it("inga nya läsningar: klasser + elever en gång, inga per-elev-anrop i de nya filerna", () => {
    const s = src("teacher-mina-klasser.js");
    assert.equal((s.match(/data\.\w+\(/g) || []).sort().join(","), "data.getClasses(,data.getStudents(");
    for (const f of ["teacher-mina-ser.js", "teacher-mina-val.js", "teacher-stats-av.js"]) assert.doesNotMatch(src(f), /data\.|getDoc|onSnapshot/, f);
  });
  it("filerna håller 400-radersgränsen", () => {
    for (const f of ["teacher-mina-klasser.js", "teacher-mina-ser.js", "teacher-mina-val.js", "teacher-stats-av.js", "teacher-class.js", "teacher-shared.js", "teacher-classes-sections.js"]) {
      assert.ok(src(f).split("\n").length <= 400, f);
    }
  });
});
