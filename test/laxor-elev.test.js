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
  FRAGA_VECKOR, KLOCK_MARGINAL_MS, amneFarg, behoverBock, bubblaAntal, fragaGranser, kortStatus, menyInfo,
} from "../src/laxor/elev/laxor-elev-logik.js";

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
