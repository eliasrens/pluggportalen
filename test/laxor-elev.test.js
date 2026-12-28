// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5, §9): elevsidans rena
// logik (src/laxor/elev/laxor-elev-logik.js) och var elevfilerna laddas.
//   • menylänken och bubblan (§5.1)
//   • lyssnarens fönster (§9) – övre gränsen alltid före nu (reglerna)
//   • vilka bockar som läses direkt (§9)
//   • ämnesfärgen och kortets datumrad (§5.2, lugn försenad-text)
//   • src/laxor/elev/ nås bara med import(); index för elevens fråga
// Ren Node: node --test test/laxor-elev.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FRAGA_VECKOR, KLOCK_MARGINAL_MS, amneFarg, behoverBock, bubblaAntal, delaAktuella, fragaGranser, kortStatus, menyInfo,
  nyaAttFlasha, nyaGranser,
} from "../src/laxor/elev/laxor-elev-logik.js";
import { byggFraga, franRest, franSvar } from "../src/laxor/elev/laxor-rest-form.js";

const DAG = 24 * 60 * 60 * 1000;
const NU = new Date(2027, 0, 20, 12, 0).getTime(); // onsdag 20/1 2027 12:00 lokal tid
const dag = (n, h = 23, m = 59) => new Date(2027, 0, 20 + n, h, m, 59, 999).getTime();
const L = (id, over = {}) => ({ id, classId: "4a", titel: id, synligFran: NU - DAG, klarTill: dag(2), arkiverad: false, bilagor: [], ...over });
const inga = new Set();

describe("menylänken och bubblan (§5.1)", () => {
  it("dold utan synliga läxor: tom lista, bara arkiverade, bara schemalagda", () => {
    assert.equal(menyInfo([], inga, NU), false);
    assert.equal(menyInfo([L("a", { arkiverad: true })], inga, NU), false);
    assert.equal(menyInfo([L("a", { synligFran: NU + 60_000 })], inga, NU), false);
  });
  it("bubblan = synliga, inte klara, slutdatum framåt", () => {
    const laxor = [
      L("fredag"), L("idag", { klarTill: dag(0) }), L("klar"), L("forsenad", { klarTill: dag(-1) }),
      L("arkiv", { arkiverad: true }), L("snart", { synligFran: NU + DAG }),
    ];
    assert.deepEqual(menyInfo(laxor, new Set(["klar"]), NU), { antal: 2 });
    assert.equal(bubblaAntal(laxor, new Set(["klar", "fredag", "idag"]), NU), 0);
  });
  it("synlig men allt klart eller försenat: länken syns, ingen siffra", () => {
    assert.deepEqual(menyInfo([L("f", { klarTill: dag(-3) })], inga, NU), { antal: 0 });
    assert.deepEqual(menyInfo([L("k")], new Set(["k"]), NU), { antal: 0 });
  });
  it("Firestore-Timestamp ({ seconds }) går lika bra som ms", () => {
    const ts = (ms) => ({ seconds: Math.floor(ms / 1000), nanoseconds: 0 });
    assert.deepEqual(menyInfo([L("t", { synligFran: ts(NU - DAG), klarTill: ts(dag(1)) })], inga, NU), { antal: 1 });
  });
});

describe("lyssnarens fönster (§9)", () => {
  it("6 veckor bakåt, övre gränsen en marginal före nu", () => {
    const { fran, till } = fragaGranser(NU);
    assert.equal(FRAGA_VECKOR, 6);
    assert.equal(NU - fran, 6 * 7 * DAG);
    assert.equal(NU - till, KLOCK_MARGINAL_MS);
    assert.ok(till < NU, "reglerna nekar en fråga vars gräns ligger efter request.time");
  });
});

