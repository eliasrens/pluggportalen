// ============================================================================
// Läxor E2 (#942, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.3): gångertabell-
// övningens rena logik (src/laxor/elev/lxe-tabell-logik.js) och kopplingarna
// (lat import i elevens och lärarens krokar, snabbsvaret återanvänds).
// Ren Node: node --test test/laxor-tabell.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isMirror, seededRng } from "../src/mult/generator.js";
import { attSpara, angraSpara, nyOmgang, nyRaknare, registrera, tabellKalla } from "../src/laxor/elev/lxe-tabell-logik.js";
import { tabellNamn } from "../src/laxor/typer/tabell.js";

const kalla = (fil) => readFileSync(new URL(`../src/${fil}`, import.meta.url), "utf8");

/** Kör källan som fast-answer.js: nästa fråga dras FÖRE onAnswer (där missad anropas). */
function spela(k, n, svara) {
  const visade = [];
  let q = k.next();
  for (let i = 0; i < n; i++) {
    visade.push(q);
    const nasta = k.next();
    if (!svara(q, i)) k.missad(q);
    q = nasta;
  }
  return visade;
}

describe("tabellKalla – frågorna", () => {
  it("bara lärarens tabeller, aldrig samma fråga eller spegel två gånger i rad", () => {
    for (const b of [{ tabeller: [2] }, { tabeller: [2, 5, 10], division: true }, { tabeller: [3, 4, 6] }]) {
      const k = tabellKalla(b, { rng: seededRng(4) });
      // Var femte fel → återkommande frågor blandas in.
      const qs = spela(k, 3000, (_q, i) => i % 5 !== 0);
      for (let i = 0; i < qs.length; i++) {
        const q = qs[i];
        assert.ok(b.tabeller.includes(q.op === "div" ? q.b : q.a) || b.tabeller.includes(q.b), `${q.key} utanför ${b.tabeller}`);
        if (i) {
          assert.notEqual(q.key, qs[i - 1].key, `upprepning ${q.key}`);
          assert.ok(!isMirror(qs[i - 1], q), `spegel ${qs[i - 1].key} → ${q.key}`);
        }
      }
      if (b.division) assert.ok(qs.some((q) => q.op === "div"), "division blandas in");
    }
  });

  it("ett missat tal kommer tillbaka strax efter: två frågor emellan", () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const k = tabellKalla({ tabeller: [2, 5, 10] }, { rng: seededRng(seed) });
      const qs = spela(k, 40, (_q, i) => i !== 10);
      const miss = qs[10];
      const ater = qs.findIndex((q, i) => i > 10 && q.key === miss.key);
      assert.equal(ater, 13, `frö ${seed}: ${miss.key} kom tillbaka som nr ${ater}`);
    }
  });

  it("missas det igen kommer det tillbaka igen", () => {
    const k = tabellKalla({ tabeller: [2, 5, 10] }, { rng: seededRng(9) });
    let miss = null;
    let missar = 0;
    const qs = spela(k, 30, (q, i) => {
      if (i === 5) miss = q.key;
      if (q.key !== miss || missar >= 2) return true;
      missar++;
      return false;
    });
    const plats = qs.map((q, i) => (q.key === miss ? i : -1)).filter((i) => i >= 0);
    assert.deepEqual(plats.slice(0, 3), [5, 8, 11], `${miss}: ${plats}`);
  });

  it("samma fråga ligger bara en gång i återkön", () => {
    const k = tabellKalla({ tabeller: [2, 5, 10] }, { rng: seededRng(2) });
    const q = k.next();
    const nasta = k.next();
    k.missad(q);
    k.missad(q);
    const efter = [nasta, ...Array.from({ length: 8 }, () => k.next())];
    assert.deepEqual(efter.map((x, i) => (x.key === q.key ? i : -1)).filter((i) => i >= 0), [2]);
  });
});

