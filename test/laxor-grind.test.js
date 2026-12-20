// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5.1 + §8): grinden.
//   • routerns sparrMal (app.js) släpper igenom /elev/laxor under fokusläget
//     (även "Dölj allt annat") och under en lektion i veckoschemat – men inte
//     när klassen är låst till ett prov
//   • allt annat grindas som förut (Läxor öppnar inget annat)
//   • sidomenyn (ui.js) följer samma regel för länken (`oppen`)
// sparrMal bor i app.js (bootgrafen) – funktionen plockas ur källan och körs
// med registrets moduleForRoute, som i test/klass-schema.test.mjs.
// Ren Node: node --test test/laxor-grind.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildLock, gateFor, lockEfterInlamning } from "../src/class-lock.js";
import { kombineradGrind, schemaForStudent } from "../src/klass-schema.js";
import { moduleForRoute } from "../src/gamemode-visibility.js";

const kalla = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const start = kalla.indexOf("function sparrMal(");
const sparrMal = new Function("moduleForRoute", `${kalla.slice(start, kalla.indexOf("\n}\n", start) + 2)}; return sparrMal;`)(moduleForRoute);

const MIN = 60_000;
const NU = Date.parse("2026-11-23T08:05:00Z"); // måndag 09:05 svensk tid
const q = (s = "") => new URLSearchParams(s);
const LAXOR = "/elev/laxor";

const fokus = (typ, doljOvrigt, extra = {}) => gateFor(buildLock({ typ, till: NU + 40 * MIN, doljOvrigt, ...extra }));
const provLas = buildLock({ typ: "prov", id: "tf-1", namn: "Vikingaprovet", till: NU + 40 * MIN, doljOvrigt: true, efter: { lage: "ovning" } });
const lektion = kombineradGrind(null, schemaForStudent([{
  id: "4a", studentIds: ["e1"], assignedAreas: [], hiddenModules: [],
  schema: { pa: true, koppling: {}, lektioner: [{ id: "l1", dag: 1, start: "09:00", slut: "10:00", amne: "so" }] },
}], "e1", NU, { subjects: [{ id: "so", name: "SO" }, { id: "ma", name: "Matematik" }] }));

describe("sparrMal släpper igenom /elev/laxor (§5.1)", () => {
  it("utan lås och utan schema", () => {
    assert.equal(sparrMal(LAXOR, q(), null, []), null);
    assert.equal(sparrMal(LAXOR, q("id=abc"), null, []), null, "en läxa (?id=)");
  });
  it("under fokusläget – även med Dölj allt annat", () => {
    for (const g of [fokus("lasresan", false), fokus("lasresan", true), fokus("omrade", true, { id: "so/vikingar", namn: "Vikingar" })]) {
      assert.ok(g, "låset ger en grind");
      assert.equal(sparrMal(LAXOR, q(), g, []), null);
      assert.equal(sparrMal(LAXOR, q("id=abc"), g, []), null);
    }
  });
  it("under en lektion i veckoschemat", () => {
    assert.ok(lektion?.schema, "lektionen ger en schemagrind");
    assert.equal(sparrMal(LAXOR, q(), lektion, []), null);
  });
  it("även om klassen döljer moduler (Läxor är ingen modul)", () => {
    assert.equal(moduleForRoute(LAXOR), null);
    assert.equal(sparrMal(LAXOR, q(), null, ["plugga", "lasresan", "schack"]), null);
  });
});

describe("men inte under ett prov", () => {
  it("provlåset: Läxor → provet (inte PDF:er under provet)", () => {
    const g = gateFor(provLas);
    assert.equal(sparrMal(LAXOR, q(), g, []), g.home);
    assert.match(g.home, /^#\/elev\/prov\/skriv\?t=tf-1$/);
  });
  it("inlämnat med Bara övning: fortfarande provlås → Läxor stängd", () => {
    const g = gateFor(lockEfterInlamning(provLas, true));
    assert.equal(g.fri, "ovning");
    assert.notEqual(sparrMal(LAXOR, q(), g, []), null);
  });
  it("inlämnat med klassens vanliga läge: ingen grind → öppen", () => {
    const klass = buildLock({ typ: "prov", id: "tf-1", till: NU + 40 * MIN, doljOvrigt: true, efter: { lage: "klass" } });
    assert.equal(gateFor(lockEfterInlamning(klass, true)), null);
    assert.equal(sparrMal(LAXOR, q(), null, []), null);
  });
});

describe("Läxor öppnar inget annat", () => {
  it("fokusläget spärrar fortfarande andra moduler och schemat spärrar fel ämne", () => {
    const g = fokus("lasresan", true);
    assert.equal(sparrMal("/elev/schack", q(), g, []), g.home);
    assert.equal(sparrMal("/elev/shop", q(), g, []), g.home, "Dölj allt annat");
    assert.equal(sparrMal("/elev/laxor-falsk", q(), g, []), g.home, "bara exakt routen");
    assert.equal(sparrMal("/elev/omrade", q("subj=ma&area=x"), lektion, []), lektion.home);
  });
});

describe("sidomenyn följer samma regel (ui.js)", () => {
  const ui = readFileSync(new URL("../src/ui.js", import.meta.url), "utf8");
  it("Läxor-länken: villkor laxor, oppen, och ett provlås döljer den", () => {
    assert.match(ui, /\{ hash: "#\/elev\/laxor", ikon: "🎒", label: "Läxor", grupp: "mitt", villkor: "laxor", oppen: true \}/);
    assert.match(ui, /laxor: getLaxorVisible,/);
    assert.match(ui, /if \(l\.oppen && las\.lock\?\.mal\?\.typ !== "prov"\) return true;/);
  });
  it("routen finns i app.js och laddas med import()", () => {
    assert.match(kalla, /"\/elev\/laxor": pageElevLaxor/);
    assert.match(kalla, /import\("\.\/laxor\/elev\/laxor-elev-sida\.js"\)/);
  });
});
