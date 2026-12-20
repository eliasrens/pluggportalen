// ============================================================================
// Fråga klassen (#932, spec docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md §6.1, §7):
// grinden. #/elev/fraga stoppas aldrig – varken av fokusläget (alla låsmål,
// "dölj övrigt", inlämnat prov med alla efter-val), veckoschemat eller
// klassens dolda moduler – och Fråga klassen är ingen modul i registret (inte
// av/på-bar, inte opt-in i enabledModules). Plus att routern, menyn och
// bevakaren är kopplade så (källkoll: app.js/ui.js går inte att ladda i Node).
// Ren Node: node --test test/fraga-grind.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALLTID_OPPNA, OPT_IN_MODULES, STUDENT_MODULES, TOGGLABLE_MODULES, moduleForRoute, normalizeEnabledModules,
  normalizeHiddenModules, sparrMal, studentModuleForRoute,
} from "../src/gamemode-visibility.js";
import { gateFor, lockEfterInlamning, normalizeLock } from "../src/class-lock.js";
import { kombineradGrind, schemaForStudent } from "../src/klass-schema.js";

const FRAGA = "/elev/fraga";
const NU = Date.UTC(2026, 11, 14, 8, 0, 0); // måndag 14 dec 09:00 svensk tid
const q = (s = "") => new URLSearchParams(s);
const till = NU + 40 * 60_000;
const kalla = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");

const LAS = {
  omrade: { mal: { typ: "omrade", id: "so/vikingatiden", namn: "Vikingatiden" }, till },
  lasresan: { mal: { typ: "lasresan" }, till },
  brakresan: { mal: { typ: "brakresan" }, till },
  prov: { mal: { typ: "prov", id: "tf-1", namn: "Vikingaprovet" }, till },
};
const ALLA_MODULER = TOGGLABLE_MODULES.map((m) => m.id);

describe("sparrMal släpper alltid igenom #/elev/fraga", () => {
  it("utan grind, även när klassen döljer alla moduler", () => {
    assert.equal(sparrMal(FRAGA, q(), null, []), null);
    assert.equal(sparrMal(FRAGA, q(), null, ALLA_MODULER), null);
    assert.equal(sparrMal(FRAGA, q("id=abc"), null, ALLA_MODULER), null, "med ?id=");
  });

  it("fokusläget: alla låsmål, med och utan Dölj övrigt", () => {
    for (const [namn, las] of Object.entries(LAS)) {
      for (const doljOvrigt of [false, true]) {
        const gate = gateFor(normalizeLock({ ...las, doljOvrigt }));
        assert.ok(gate, `${namn} ger en grind`);
        assert.equal(sparrMal(FRAGA, q(), gate, []), null, `${namn}, doljOvrigt ${doljOvrigt}`);
        assert.equal(sparrMal(FRAGA, q(), gate, ALLA_MODULER), null, `${namn} + dolda moduler`);
      }
    }
  });

  it("…medan resten av sidan fortfarande grindas (kontroll av testet)", () => {
    const gate = gateFor(normalizeLock({ ...LAS.omrade, doljOvrigt: true }));
    assert.equal(sparrMal("/elev/shop", q(), gate, []), gate.home);
    assert.equal(sparrMal("/elev/lasresan", q(), gate, []), gate.home);
    assert.equal(sparrMal("/elev/schack", q(), null, ["schack"]), "#/elev/hus");
  });

  it("provlåset: ej inlämnat och inlämnat med alla efter-val (#788)", () => {
    for (const efter of [undefined, { lage: "prov" }, { lage: "ovning" }, { lage: "klass" }, { lage: "egna", moduler: ["plugga"] }]) {
      const las = normalizeLock({ ...LAS.prov, doljOvrigt: true, efter });
      for (const inlamnat of [false, true]) {
        const gate = gateFor(lockEfterInlamning(las, inlamnat));
        assert.equal(sparrMal(FRAGA, q(), gate, []), null, `${efter?.lage ?? "standard"}, inlämnat ${inlamnat}`);
        if (gate && !inlamnat) assert.notEqual(sparrMal("/elev/shop", q(), gate, []), null, "provet spärrar shoppen");
      }
    }
  });

  it("veckoschemat under en lektion (#902)", () => {
    const klass = {
      id: "4a", studentIds: ["e1"], assignedAreas: [], hiddenModules: [],
      schema: { pa: true, lektioner: [{ id: "l1", dag: 1, start: "09:00", slut: "10:00", amne: "so" }], koppling: {} },
    };
    const gate = kombineradGrind(null, schemaForStudent([klass], "e1", NU + 5 * 60_000, { subjects: [{ id: "so", name: "SO" }] }));
    assert.ok(gate?.schema, "lektionen pågår");
    assert.equal(sparrMal(FRAGA, q(), gate, []), null);
    assert.equal(sparrMal(FRAGA, q(), gate, ALLA_MODULER), null);
    assert.equal(sparrMal("/elev/schack", q(), gate, []), gate.home, "schack spärras av lektionen (kontroll)");
  });
});

