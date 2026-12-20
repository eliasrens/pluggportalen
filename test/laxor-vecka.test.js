// ============================================================================
// Läxor (#937, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §0.1, §5.2, §6.3, §8):
// src/laxor/veckans-laxor.js – gruppering per vecka, "Till fredag" över ett
// årsskifte, försenad/klar, snabbvalen för slutdatum och veckansLaxor (inga
// elevdata). Datumen skapas i lokal tid (new Date(år, mån, dag)), som modulen
// räknar i. Ren Node: node --test test/laxor-vecka.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  arSynlig, datumKort, forsenadText, grupperaElevLaxor, isoVecka, laxStatus, omEnVecka, perVecka, slutetAvDagen,
  tillFredag, tillImorgon, tillMs, tillText, veckansLaxor, veckoNyckel, veckoStart,
} from "../src/laxor/veckans-laxor.js";

const d = (ar, man, dag, h = 12, m = 0) => new Date(ar, man - 1, dag, h, m).getTime();
const slut = (ar, man, dag) => slutetAvDagen(d(ar, man, dag));
let n = 0;
const laxa = (klarTill, over = {}) => ({
  id: `L${++n}`, titel: `Läxa ${n}`, amne: "Svenska", classId: "4a", synligFran: klarTill - 7 * 864e5, klarTill,
  arkiverad: false, myntPa: true, bilagor: [{ id: "b1", typ: "pdf", sokvag: "laxor/4a/x/f.pdf" }, { id: "b2", typ: "text", text: "Läs" }],
  ...over,
});

describe("tider och veckor", () => {
  it("tillMs: ms, Date, Firestore-Timestamp – annars null", () => {
    assert.equal(tillMs(5), 5);
    assert.equal(tillMs(new Date(7)), 7);
    assert.equal(tillMs({ toMillis: () => 9 }), 9);
    assert.equal(tillMs({ seconds: 2, nanoseconds: 5e6 }), 2005);
    assert.equal(tillMs(null), null);
    assert.equal(tillMs("fredag"), null);
    assert.equal(tillMs(NaN), null);
  });
  it("veckan börjar på måndag 00:00", () => {
    assert.equal(veckoStart(d(2027, 1, 22)), new Date(2027, 0, 18).getTime(), "fredag → måndag");
    assert.equal(veckoStart(d(2027, 1, 24, 23, 59)), new Date(2027, 0, 18).getTime(), "söndag hör till veckan före");
    assert.equal(veckoStart(d(2027, 1, 18, 0, 0)), new Date(2027, 0, 18).getTime());
  });
  it("ISO-veckor, också över årsskiftet", () => {
    assert.deepEqual(isoVecka(d(2027, 1, 22)), { ar: 2027, vecka: 3 });
    assert.deepEqual(isoVecka(d(2026, 12, 31)), { ar: 2026, vecka: 53 });
    assert.deepEqual(isoVecka(d(2027, 1, 1)), { ar: 2026, vecka: 53 }, "fre 1/1 2027 hör till v. 53 2026");
    assert.deepEqual(isoVecka(d(2027, 1, 4)), { ar: 2027, vecka: 1 });
    assert.deepEqual(isoVecka(d(2025, 12, 29)), { ar: 2026, vecka: 1 }, "mån 29/12 2025 hör till v. 1 2026");
    assert.deepEqual(isoVecka(d(2026, 3, 30)), { ar: 2026, vecka: 14 }, "veckan efter sommartiden");
    assert.equal(veckoNyckel(d(2027, 1, 1)), "2026-W53");
    assert.equal(veckoNyckel(d(2027, 1, 22)), "2027-W03");
  });
  it("slutetAvDagen", () => {
    const s = new Date(slut(2027, 1, 22));
    assert.deepEqual([s.getDate(), s.getHours(), s.getMinutes()], [22, 23, 59]);
  });
});

