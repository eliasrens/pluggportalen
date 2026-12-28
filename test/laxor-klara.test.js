// ============================================================================
// Läxor F (#941, spec §6.2): lärarens "18 av 24 klara" och översikten per elev
// (src/laxor/larare/laxl-klara-logik.js) –
//   • räknandet: bara klassens elever, bara klar === true, räknefrågan klämd
//   • texterna ("18 av 24 klara", "Alla 24 klara", tom klass)
//   • vilka läxor som får en räknare (synliga; schemalagda inte)
//   • resultaten ur bocken läses defensivt (reglerna prövar inte fälten)
//   • översikten: bokstavsordning, klarNar, en kolumn per glosor-/tabellbilaga
//   • REST-dokumentet för elevens läxa (franDok, laxor-rest-form.js)
//   • ren modul: importerar inget utanför src/laxor/
// Ren Node (lokal tid): node --test test/laxor-klara.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  kapaAntal, klamTal, klaraText, klarNarText, lasGlos, lasResultat, lasTabell, oversikt, raknaKlara, resultatBilagor,
  resultatNatt, resultatText, skaRaknas, skaUppdatera, UPPDATERA_MS,
} from "../src/laxor/larare/laxl-klara-logik.js";
import { franDok } from "../src/laxor/elev/laxor-rest-form.js";

const dag = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const NU = dag(2026, 12, 18, 15, 30); // fredag 18/12 2026 kl. 15:30
const ts = (ms) => ({ toMillis: () => ms });

const GLOS = { id: "g1", typ: "glosor", fran: "Svenska", till: "Engelska", par: [] };
const TAB = { id: "t1", typ: "tabell", tabeller: [2, 5], division: false, mal: 15 };
const LAXA = { id: "L1", titel: "Läxa", bilagor: [{ id: "p1", typ: "pdf" }, GLOS, TAB], synligFran: ts(NU - 1000) };

describe("räkna klara (§6.2)", () => {
  it("bara klassens elever och bara klar === true", () => {
    const bockar = new Map([
      ["a", { klar: true }], ["b", { klar: false }], ["c", { klar: "ja" }], ["borta", { klar: true }], ["d", null],
    ]);
    assert.deepEqual(raknaKlara(["a", "b", "c", "d", "e"], bockar), { antal: 1, totalt: 5 });
    assert.deepEqual(raknaKlara(["a", "a", "", null, "b"], { a: { klar: true } }), { antal: 1, totalt: 2 }, "dubbletter/tomma id");
    assert.deepEqual(raknaKlara(null, new Map()), { antal: 0, totalt: 0 });
  });
  it("räknefrågan klämd till 0…totalt (bockar från elever som lämnat klassen)", () => {
    assert.equal(kapaAntal(30, 24), 24);
    assert.equal(kapaAntal(-1, 24), 0);
    assert.equal(kapaAntal(NaN, 24), 0);
    assert.equal(kapaAntal(7, 0), 0);
    assert.equal(kapaAntal(18, 24), 18);
  });
  it("texten", () => {
    assert.equal(klaraText(18, 24), "18 av 24 klara");
    assert.equal(klaraText(1, 24), "1 av 24 klara");
    assert.equal(klaraText(0, 24), "0 av 24 klara");
    assert.equal(klaraText(24, 24), "Alla 24 klara");
    assert.equal(klaraText(99, 24), "Alla 24 klara");
    assert.equal(klaraText(0, 0), "Inga elever i klassen");
  });
  it("räknare bara för läxor som eleverna ser (synligFran passerad) – även arkiverade", () => {
    assert.equal(skaRaknas(LAXA, NU), true);
    assert.equal(skaRaknas({ synligFran: ts(NU + 60_000) }, NU), false, "schemalagd");
    assert.equal(skaRaknas({ synligFran: ts(NU - 1), arkiverad: true }, NU), true);
    assert.equal(skaRaknas({}, NU), false);
  });
});