describe("Fråga klassen är ingen modul i registret", () => {
  it("ALLTID_OPPNA = just Fråga klassen", () => {
    assert.deepEqual([...ALLTID_OPPNA], [FRAGA]);
  });
  it("varken av/på-bar, opt-in eller låsbar – och normaliseringen släpper inte in den", () => {
    assert.equal(studentModuleForRoute(FRAGA), null);
    assert.equal(moduleForRoute(FRAGA), null);
    for (const m of STUDENT_MODULES) assert.ok(!m.routes.some((r) => r.startsWith(FRAGA)), m.id);
    assert.ok(!OPT_IN_MODULES.includes("fraga"));
    assert.deepEqual(normalizeEnabledModules(["fraga"]), []);
    assert.deepEqual(normalizeHiddenModules(["fraga"]), []);
  });
});

describe("routern, menyn och bevakaren (källkoll)", () => {
  const app = kalla("app.js");
  const ui = kalla("ui.js");
  it("app.js använder registrets sparrMal (ingen egen kopia) och laddar sidan med import()", () => {
    assert.doesNotMatch(app, /function sparrMal\(/);
    assert.match(app, /import \{[^}]*\bsparrMal\b[^}]*\} from "\.\/gamemode-visibility\.js"/);
    assert.match(app, /"\/elev\/fraga": dynSida\(async \(\) => \(await import\("\.\/fraga\/elev\/page-elev-fraga\.js"\)\)\.pageElevFraga\(\)/);
  });
  it("ui.js: villkorad menylänk, lat bevakare, flash och undantaget i menyns lås-filter", () => {
    assert.match(ui, /\{ hash: "#\/elev\/fraga", ikon: "💬", label: "Fråga klassen", grupp: "mitt", villkor: "fraga" \}/);
    assert.match(ui, /fraga: getFragaVisible,/);
    assert.match(ui, /import\("\.\/fraga\/fraga-watch\.js"\)/);
    assert.ok(ui.includes('flash("💬 Din lärare vill fråga klassen något – tryck på <b>Fråga klassen</b>.")'));
    assert.match(ui, /if \(ALLTID_OPPNA\.includes\(l\.hash\.slice\(1\)\)\) return true;/);
  });
  it("bevakaren lyssnar bara på ÖPPNA frågestunder (en förberedd syns aldrig)", () => {
    const watch = kalla("fraga/fraga-watch.js");
    assert.match(watch, /lyssnaOppnaFragestunder\(/);
    const data = kalla("fraga/fraga-data.js");
    const fn = data.slice(data.indexOf("export function lyssnaOppnaFragestunder"), data.indexOf("export async function hamtaMittSvar"));
    assert.match(fn, /where\("status", "==", STATUS\.OPPEN\)/);
  });
});
