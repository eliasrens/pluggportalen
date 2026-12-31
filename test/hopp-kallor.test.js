// Havshoppet (#967): frågekällorna (src/hopp/hopp-kallor.js).
// Ren Node: node --test test/hopp-kallor.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeDivQuestion, seededRng } from "../src/mult/generator.js";
import { divisionsAlternativ, quizFragor, tabellFragor } from "../src/hopp/hopp-kallor.js";

const ALLA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const rattSvar = (f) => f.alternativ.filter((a) => a.ratt).map((a) => a.text);

function kollaAlternativ(f, antal) {
  assert.equal(f.alternativ.length, antal, f.text);
  assert.equal(rattSvar(f).length, 1, f.text);
  assert.equal(new Set(f.alternativ.map((a) => a.text)).size, antal, `dubblett: ${f.text}`);
}

test("tabeller: ett rätt svar, inga dubbletter, inget negativt för alla tal 0–10, även division", () => {
  const sedda = new Set();
  for (let fro = 1; fro <= 20; fro++) {
    const k = tabellFragor({ tabeller: ALLA, division: true }, { rng: seededRng(fro) });
    for (let i = 0; i < 400; i++) {
      const f = k.next();
      sedda.add(f.text);
      kollaAlternativ(f, 4);
      assert.ok(f.alternativ.every((a) => /^\d+$/.test(a.text)), f.text);
      const [, a, op, b] = f.text.match(/^(\d+) ([×÷]) (\d+)$/);
      const facit = String(op === "×" ? a * b : a / b);
      assert.deepEqual(rattSvar(f), [facit]);
      assert.equal(f.forklaring, `${f.text} = ${facit}`);
    }
  }
  for (const a of ALLA) for (const b of ALLA) {
    assert.ok(sedda.has(`${a} × ${b}`), `${a} × ${b} prövades aldrig`);
    if (b) assert.ok(sedda.has(`${a * b} ÷ ${b}`), `${a * b} ÷ ${b} prövades aldrig`);
  }
});

test("division: felsvaren ligger nära kvoten och facit är inte alltid i mitten", () => {
  const rng = seededRng(5);
  const platser = new Set();
  for (const d of ALLA.slice(1)) for (const kvot of ALLA) for (let n = 0; n < 50; n++) {
    const { options, answerIndex } = divisionsAlternativ(makeDivQuestion(d * kvot, d), rng);
    assert.equal(options[answerIndex], kvot);
    assert.equal(new Set(options).size, 4);
    assert.ok(options.every((o) => o >= 0 && Math.abs(o - kvot) <= 3), `${kvot}: ${options}`);
    if (kvot === 7) platser.add(options.filter((o) => o < 7).length);
  }
  assert.deepEqual([...platser].sort(), [0, 1, 2, 3]);
});

test("division blandas bara in när den är vald", () => {
  const har = (division) => {
    const k = tabellFragor({ tabeller: [3], division }, { rng: seededRng(1) });
    return Array.from({ length: 60 }, () => k.next().text).some((t) => t.includes("÷"));
  };
  assert.deepEqual([har(false), har(true)], [false, true]);
});

test("ett missat tal kommer tillbaka med två frågor emellan när nästa dras före missad", () => {
  for (let fro = 1; fro <= 8; fro++) {
    const k = tabellFragor({ tabeller: [2, 5, 10] }, { rng: seededRng(fro) });
    const fraga = k.next();
    const nasta = k.next();
    k.missad(fraga);
    const efter = [nasta, k.next(), k.next()].map((f) => f.text);
    assert.equal(efter.indexOf(fraga.text), 2, `frö ${fro}: ${efter}`);
  }
});

const quiz = (n, antal = 4) =>
  Array.from({ length: n }, (_, i) => ({
    question: `F${i}`,
    options: Array.from({ length: antal }, (_, j) => `svar ${j}`),
    answerIndex: i % antal,
  }));

test("quiz: två, tre, fyra och fler än fyra svar", () => {
  for (const [antal, block] of [[2, 2], [3, 3], [4, 4], [7, 4]]) {
    const k = quizFragor(quiz(14, antal), { rng: seededRng(antal) });
    const fel = new Set();
    for (let i = 0; i < 200; i++) {
      const f = k.next();
      kollaAlternativ(f, block);
      assert.deepEqual(rattSvar(f), [`svar ${Number(f.text.slice(1)) % antal}`]);
      for (const a of f.alternativ) if (!a.ratt) fel.add(a.text);
    }
    assert.equal(fel.size, antal, "alla fel kan dras");
  }
});

test("quiz: ingen upprepning förrän alla använts, och aldrig samma två gånger i rad", () => {
  for (let fro = 1; fro <= 30; fro++) {
    const k = quizFragor(quiz(5), { rng: seededRng(fro) });
    const texter = Array.from({ length: 25 }, () => {
      const f = k.next();
      k.missad(f);
      return f.text;
    });
    for (let i = 0; i < 25; i += 5) assert.equal(new Set(texter.slice(i, i + 5)).size, 5);
    for (let i = 1; i < 25; i++) assert.notEqual(texter[i], texter[i - 1]);
  }
});

test("quiz: frågor med lästext tas inte med, och bara sådana ger ingen källa", () => {
  const [a, b] = quiz(2);
  const k = quizFragor([{ ...a, passage: "En text" }, b]);
  assert.deepEqual([k.next().text, k.next().text], ["F1", "F1"]);
  assert.equal(quizFragor([{ ...a, passage: "En text" }]), null);
  assert.equal(quizFragor([]), null);
  assert.equal(quizFragor(undefined), null);
});

test("quiz: lika svar slås ihop, trasiga frågor hoppas över, förklaring och kategori följer med", () => {
  const f = quizFragor([
    { question: "Trasig", options: ["a", "b"], answerIndex: 5 },
    { question: "Bara ett svar", options: ["a", " a "], answerIndex: 0 },
    { question: "Hel", options: ["ja", "ja ", "nej", "nej"], answerIndex: 0, explanation: "Därför.", category: "fakta" },
  ]).next();
  assert.equal(f.text, "Hel");
  kollaAlternativ(f, 2);
  assert.deepEqual([f.forklaring, f.kategori], ["Därför.", "fakta"]);
  assert.ok(!("forklaring" in quizFragor(quiz(1)).next()));
});