describe("resultaten ur bocken – defensivt", () => {
  it("klamTal", () => {
    assert.equal(klamTal(5.6, 0, 10), 6);
    assert.equal(klamTal(-3, 0, 10), 0);
    assert.equal(klamTal(1e9, 0, 10), 10);
    for (const v of ["5", null, undefined, NaN, Infinity, {}, true]) assert.equal(klamTal(v, 0, 10), null, String(v));
  });
  it("glosor: basta 0–100, forsok ≥ 0, fel typ → null", () => {
    assert.deepEqual(lasGlos({ basta: 80, forsok: 2, senast: ts(NU) }), { basta: 80, forsok: 2, senast: NU });
    assert.deepEqual(lasGlos({ basta: 250, forsok: -4 }), { basta: 100, forsok: 0, senast: null });
    assert.deepEqual(lasGlos({ basta: "100", forsok: 3 }), { basta: null, forsok: 3, senast: null });
    assert.equal(lasGlos({ basta: "x" }), null);
    assert.equal(lasGlos("80"), null);
    assert.equal(lasGlos([80]), null);
    assert.equal(lasGlos(null), null);
  });
  it("tabell: basta/ratt/forsok klämda, fel typ → null", () => {
    assert.deepEqual(lasTabell({ basta: 15, ratt: 40, forsok: 3 }), { basta: 15, ratt: 40, forsok: 3, senast: null });
    assert.deepEqual(lasTabell({ basta: -2, ratt: 1e12 }), { basta: 0, ratt: 1_000_000, forsok: 0, senast: null });
    assert.equal(lasTabell({ basta: "15" }), null);
    assert.equal(lasTabell(7), null);
  });
  it("lasResultat: bock.glosor[id] / bock.tabell[id]; saknas eller trasigt → null", () => {
    const [g, t] = resultatBilagor(LAXA);
    assert.deepEqual(lasResultat({ glosor: { g1: { basta: 90, forsok: 1 } } }, g), { basta: 90, forsok: 1, senast: null });
    assert.equal(lasResultat({ glosor: "x" }, g), null);
    assert.equal(lasResultat({ glosor: [] }, g), null);
    assert.equal(lasResultat({ tabell: { annan: { basta: 3 } } }, t), null);
    assert.equal(lasResultat(null, t), null);
  });
  it("texterna och målet", () => {
    const [g, t] = resultatBilagor(LAXA);
    assert.equal(resultatText(g, { basta: 80, forsok: 2 }), "80 % · 2 försök");
    assert.equal(resultatText(g, { basta: null, forsok: 1 }), "1 försök");
    assert.equal(resultatText(t, { basta: 15, ratt: 40, forsok: 3 }), "Bäst 15 i rad · 40 rätt");
    assert.equal(resultatText(t, null), "–");
    assert.equal(resultatNatt(g, { basta: 100, forsok: 1 }), true);
    assert.equal(resultatNatt(g, { basta: 99, forsok: 1 }), false);
    assert.equal(resultatNatt(t, { basta: 15 }), true, "lärarens mål 15");
    assert.equal(resultatNatt(t, { basta: 14 }), false);
    assert.equal(resultatNatt({ ...t, mal: undefined }, { basta: 19 }), false, "standardmålet 20");
  });
});

describe("resultatBilagor", () => {
  it("bara glosor och tabell, i lärarens ordning, med rubrik", () => {
    assert.deepEqual(resultatBilagor(LAXA), [
      { id: "g1", typ: "glosor", rubrik: "Glosor Svenska–Engelska" },
      { id: "t1", typ: "tabell", rubrik: "2:ans och 5:ans tabeller", mal: 15 },
    ]);
  });
  it("flera glosor numreras; division och standardmål; trasiga bilagor hoppas över", () => {
    const b = resultatBilagor({ bilagor: [
      { id: "a", typ: "glosor" }, null, { typ: "glosor" }, { id: "b", typ: "glosor", fran: "Svenska", till: "Tyska" },
      { id: "c", typ: "tabell", tabeller: [3], division: true, mal: "x" },
    ] });
    assert.deepEqual(b.map((x) => x.rubrik), ["Glosor 1", "Glosor 2 Svenska–Tyska", "3:ans tabell + division"]);
    assert.equal(b[2].mal, 20);
    assert.deepEqual(resultatBilagor(null), []);
  });
});

describe("klarNarText", () => {
  it("idag / igår / veckodag + datum", () => {
    assert.equal(klarNarText(ts(dag(2026, 12, 18, 9, 5)), NU), "idag 9:05");
    assert.equal(klarNarText(dag(2026, 12, 17, 21, 40), NU), "igår 21:40");
    assert.equal(klarNarText(new Date(dag(2026, 12, 14, 8)), NU), "mån 14/12");
    assert.equal(klarNarText(null, NU), "");
    assert.equal(klarNarText("igår", NU), "");
  });
});