describe("texterna", () => {
  it("\"Till fredag 24/1\"", () => {
    assert.equal(tillText(slut(2025, 1, 24)), "Till fredag 24/1");
    assert.equal(tillText(slut(2027, 1, 1)), "Till fredag 1/1");
    assert.equal(tillText({ toMillis: () => slut(2027, 1, 18) }), "Till måndag 18/1");
    assert.equal(tillText(null), "");
    assert.equal(datumKort(d(2026, 12, 31)), "31/12");
  });
  it("försenad: lugn text, ingen skam", () => {
    const ons = slut(2027, 1, 20);
    assert.equal(forsenadText(d(2027, 1, 20, 8), d(2027, 1, 20, 10)), "Skulle vara klar idag");
    assert.equal(forsenadText(ons, d(2027, 1, 20, 23, 59) + 60_000), "Skulle vara klar igår", "strax efter midnatt");
    assert.equal(forsenadText(ons, d(2027, 1, 21, 8)), "Skulle vara klar igår");
    assert.equal(forsenadText(ons, d(2027, 1, 22, 8)), "Skulle vara klar i onsdags");
    assert.equal(forsenadText(ons, d(2027, 1, 26, 8)), "Skulle vara klar i onsdags");
    assert.equal(forsenadText(ons, d(2027, 1, 27, 8)), "Skulle vara klar 20/1");
    assert.equal(forsenadText(slut(2026, 12, 30), d(2027, 1, 2)), "Skulle vara klar i onsdags", "över årsskiftet");
    assert.equal(forsenadText(slut(2027, 1, 17), d(2027, 1, 19)), "Skulle vara klar i söndags");
  });
});

describe("status: klar, försenad, aktuell", () => {
  const l = laxa(slut(2027, 1, 22));
  it("\"till fredag\" är inte försenad på fredagen, men på lördagen", () => {
    assert.equal(laxStatus(l, d(2027, 1, 22, 21)), "aktuell");
    assert.equal(laxStatus(l, d(2027, 1, 23, 8)), "forsenad");
  });
  it("klar vinner alltid – även efter slutdatum", () => {
    assert.equal(laxStatus(l, d(2027, 1, 23, 8), true), "klar");
    assert.equal(laxStatus(l, d(2027, 1, 20), true), "klar");
  });
  it("synlig = synligFran <= nu och inte arkiverad", () => {
    const nu = d(2027, 1, 18);
    assert.equal(arSynlig(laxa(slut(2027, 1, 22), { synligFran: nu }), nu), true);
    assert.equal(arSynlig(laxa(slut(2027, 1, 22), { synligFran: nu + 1 }), nu), false);
    assert.equal(arSynlig(laxa(slut(2027, 1, 22), { arkiverad: true }), nu), false);
    assert.equal(arSynlig(null, nu), false);
  });
});

describe("snabbval för slutdatum (§6.3)", () => {
  it("Till imorgon, Om en vecka – dagens slut", () => {
    assert.equal(tillImorgon(d(2027, 1, 18, 9)), slut(2027, 1, 19));
    assert.equal(omEnVecka(d(2027, 1, 18, 9)), slut(2027, 1, 25));
    assert.equal(tillImorgon(d(2026, 12, 31)), slut(2027, 1, 1), "över årsskiftet");
  });
  it("Till fredag: kommande fredag; på fredag–söndag fredagen efter", () => {
    assert.equal(tillFredag(d(2027, 1, 18)), slut(2027, 1, 22), "måndag");
    assert.equal(tillFredag(d(2027, 1, 21)), slut(2027, 1, 22), "torsdag");
    assert.equal(tillFredag(d(2027, 1, 22)), slut(2027, 1, 29), "fredag");
    assert.equal(tillFredag(d(2027, 1, 24)), slut(2027, 1, 29), "söndag");
    assert.equal(tillFredag(d(2026, 12, 28)), slut(2027, 1, 1), "över årsskiftet");
    assert.equal(tillText(tillFredag(d(2026, 12, 30))), "Till fredag 1/1");
  });
});