describe("räknaren – rätt i rad, bästa hittills, målet", () => {
  it("rätt ökar, fel nollställer, bästa hittills följer med; målet nås vid mal", () => {
    const r = nyRaknare(5);
    for (let i = 0; i < 3; i++) registrera(r, true);
    assert.equal(r.iRad, 3);
    assert.equal(r.basta, 3);
    registrera(r, false);
    assert.equal(r.iRad, 0);
    assert.equal(r.basta, 3);
    let sista;
    for (let i = 0; i < 5; i++) sista = registrera(r, true);
    assert.deepEqual(sista, { malNatt: true, nyttBasta: true });
    assert.equal(r.klar, true);
    assert.deepEqual(registrera(r, true), { malNatt: false, nyttBasta: false }, "efter målet räknas inget förrän nästa omgång");
    nyOmgang(r);
    assert.equal(r.iRad, 0);
    assert.equal(r.klar, false);
  });

  it("standardmålet är 20 och bästa hittills börjar från bocken", () => {
    assert.equal(nyRaknare(undefined).mal, 20);
    assert.equal(nyRaknare(0).mal, 20);
    const r = nyRaknare(20, { basta: 12 });
    assert.equal(r.basta, 12);
    for (let i = 0; i < 12; i++) assert.equal(registrera(r, true).nyttBasta, false);
    assert.equal(registrera(r, true).nyttBasta, true);
    assert.equal(r.basta, 13);
  });

  it("attSpara: ökningar sedan förra sparningen; inget nytt → null; forsok = omgångar med svar", () => {
    const r = nyRaknare(20, { basta: 4 });
    assert.equal(attSpara(r), null, "inget gjort");
    registrera(r, true);
    registrera(r, false);
    registrera(r, true);
    assert.deepEqual(attSpara(r), { basta: 4, ratt: 2, forsok: 1, fore: 4 });
    assert.equal(attSpara(r), null);
    registrera(r, true);
    assert.deepEqual(attSpara(r), { basta: 4, ratt: 1, forsok: 0, fore: 4 }, "samma omgång");
    nyOmgang(r);
    assert.equal(attSpara(r), null, "en omgång utan svar räknas inte");
    for (let i = 0; i < 6; i++) registrera(r, true);
    assert.deepEqual(attSpara(r), { basta: 6, ratt: 6, forsok: 1, fore: 4 });
  });

  it("angraSpara lägger tillbaka ökningarna när skrivningen misslyckas", () => {
    const r = nyRaknare(20, { basta: 2 });
    for (let i = 0; i < 3; i++) registrera(r, true);
    const ut = attSpara(r);
    angraSpara(r, ut);
    registrera(r, true);
    assert.deepEqual(attSpara(r), { basta: 4, ratt: 4, forsok: 1, fore: 2 });
  });
});

describe("tabellNamn", () => {
  it("svenska namn", () => {
    assert.equal(tabellNamn([2]), "2:ans tabell");
    assert.equal(tabellNamn([10, 2, 5]), "2:ans, 5:ans och 10:ans tabeller");
    assert.equal(tabellNamn([3, 4]), "3:ans och 4:ans tabeller");
    assert.equal(tabellNamn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), "alla tabellerna");
  });
});

describe("kopplingarna (#942)", () => {
  it("elevens krok laddar övningen lat, och övningen använder snabbsvaret + generatorn", () => {
    // E3 (#944) laddar mynten ihop med övningen och fyller krokarna.
    assert.match(kalla("laxor/elev/lxe-bilagor.js"), /tabell: \(\) => Promise\.all\(\[import\("\.\/lxe-tabell\.js"\), import\("\.\/lxe-mynt\.js"\)\]\)\s*\.then\(\(\[m, mynt\]\) => \(mynt\.kopplaTabell\(m\.tabellMynt\), m\.tabellVy\)\)/);
    const vy = kalla("laxor/elev/lxe-tabell.js");
    assert.match(vy, /from "\.\.\/\.\.\/mult\/fast-answer\.js"/);
    assert.match(vy, /export const tabellMynt = \{ ratt: null, malNatt: null \}/, "myntkroken för E3");
    assert.match(kalla("laxor/elev/lxe-tabell-logik.js"), /createMultGenerator\(\{ tabeller: b\.tabeller, division: b\.division === true/);
  });
  it("lärarens krok: + Gångertabell laddar laxl-tabell.js lat", () => {
    assert.match(kalla("laxor/larare/laxl-bilagor.js"), /\{ typ: "tabell", text: "Gångertabell", ladda: \(\) => import\("\.\/laxl-tabell\.js"\)\.then\(\(m\) => m\.ritaTabell\) \}/);
  });
  it("ingen statisk import av övningen eller redigeraren någonstans", () => {
    for (const fil of ["laxor/elev/lxe-bilagor.js", "laxor/elev/laxor-elev-sida.js", "laxor/larare/laxl-bilagor.js", "laxor/larare/laxl-form-bilagor.js"]) {
      assert.doesNotMatch(kalla(fil), /^import .*(lxe-tabell|laxl-tabell)/m, fil);
    }
  });
});
