// Enhetstester: gemensam multiplikationsmotor (#457) – src/mult/generator.js.
// Bevisar: alla 121 kombinationer förekommer, balans över tid (shuffle-bag),
// aldrig samma fråga direkt efter, aldrig spegel (7×8 → 8×7) direkt efter,
// och att rättningen bara godtar heltal.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  createMultGenerator, makeQuestion, makeDivQuestion, tablesOf, isMirror, checkMultAnswer, seededRng, DEFAULT_WEIGHT,
} from "../src/mult/generator.js";

function draw(gen, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(gen.next());
  return out;
}

// En hel påse med default-vikt = 40 lätta (×0/×1) + 81·2 övriga.
const BAG = (() => { let n = 0; for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10; b++) n += DEFAULT_WEIGHT(a, b); return n; })();

describe("createMultGenerator – täckning och balans", () => {
  it("en påse har 202 frågor och innehåller ALLA 121 kombinationer 0–10 × 0–10", () => {
    assert.equal(BAG, 202);
    const gen = createMultGenerator({ rng: seededRng(1) });
    const seen = new Set(draw(gen, BAG).map((q) => q.key));
    assert.equal(seen.size, 121);
  });

  it("varje kombination förekommer exakt vikt-gånger per påse (balans) över många påsar", () => {
    for (const seed of [2, 3, 4, 99, 12345]) {
      const gen = createMultGenerator({ rng: seededRng(seed) });
      const counts = new Map();
      const bags = 20;
      for (const q of draw(gen, BAG * bags)) counts.set(q.key, (counts.get(q.key) || 0) + 1);
      for (let a = 0; a <= 10; a++) {
        for (let b = 0; b <= 10; b++) {
          const want = DEFAULT_WEIGHT(a, b) * bags;
          const got = counts.get(`${a}x${b}`) || 0;
          // Påsgränsen kan skjuta en krockande post in i nästa påse → ±1.
          assert.ok(Math.abs(got - want) <= 1, `seed ${seed} ${a}x${b}: ${got} ≠ ${want}`);
        }
      }
    }
  });

  it("inget tabell-snedfördelning: varje tabell 2–9 får lika många frågor, lätta ca 20 %", () => {
    const gen = createMultGenerator({ rng: seededRng(7) });
    const qs = draw(gen, BAG * 10);
    const easy = qs.filter((q) => q.a <= 1 || q.b <= 1).length / qs.length;
    assert.ok(easy > 0.18 && easy < 0.22, `andel lätta ${easy}`);
    const perTable = new Array(11).fill(0);
    for (const q of qs) for (const t of q.tables) perTable[t]++;
    const mid = perTable.slice(2, 10);
    assert.ok(Math.max(...mid) - Math.min(...mid) <= 2, `tabell 2–9 obalanserad: ${mid}`);
  });

  it("aldrig samma fråga två gånger i rad (100 000 dragningar, flera frön)", () => {
    for (const seed of [11, 22, 33]) {
      const gen = createMultGenerator({ rng: seededRng(seed) });
      let prev = gen.next();
      for (let i = 0; i < 100000; i++) {
        const q = gen.next();
        assert.notEqual(q.key, prev.key, `upprepning ${q.key} vid ${i}`);
        prev = q;
      }
    }
  });

  it("aldrig spegelvänd fråga direkt efter (7×8 → 8×7), men båda förekommer över tid", () => {
    const gen = createMultGenerator({ rng: seededRng(5) });
    const qs = draw(gen, 50000);
    for (let i = 1; i < qs.length; i++) {
      assert.ok(!isMirror(qs[i - 1], qs[i]), `spegel ${qs[i - 1].key} → ${qs[i].key} vid ${i}`);
    }
    const keys = new Set(qs.map((q) => q.key));
    assert.ok(keys.has("7x8") && keys.has("8x7"));
  });

  it("håller även för små intervall (2–3) där krockar är vanliga", () => {
    const gen = createMultGenerator({ min: 2, max: 3, rng: seededRng(8) });
    const qs = draw(gen, 2000);
    for (let i = 1; i < qs.length; i++) {
      assert.notEqual(qs[i].key, qs[i - 1].key);
      assert.ok(!isMirror(qs[i - 1], qs[i]));
    }
    assert.equal(new Set(qs.map((q) => q.key)).size, 4);
  });

  it("samma frö ger samma ström (reproducerbart) och fungerar med Math.random", () => {
    const k1 = draw(createMultGenerator({ rng: seededRng(42) }), 50).map((q) => q.key);
    const k2 = draw(createMultGenerator({ rng: seededRng(42) }), 50).map((q) => q.key);
    assert.deepEqual(k1, k2);
    const q = createMultGenerator().next();
    assert.ok(q.a >= 0 && q.a <= 10 && q.b >= 0 && q.b <= 10);
  });

  it("egen vikt (likafördelning) och ogiltigt intervall kastar", () => {
    const gen = createMultGenerator({ rng: seededRng(9), weight: () => 1 });
    assert.equal(new Set(draw(gen, 121).map((q) => q.key)).size, 121);
    assert.throws(() => createMultGenerator({ min: 5, max: 2 }));
  });
});