describe("gruppering per vecka", () => {
  it("perVecka: veckor äldst först, läxorna på klarTill, över årsskiftet", () => {
    const a = laxa(slut(2027, 1, 1));
    const b = laxa(slut(2026, 12, 29));
    const c = laxa(slut(2027, 1, 5));
    const e = laxa(slut(2027, 1, 4));
    const v = perVecka([c, a, e, b, { titel: "utan datum" }]);
    assert.deepEqual(v.map((x) => x.nyckel), ["2026-W53", "2027-W01"]);
    assert.deepEqual(v[0].laxor.map((l) => l.id), [b.id, a.id]);
    assert.deepEqual(v[1].laxor.map((l) => l.id), [e.id, c.id]);
    assert.equal(v[0].rubrik, "Vecka 53");
    assert.equal(v[1].start, new Date(2027, 0, 4).getTime());
  });
  it("elevens sida: aktuella (denna vecka och senare) och 4 veckor tidigare, nyast först", () => {
    const nu = d(2027, 1, 20, 10); // onsdag v. 3
    const iMandags = laxa(slut(2027, 1, 18)); // försenad men den här veckan
    const fredag = laxa(slut(2027, 1, 22));
    const nastaVecka = laxa(slut(2027, 1, 27), { synligFran: nu - 1000 });
    const forraVeckan = laxa(slut(2027, 1, 15));
    const v53 = laxa(slut(2026, 12, 30));
    const forGammal = laxa(slut(2026, 12, 18)); // v. 51 – mer än 4 veckor bakåt
    const dold = laxa(slut(2027, 1, 22), { synligFran: nu + 1000 });
    const arkiverad = laxa(slut(2027, 1, 21), { arkiverad: true });
    const g = grupperaElevLaxor([nastaVecka, v53, fredag, dold, forraVeckan, iMandags, arkiverad, forGammal], nu);
    assert.deepEqual(g.aktuella.map((l) => l.id), [iMandags.id, fredag.id, nastaVecka.id]);
    assert.deepEqual(g.tidigare.map((x) => x.nyckel), ["2027-W02", "2026-W53"]);
    assert.deepEqual(g.tidigare[0].laxor.map((l) => l.id), [forraVeckan.id]);
  });
});

describe("veckansLaxor (§0.1): för Klassrumsverktyget, inga elevdata", () => {
  const nu = d(2027, 1, 20, 10);
  it("bara synliga läxor med slutdatum i veckan, sorterade, med bilagornas typer", () => {
    const fre = laxa(slut(2027, 1, 22), { klar: true, elever: { e4a: true } });
    const tis = laxa(slut(2027, 1, 19));
    const son = laxa(slut(2027, 1, 24));
    const nastaMandag = laxa(slut(2027, 1, 25));
    const dold = laxa(slut(2027, 1, 21), { synligFran: nu + 1 });
    const ark = laxa(slut(2027, 1, 21), { arkiverad: true });
    const v = veckansLaxor([fre, nastaMandag, dold, son, ark, tis], nu);
    assert.deepEqual(v.map((l) => l.id), [tis.id, fre.id, son.id]);
    assert.deepEqual(v[1], {
      id: fre.id, titel: fre.titel, amne: "Svenska", klarTill: slut(2027, 1, 22), tillText: "Till fredag 22/1",
      bilagetyper: ["pdf", "text"],
    });
  });
  it("lämnar aldrig ut bock, elevdata, filadresser eller glosor", () => {
    const l = laxa(slut(2027, 1, 22), {
      klar: true, bonusar: ["glosor80:b3"], elev: { e4a: { klar: true } }, beskrivning: "hemligt?",
      bilagor: [{ id: "b3", typ: "glosor", par: [{ a: "hund", b: "dog" }] }, { id: "b4", typ: "pdf", sokvag: "laxor/4a/L/f.pdf" }],
    });
    const [ut] = veckansLaxor([l], nu);
    assert.deepEqual(Object.keys(ut).sort(), ["amne", "bilagetyper", "id", "klarTill", "tillText", "titel"]);
    const json = JSON.stringify(ut);
    for (const s of ["hund", "sokvag", "laxor/4a", "bonusar", "klar\"", "e4a"]) assert.ok(!json.includes(s), s);
  });
  it("Firestore-Timestamps går också, och en tom lista ger en tom lista", () => {
    const ms = slut(2027, 1, 21);
    const l = laxa(ms, { klarTill: { toMillis: () => ms }, synligFran: { toMillis: () => nu - 1 } });
    assert.equal(veckansLaxor([l], nu)[0].klarTill, ms);
    assert.deepEqual(veckansLaxor(undefined, nu), []);
  });
});
