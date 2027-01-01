// ============================================================================
// #803 (epic #802 §0.1) – ingen lärarfunktion får försvinna.
//   * varje flik i TEACHER_TABS, sektion i CLASS_SECTIONS och statistikflik i
//     STATS_TABS har en rad i placeringskartan (src/teacher-struktur.js) – en ny
//     flik/sektion utan rad gör testet rött
//   * rollen i kartan stämmer med registryn, och allt går att nå i vänstermenyn
//     (#994) för samma roller. Gamla adresser: larare-adresser.test.js
//   * docs/LARARSIDAN_INVENTERING.md nämner varje rad
// Registry-modulerna importeras på riktigt med Firebase-SDK:t stubbat.
// Körs med: node --test
// ============================================================================

import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { KLASS_SIDOR, sidSektioner } from "../src/teacher-mina-val.js";
import { NYA_PLATSER, PLACERING } from "../src/teacher-struktur.js";

let shared, sections, stats, material;
before(async () => {
  installeraFirebaseStubbe();
  installeraWebbStubbe();
  shared = await import("../src/teacher-shared.js");
  sections = await import("../src/teacher-classes-sections.js");
  stats = (await import("../src/teacher-class.js")).STATS_TABS;
  material = await import("../src/teacher-material-flikar.js");
});

const ROLLER = { arskurs: false, admin: true };
/** Grupp → sidorna i menyn för rollen. */
const meny = (admin) => shared.navGroups(admin);
/** Når rollen sidan (via menyn, som flik på en sida i menyn eller, för Hjälp, i profilmenyn)? */
function nar(tabKey, admin) {
  const t = shared.TEACHER_TABS.find((x) => x.key === tabKey);
  if (!t || (t.admin && !admin)) return false;
  if (t.group === "profil") return true; // profilmenyn finns för alla
  const rad = t.under ? shared.TEACHER_TABS.find((x) => x.key === t.under) : t;
  return meny(admin).some((g) => g.key === rad.group && g.tabs.includes(rad));
}
const rollAv = (admin) => (admin ? "admin" : "alla");
/** Minsta roll som når en klass-sektion: via någon sida under Klassen som rollen når. */
function sektionsRoll(key) {
  const nas = (admin) => KLASS_SIDOR.some((s) => nar(s.key, admin) && sidSektioner(s, admin).includes(key));
  return nas(false) ? "alla" : nas(true) ? "admin" : null;
}

const MENY = [
  ["Hem", ["Hem"]],
  ["Klassen", ["Hur går det?", "Elever", "Vad eleverna ser", "Schema och fokus", "Klasscentret"]],
  ["Undervisning", ["Läxor", "Prov", "Live", "Fråga klassen", "Mattematchen"]],
  ["Material", ["Plugga-områden", "Spel och resor"]],
  ["Admin", ["Klasser", "Lärarkonton", "Säsong"]],
];
const BARA_ADMIN = ["Klasscentret", "Mattematchen", "Klasser", "Lärarkonton", "Säsong"];