describe("oversikt", () => {
  it("klassens elever i bokstavsordning med bock, tid och resultat", () => {
    const bockar = new Map([
      ["u1", { klar: true, klarNar: ts(dag(2026, 12, 18, 14, 5)), glosor: { g1: { basta: 100, forsok: 3 } } }],
      ["u2", { klar: false, tabell: { t1: { basta: 7, ratt: 22, forsok: 2 } } }],
      ["u9", { klar: true }], // inte i klassen längre
    ]);
    const ov = oversikt({ laxa: LAXA, studentIds: ["u2", "u1", "u3"], namn: { u1: "Örjan", u2: "Ali", u3: "  " }, bockar, nu: NU });
    assert.equal(ov.antal, 1);
    assert.equal(ov.totalt, 3);
    assert.deepEqual(ov.rader.map((r) => r.namn), ["Ali", "Okänd elev", "Örjan"]);
    const orjan = ov.rader[2];
    assert.equal(orjan.klar, true);
    assert.equal(orjan.nar, "idag 14:05");
    assert.deepEqual(orjan.resultat, [
      { id: "g1", text: "100 % · 3 försök", natt: true, finns: true },
      { id: "t1", text: "–", natt: false, finns: false },
    ]);
    assert.deepEqual(ov.rader[0], {
      uid: "u2", namn: "Ali", klar: false, nar: "",
      resultat: [{ id: "g1", text: "–", natt: false, finns: false }, { id: "t1", text: "Bäst 7 i rad · 22 rätt", natt: false, finns: true }],
    });
  });
  it("en läxa utan glosor/tabell: inga resultatkolumner", () => {
    const ov = oversikt({ laxa: { bilagor: [{ id: "x", typ: "text" }] }, studentIds: ["a"], bockar: {}, nu: NU });
    assert.deepEqual(ov.bilagor, []);
    assert.deepEqual(ov.rader[0].resultat, []);
  });
});

describe("franDok (elevens GET av en läxa, #941)", () => {
  it("REST-dokumentet → { id, ...fält }; trasigt → null", () => {
    const l = franDok({ name: "projects/p/databases/(default)/documents/laxor/N1", fields: {
      classId: { stringValue: "4a" }, synligFran: { timestampValue: "2026-12-18T10:00:00Z" }, arkiverad: { booleanValue: false },
    } });
    assert.equal(l.id, "N1");
    assert.equal(l.classId, "4a");
    assert.equal(l.synligFran.getTime(), Date.parse("2026-12-18T10:00:00Z"));
    assert.equal(l.arkiverad, false);
    assert.equal(franDok(null), null);
    assert.equal(franDok({ fields: {} }), null);
  });
});

describe("ren modul", () => {
  it("laxl-klara-logik.js importerar bara ur src/laxor/", () => {
    const src = readFileSync(new URL("../src/laxor/larare/laxl-klara-logik.js", import.meta.url), "utf8");
    const imp = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
    assert.ok(imp.length);
    for (const i of imp) assert.match(i, /^\.\.?\/(?!\.\.\/)/, i);
  });
});

describe("räknarna läses om medan listan syns (#945)", () => {
  it("högst en gång per UPPDATERA_MS och bara när fliken syns", () => {
    const t0 = 1_000_000;
    assert.equal(UPPDATERA_MS, 60_000);
    assert.equal(skaUppdatera(t0, t0 + 59_999, true), false);
    assert.equal(skaUppdatera(t0, t0 + 60_000, true), true);
    assert.equal(skaUppdatera(t0, t0 + 10 * 60_000, false), false, "dold flik läser inget");
  });
  it("listan kopplar uppdatera till en timer och visibilitychange, och slutar när listan lämnas", () => {
    const src = readFileSync(new URL("../src/laxor/larare/laxl-lista.js", import.meta.url), "utf8");
    assert.match(src, /klara\.uppdatera\(\)/);
    assert.match(src, /addEventListener\("visibilitychange", vidSynlig\)/);
    assert.match(src, /removeEventListener\("visibilitychange", vidSynlig\)/);
    assert.match(src, /if \(!vy\.isConnected\) return sluta\(\)/);
  });
});