describe("frågeform, tabeller och rättning", () => {
  it("makeQuestion bär facit, nyckel, text och tabeller", () => {
    assert.deepEqual(makeQuestion(7, 8), { key: "7x8", a: 7, b: 8, answer: 56, tables: [7, 8], text: "7 × 8" });
    assert.deepEqual(tablesOf(6, 6), [6]);
    assert.ok(isMirror(makeQuestion(7, 8), makeQuestion(8, 7)));
    assert.ok(!isMirror(makeQuestion(7, 7), makeQuestion(7, 7)));
  });

  it("checkMultAnswer: rätt, fel, blanksteg ok, tomt/skräp/negativt/decimal = ogiltigt", () => {
    const q = makeQuestion(7, 8);
    assert.deepEqual(checkMultAnswer(q, "56"), { valid: true, correct: true, given: 56, correctAnswer: 56 });
    assert.equal(checkMultAnswer(q, " 56 ").correct, true);
    assert.equal(checkMultAnswer(q, "54").correct, false);
    assert.equal(checkMultAnswer(q, "54").valid, true);
    assert.equal(checkMultAnswer(q, 56).correct, true);
    for (const bad of ["", "  ", "abc", "-56", "5.6", "5,6", "12345", null, undefined]) {
      assert.equal(checkMultAnswer(q, bad).valid, false, `"${bad}"`);
    }
    assert.equal(checkMultAnswer(makeQuestion(0, 9), "0").correct, true);
  });
});

// ---------------------------------------------------------------------------
// #942 (Läxor §4.3): opts.tabeller och division. Standardläget (Mattematchen,
// Live, Meteorstormen, Matchdagen) måste ge EXAKT samma ström som före #942.
// ---------------------------------------------------------------------------

/** Kort fingeravtryck av 5 000 dragningar (hela frågeobjekten i ordning). */
function avtryck(opts) {
  const gen = createMultGenerator(opts);
  const h = createHash("sha256");
  for (let i = 0; i < 5000; i++) h.update(JSON.stringify(gen.next()) + "\n");
  return h.digest("hex").slice(0, 16);
}

/** Oordnat par: 2×7 och 7×2 → "2,7". */
const par = (q) => [q.a, q.b].sort((x, y) => x - y).join(",");

describe("createMultGenerator – standardläget oförändrat (#942)", () => {
  // Avtrycken är tagna med generator.js FÖRE #942 (git show e506e802:src/mult/generator.js).
  const FORE = [
    ["standard, frö 1", { rng: seededRng(1) }, "9b88410a8f5fef3f"],
    ["standard, frö 42", { rng: seededRng(42) }, "a262e8ff80e58937"],
    ["intervall 2–3", { min: 2, max: 3, rng: seededRng(8) }, "22c7bcddbbb84593"],
    ["intervall 7–7", { min: 7, max: 7, rng: seededRng(3) }, "3c6663d54b6e4ba8"],
    ["egen vikt", { rng: seededRng(9), weight: () => 1 }, "215640a34afc6cc3"],
    ["tabeller: undefined", { rng: seededRng(5), tabeller: undefined }, "3650246f80aaf582"],
    ["tabeller: null", { rng: seededRng(5), tabeller: null }, "3650246f80aaf582"],
    ["division utan tabeller ignoreras", { rng: seededRng(5), division: true }, "3650246f80aaf582"],
  ];
  for (const [namn, opts, want] of FORE) {
    it(`samma ström som före #942: ${namn}`, () => assert.equal(avtryck(opts), want));
  }

  it("frågorna i standardläget har ingen op-nyckel (samma form som förut)", () => {
    const gen = createMultGenerator({ rng: seededRng(1) });
    for (const q of draw(gen, 300)) assert.deepEqual(Object.keys(q), ["key", "a", "b", "answer", "tables", "text"]);
  });
});