describe("nya läxor medan sidan är öppen (F1, REST-frågan)", () => {
  it("fönstret börjar vid förra gränsen och slutar en marginal före serverns nu", () => {
    const grans = NU - 10 * 60_000;
    assert.deepEqual(nyaGranser(grans, false, NU), { fran: grans, till: NU - KLOCK_MARGINAL_MS });
    assert.ok(KLOCK_MARGINAL_MS <= 60_000);
  });
  it("ingen fråga när gränsen redan ligger där (två snabba anrop)", () => {
    assert.equal(nyaGranser(NU - KLOCK_MARGINAL_MS, false, NU), null);
    assert.equal(nyaGranser(NU, false, NU), null);
  });
  it("nekad lyssnare: hela 6-veckorsfönstret; en uråldrig gräns kläms till fönstret", () => {
    assert.deepEqual(nyaGranser(NU - 60_000, true, NU), fragaGranser(NU));
    assert.deepEqual(nyaGranser(0, false, NU), fragaGranser(NU));
  });
  it("runQuery-kroppen: classId in, arkiverad == false, fran < synligFran <= till, nyast först, limit", () => {
    const q = byggFraga({ classIds: ["4a", "4b"], fran: Date.UTC(2027, 0, 1), till: Date.UTC(2027, 0, 2), max: 60 }).structuredQuery;
    assert.deepEqual(q.from, [{ collectionId: "laxor" }]);
    const f = q.where.compositeFilter.filters.map((x) => x.fieldFilter);
    assert.equal(q.where.compositeFilter.op, "AND");
    assert.deepEqual(f.map((x) => [x.field.fieldPath, x.op]), [
      ["classId", "IN"], ["arkiverad", "EQUAL"], ["synligFran", "GREATER_THAN"], ["synligFran", "LESS_THAN_OR_EQUAL"],
    ]);
    assert.deepEqual(f[0].value.arrayValue.values, [{ stringValue: "4a" }, { stringValue: "4b" }]);
    assert.deepEqual(f[1].value, { booleanValue: false });
    assert.equal(f[2].value.timestampValue, "2027-01-01T00:00:00.000Z");
    assert.equal(f[3].value.timestampValue, "2027-01-02T00:00:00.000Z");
    assert.deepEqual(q.orderBy, [{ field: { fieldPath: "synligFran" }, direction: "DESCENDING" }]);
    assert.equal(q.limit, 60);
  });
  it("svaret → läxor (tider som Date, bilagor som listor av objekt); tom träff = []", () => {
    const svar = [{
      document: {
        name: "projects/p/databases/(default)/documents/laxor/L9",
        fields: {
          classId: { stringValue: "4a" }, arkiverad: { booleanValue: false }, amne: { nullValue: null },
          klarTill: { timestampValue: "2027-01-22T22:59:59.999Z" },
          bilagor: { arrayValue: { values: [{ mapValue: { fields: { id: { stringValue: "b1" }, typ: { stringValue: "tabell" },
            tabeller: { arrayValue: { values: [{ integerValue: "2" }, { integerValue: "5" }] } }, division: { booleanValue: true } } } }] } },
        },
      },
      readTime: "2027-01-20T12:00:00Z",
    }];
    const [l] = franSvar(svar);
    assert.equal(l.id, "L9");
    assert.equal(l.amne, null);
    assert.ok(l.klarTill instanceof Date);
    assert.deepEqual(l.bilagor, [{ id: "b1", typ: "tabell", tabeller: [2, 5], division: true }]);
    assert.deepEqual(franSvar([{ readTime: "2027-01-20T12:00:00Z" }]), []);
    assert.deepEqual(franSvar(null), []);
    assert.equal(franRest({ doubleValue: 1.5 }), 1.5);
    assert.deepEqual(franRest({ arrayValue: {} }), []);
  });
  it("en REST-läxa fungerar i menyn och kortet som en SDK-läxa", () => {
    const [l] = franSvar([{ document: { name: "x/laxor/R1", fields: {
      classId: { stringValue: "4a" }, arkiverad: { booleanValue: false },
      synligFran: { timestampValue: new Date(NU - 60_000).toISOString() }, klarTill: { timestampValue: new Date(dag(2)).toISOString() },
    } } }]);
    assert.deepEqual(menyInfo([l], inga, NU), { antal: 1 });
    assert.equal(kortStatus(l, false, NU).text, "Till fredag 22/1");
  });
});

describe('"ny läxa"-flashen (F2)', () => {
  it("bara synliga, inte klara, slutdatum framåt, inte sedda och inte redan visade", () => {
    const laxor = [L("ny"), L("sedd"), L("visad"), L("klar"), L("forsenad", { klarTill: dag(-1) }), L("snart", { synligFran: NU + DAG })];
    assert.deepEqual(nyaAttFlasha(laxor, new Set(["klar"]), new Set(["sedd"]), new Set(["visad"]), NU), ["ny"]);
  });
  it("en läxa som inte flashats (t.ex. på avatarvalet) är kvar till nästa gång", () => {
    const flashade = new Set();
    assert.deepEqual(nyaAttFlasha([L("a")], inga, inga, flashade, NU), ["a"]);
    assert.deepEqual(nyaAttFlasha([L("a")], inga, inga, flashade, NU), ["a"], "inget markeras av att bara fråga");
    flashade.add("a");
    assert.deepEqual(nyaAttFlasha([L("a")], inga, inga, flashade, NU), []);
  });
});