describe("vänstermenyn (epic #985 §2)", () => {
  const text = (admin) => meny(admin).map((g) => [g.label, g.tabs.map((t) => t.label)]);
  it("admin ser exakt grupperna och sidorna i §2, i den ordningen", () => {
    assert.deepEqual(text(ROLLER.admin), MENY);
  });
  it("årskurslärare ser samma meny utan adminvalen, och ingen grupp Admin", () => {
    const vantat = MENY.map(([g, s]) => [g, s.filter((x) => !BARA_ADMIN.includes(x))]).filter(([, s]) => s.length);
    assert.deepEqual(text(ROLLER.arskurs), vantat);
    for (const g of meny(false)) for (const t of g.tabs) assert.equal(t.admin, false, `${t.key} i årskursmenyn`);
  });
  it("varje flik har en route (#/larare/…) och en känd grupp eller profilmenyn", () => {
    const grupper = new Set(shared.TEACHER_GROUPS.map((g) => g.key).concat("profil"));
    for (const t of shared.TEACHER_TABS) {
      assert.match(t.hash, /^#\/larare\//, t.key);
      assert.ok(grupper.has(t.group), `${t.key}: okänd grupp ${t.group}`);
    }
  });
});

describe("placeringskartan (§0.1)", () => {
  const fall = () => [
    ["flikar", shared.TEACHER_TABS.map((t) => t.key)],
    ["sektioner", sections.CLASS_SECTIONS.map((s) => s.key)],
    ["statistik", stats.map((s) => s.key)],
    ["material", material.MATERIAL_FLIKAR.map((f) => f.key)], // Materialets underflikar (#806)
  ];
  it("varje flik, sektion och statistikflik har en plats efter omgörningen", () => {
    for (const [del, keys] of fall()) {
      for (const k of keys) {
        const p = PLACERING[del][k];
        assert.ok(p, `${del}.${k} saknar placering i src/teacher-struktur.js`);
        assert.ok(NYA_PLATSER.some((n) => p.efter.startsWith(n)), `${del}.${k}: "${p.efter}" börjar inte med ett nytt menyval`);
        assert.match(p.del, /^[A-F–]$/, `${del}.${k}: del`);
      }
    }
  });
  it("kartan har inga rader för sådant som inte finns (stavfel/borttaget)", () => {
    for (const [del, keys] of fall()) {
      assert.deepEqual(Object.keys(PLACERING[del]).filter((k) => !keys.includes(k)), [], del);
    }
  });
  it("varje flik nås i menyn av exakt de roller kartan anger", () => {
    for (const t of shared.TEACHER_TABS) {
      const p = PLACERING.flikar[t.key];
      assert.equal(nar(t.key, true), true, `admin når ${t.key}`);
      assert.equal(nar(t.key, false), p.roll === "alla", `årskurs och ${t.key}`);
      assert.equal(rollAv(t.admin), p.roll, `${t.key}: rollen i kartan`);
    }
  });
  it("varje klass-sektion ligger på en sida som rätt roll når", () => {
    for (const s of sections.CLASS_SECTIONS) {
      assert.equal(sektionsRoll(s.key), PLACERING.sektioner[s.key].roll, `sektion ${s.key}`);
    }
  });
  it("varje statistikflik nås via statistiksektionen för alla roller", () => {
    assert.equal(sektionsRoll("statistik"), "alla");
    for (const s of stats) {
      assert.equal(PLACERING.statistik[s.key].roll, "alla", s.key);
      // `when` kräver bara en vald klass – den finns alltid i klassvyn. Matchdagen (#869)
      // kräver dessutom en elev i klassen med Matchdagen (per elev, spec §6.4).
      const o = s.key === "matchdagen"
        ? { classId: "4a", cls: { id: "4a", elevModuler: { e1: ["matchdagen"] } }, students: [{ id: "e1" }] }
        : { classId: "4a" };
      assert.ok(!s.when || s.when(o), `${s.key} syns med vald klass`);
    }
    const md = stats.find((s) => s.key === "matchdagen");
    assert.equal(md.when({ classId: "4a", cls: { id: "4a" }, students: [{ id: "e1" }] }), false, "ingen elev med Matchdagen → ingen flik");
    assert.equal(md.when({ classId: "4a", cls: { id: "4a", elevModuler: { x: ["matchdagen"] } }, students: [{ id: "e1" }] }), false,
      "bara elever i klassen räknas");
  });
  it("docs/LARARSIDAN_INVENTERING.md tar upp varje rad", () => {
    const doc = readFileSync(new URL("../docs/LARARSIDAN_INVENTERING.md", import.meta.url), "utf8");
    for (const [del, keys] of fall()) {
      for (const k of keys) assert.ok(doc.includes(`\`${del}.${k}\``), `inventeringen saknar \`${del}.${k}\``);
    }
  });
});

describe("profilmenyn och bootgrafen", () => {
  it("Logga ut ligger i profilmenyn, inte som eget toppval; ☰ finns för smala skärmar", () => {
    const src = readFileSync(new URL("../src/teacher-shared.js", import.meta.url), "utf8");
    assert.doesNotMatch(src, /Logga ut/);
    const profil = readFileSync(new URL("../src/larare-ram/profil.js", import.meta.url), "utf8");
    assert.match(profil, /Logga ut/);
    const ram = readFileSync(new URL("../src/larare-ram/ram.js", import.meta.url), "utf8");
    assert.match(ram, /profil\(\{ hjalp: TEACHER_TABS\.find\(\(t\) => t\.key === "hjalp"\)/);
    assert.match(ram, /lm-burger/);
  });
  it("nya lärarfiler laddas bara dynamiskt", () => {
    const src = readFileSync(new URL("../src/teacher-shared.js", import.meta.url), "utf8");
    assert.doesNotMatch(src, /^import .*teacher-(struktur|hjalp|gate)|^import .*larare-ram/m);
    assert.match(src, /import\("\.\/larare-ram\/ram\.js"\)/);
    assert.match(src, /import\("\.\/teacher-gate\.js"\)/);
    assert.match(src, /import\("\.\/teacher-hjalp\.js"\)/);
  });
});

describe("Hem (#807, DEL 2)", () => {
  const routes = () => new Set(shared.TEACHER_TABS.map((t) => t.hash.split("?")[0]));
  it("Hem är den nya sidan och laddas lat", () => {
    const hem = shared.TEACHER_TABS.find((t) => t.key === "hem");
    assert.equal(hem.hash, "#/larare/hem");
    const src = readFileSync(new URL("../src/teacher-shared.js", import.meta.url), "utf8");
    assert.match(src, /import\("\.\/teacher-hem\.js"\), "pageLarareHem"/);
    assert.doesNotMatch(src, /teacher-overview/);
  });
  it("varje adress på Hem (Kom igång, Snabbval, Att göra) är en lärar-route som årskurslärare når", async () => {
    const logik = await import("../src/teacher-hem-logik.js");
    const rader = logik.attGoraRader({
      attRatta: [{ id: "t", namn: "P", klass: "4A", antal: 1 }], oppnaProv: [{ id: "t", namn: "P", klass: "4A" }],
      live: [{ id: "l", namn: "L" }], inaktiva: [{ classId: "4a", klass: "4A", elever: [{ namn: "A" }] }],
    });
    const prov = ["#/larare/prov/ratta", "#/larare/prov/tillfalle"]; // provets undersidor (registrerade i app.js)
    for (const h of [...logik.KOM_IGANG, ...logik.SNABBVAL, ...rader].map((x) => x.hash).filter(Boolean)) {
      const bas = h.split("?")[0];
      const t = shared.TEACHER_TABS.find((x) => x.hash === bas);
      assert.ok(routes().has(bas) || prov.includes(bas), `${h} är ingen route`);
      if (t) assert.equal(nar(t.key, false), true, `årskurs når ${h}`);
    }
  });
});