describe("createMultGenerator – opts.tabeller (#942)", () => {
  it("bara 2:an: varje fråga har faktorn 2 (2×0 … 2×10 och 0×2 … 10×2), alla 21 nycklar över tid", () => {
    for (const seed of [1, 2, 3, 77]) {
      const gen = createMultGenerator({ tabeller: [2], rng: seededRng(seed) });
      const qs = draw(gen, 440);
      assert.equal(gen.peekBagSize(), 0, "en påse = 11 par");
      for (const q of qs) {
        assert.ok(q.a === 2 || q.b === 2, `${q.key} saknar 2`);
        assert.equal(q.answer, q.a * q.b);
        assert.equal(q.op, undefined);
      }
      assert.equal(new Set(qs.map((q) => q.key)).size, 21, `frö ${seed}`);
    }
  });

  it("en påse med tabeller innehåller varje par EN gång i en ordning (ingen spegel i samma påse)", () => {
    for (const [tabeller, antalPar] of [[[2], 11], [[2, 5, 10], 30], [[3, 4, 6], 30], [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 66]]) {
      for (const seed of [1, 9, 123]) {
        // Mät påse för påse med en ny generator (första påsen dras orörd utom spegelbyte mot förra frågan).
        const gen = createMultGenerator({ tabeller, rng: seededRng(seed) });
        const qs = draw(gen, antalPar);
        assert.equal(gen.peekBagSize(), 0, `${tabeller}: påsen ska vara ${antalPar} stor`);
        const parSett = new Set(qs.map(par));
        assert.equal(parSett.size, antalPar, `${tabeller} frö ${seed}: dubblett/spegel i påsen`);
        for (const q of qs) assert.ok(tabeller.includes(q.a) || tabeller.includes(q.b), `${q.key} utanför ${tabeller}`);
      }
    }
  });

  it("2, 5, 10: båda ordningarna förekommer över tid (2×7 och 7×2), ingen annan tabell än de valda", () => {
    const gen = createMultGenerator({ tabeller: [10, 5, 2, 5], rng: seededRng(31) });
    const qs = draw(gen, 3000);
    const keys = new Set(qs.map((q) => q.key));
    for (const k of ["2x7", "7x2", "5x9", "9x5", "10x3", "3x10", "2x5", "5x2", "10x10", "0x2", "2x0"]) assert.ok(keys.has(k), k);
    for (const q of qs) assert.ok([2, 5, 10].includes(q.a) || [2, 5, 10].includes(q.b), q.key);
    // 30 par, 3000 dragningar → varje par ca 100 gånger (balans som i standardläget).
    const perPar = new Map();
    for (const q of qs) perPar.set(par(q), (perPar.get(par(q)) || 0) + 1);
    assert.equal(perPar.size, 30);
    for (const [p, n] of perPar) assert.ok(n >= 98 && n <= 102, `${p}: ${n}`);
  });

  it("aldrig samma fråga eller spegel direkt efter, även med bara 2:an", () => {
    for (const opts of [{ tabeller: [2] }, { tabeller: [2], division: true }, { tabeller: [7], min: 7, max: 7, division: true }]) {
      const gen = createMultGenerator({ ...opts, rng: seededRng(17) });
      const qs = draw(gen, 20000);
      for (let i = 1; i < qs.length; i++) {
        assert.notEqual(qs[i].key, qs[i - 1].key, `upprepning ${qs[i].key}`);
        assert.ok(!isMirror(qs[i - 1], qs[i]), `spegel ${qs[i - 1].key} → ${qs[i].key}`);
      }
    }
  });

  it("division: 14 ÷ 2 blandas in, nämnaren är tabellen, aldrig ÷ 0, facit är heltal", () => {
    const gen = createMultGenerator({ tabeller: [0, 2], division: true, rng: seededRng(3) });
    // 0:an + 2:an = 21 par + 11 divisioner med 2 (0:an ger ingen division) = 32 per påse.
    const qs = draw(gen, 32 * 50);
    const div = qs.filter((q) => q.op === "div");
    assert.ok(div.length >= 50 * 11 - 2 && div.length <= 50 * 11 + 2, `antal division ${div.length}`);
    const keys = new Set(div.map((q) => q.key));
    for (let k = 0; k <= 10; k++) assert.ok(keys.has(`${2 * k}:2`), `${2 * k} ÷ 2`);
    for (const q of div) {
      assert.equal(q.b, 2);
      assert.equal(q.a, q.answer * 2);
      assert.equal(q.text, `${q.a} ÷ 2`);
      assert.deepEqual(q.tables, [2]);
    }
    assert.deepEqual(makeDivQuestion(14, 2), { key: "14:2", a: 14, b: 2, answer: 7, tables: [2], text: "14 ÷ 2", op: "div" });
    assert.equal(checkMultAnswer(makeDivQuestion(14, 2), "7").correct, true);
    assert.equal(checkMultAnswer(makeDivQuestion(14, 2), "28").correct, false);
  });

  it("division krockar inte med multiplikation: 10 ÷ 2 är inte samma fråga som 10 × 2 och ingen spegel", () => {
    assert.ok(!isMirror(makeDivQuestion(2, 1), makeQuestion(1, 2)));
    assert.ok(!isMirror(makeDivQuestion(10, 2), makeDivQuestion(2, 10)));
  });

  it("ogiltiga tabeller kastar (tom lista, utanför 0–10, decimaltal)", () => {
    for (const tabeller of [[], [11], [-1], [2.5], ["2"], 2]) {
      assert.throws(() => createMultGenerator({ tabeller }), /tabeller/, JSON.stringify(tabeller));
    }
  });

  it("samma frö ger samma ström i tabelläget", () => {
    const a = draw(createMultGenerator({ tabeller: [3, 4, 6], division: true, rng: seededRng(5) }), 500).map((q) => q.key);
    const b = draw(createMultGenerator({ tabeller: [3, 4, 6], division: true, rng: seededRng(5) }), 500).map((q) => q.key);
    assert.deepEqual(a, b);
  });
});