describe("Den här veckan och Senare (F4)", () => {
  it("söndag kväll: den kommande veckans läxor hör till Den här veckan (#945)", () => {
    const son = new Date(2027, 0, 24, 18, 0).getTime(); // söndag 24/1
    const sonSlut = new Date(2027, 0, 24, 23, 59, 59, 999).getTime();
    const laxor = [L("idag", { klarTill: sonSlut }), L("man", { klarTill: sonSlut + 1 }), L("fre", { klarTill: sonSlut + 5 * DAG }),
      L("om2", { klarTill: sonSlut + 7 * DAG + 1 })];
    const { veckan, senare } = delaAktuella(laxor, son);
    assert.deepEqual(veckan.map((l) => l.id), ["idag", "man", "fre"]);
    assert.deepEqual(senare.map((l) => l.id), ["om2"]);
  });
  it("lördag: samma (kommande veckan med), fredag före: bara den här veckan", () => {
    const lor = new Date(2027, 0, 23, 10, 0).getTime(); // lördag 23/1
    const fre = new Date(2027, 0, 22, 10, 0).getTime(); // fredag 22/1
    const nastaFre = L("nastaFre", { klarTill: new Date(2027, 0, 29, 23, 59, 59, 999).getTime() });
    assert.deepEqual(delaAktuella([nastaFre], lor).veckan.map((l) => l.id), ["nastaFre"]);
    assert.deepEqual(delaAktuella([nastaFre], fre).senare.map((l) => l.id), ["nastaFre"]);
  });
  it("onsdag: försenad måndag och fredag samma vecka = Den här veckan", () => {
    const { veckan, senare } = delaAktuella([L("man", { klarTill: dag(-2) }), L("fre"), L("nasta", { klarTill: dag(7) })], NU);
    assert.deepEqual(veckan.map((l) => l.id), ["man", "fre"]);
    assert.deepEqual(senare.map((l) => l.id), ["nasta"]);
  });
});

describe("bockar som läses direkt (§9)", () => {
  it("den här veckan och framåt – inte äldre, inte osynliga", () => {
    assert.equal(behoverBock(L("fredag"), NU), true);
    assert.equal(behoverBock(L("mandag", { klarTill: dag(-2) }), NU), true, "måndag samma vecka (försenad)");
    assert.equal(behoverBock(L("forra", { klarTill: dag(-5) }), NU), false, "fredag förra veckan");
    assert.equal(behoverBock(L("arkiv", { arkiverad: true }), NU), false);
  });
});

describe("kortet (§5.2)", () => {
  it("ämnesfärg: kända ämnen som Plugga-korten, okänt fast, inget = neutral", () => {
    assert.equal(amneFarg("Svenska"), "lila");
    assert.equal(amneFarg(" engelska "), "rosa");
    assert.equal(amneFarg("Matte"), "orange");
    assert.equal(amneFarg("NO"), "gron");
    assert.equal(amneFarg("Historia"), "bla");
    assert.equal(amneFarg(null), "neutral");
    assert.equal(amneFarg(""), "neutral");
    assert.equal(amneFarg("Slöjd"), amneFarg("slöjd"));
    assert.ok(["bla", "gron", "lila", "rosa", "orange"].includes(amneFarg("Slöjd")));
  });
  it("datumraden: Till fredag 22/1, lugn försenad-text, klar", () => {
    assert.deepEqual(kortStatus(L("a"), false, NU), { status: "aktuell", text: "Till fredag 22/1" });
    assert.deepEqual(kortStatus(L("b", { klarTill: dag(-1) }), false, NU), { status: "forsenad", text: "Skulle vara klar igår" });
    assert.deepEqual(kortStatus(L("c", { klarTill: dag(-2) }), false, NU), { status: "forsenad", text: "Skulle vara klar i måndags" });
    assert.deepEqual(kortStatus(L("d", { klarTill: dag(-2) }), true, NU), { status: "klar", text: "Till måndag 18/1" });
  });
});

describe("laddning och index", () => {
  const ui = readFileSync(new URL("../src/ui.js", import.meta.url), "utf8");
  it("ui.js laddar bevakaren bara med import()", () => {
    assert.match(ui, /import\("\.\/laxor\/elev\/laxor-watch\.js"\)/);
    assert.doesNotMatch(ui, /from "\.\/laxor\//);
  });
  it("PDF-visaren och Storage-SDK:t laddas först när en pdf-bilaga visas", () => {
    const bilagor = readFileSync(new URL("../src/laxor/elev/lxe-bilagor.js", import.meta.url), "utf8");
    assert.match(bilagor, /import\("\.\/lxe-pdf\.js"\)/);
    assert.doesNotMatch(bilagor, /from "\.\/lxe-pdf\.js"|laxor-storage/);
    const sida = readFileSync(new URL("../src/laxor/elev/laxor-elev-sida.js", import.meta.url), "utf8");
    assert.doesNotMatch(sida, /laxor-storage|lxe-pdf/);
  });
  it("ingen pdf.js (beslut, §5.3)", () => {
    const pdf = readFileSync(new URL("../src/laxor/elev/lxe-pdf.js", import.meta.url), "utf8");
    assert.doesNotMatch(pdf, /pdfjs|pdf\.js"|pdf\.mjs/i);
    assert.match(pdf, /<iframe/);
  });
  it("firestore.indexes.json har elevens fråga (classId, arkiverad, synligFran)", () => {
    const { indexes } = JSON.parse(readFileSync(new URL("../firestore.indexes.json", import.meta.url), "utf8"));
    const ix = indexes.find((i) => i.collectionGroup === "laxor" && i.queryScope === "COLLECTION" &&
      i.fields.map((f) => f.fieldPath).join() === "classId,arkiverad,synligFran");
    assert.ok(ix, "indexet finns");
    assert.equal(ix.fields[2].order, "DESCENDING");
  });
});
