// ============================================================================
// Läxor E (#943, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.2): glosövningens
// rena logik (src/laxor/elev/lxe-glosor-logik.js) – riktningen, vändkorten,
// Para ihop-brädena, Skriv-omgångarna (missade ord oftare), procent/bästa och
// språket för uppläsningen. Plus att Para ihop-brädet i games-match.js finns
// kvar som export och att Plugga-läget fortfarande använder det.
// Ren Node: node --test test/laxor-glosor.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  PARA_MAX, TILLBAKA_EFTER, blanda, glosKort, lekInteAn, lekKan, lekKort, nyLek, nyttResultat, paraOmgangar, paraPar,
  procent, rekordText, skrivOmgang, sprakKod,
} from "../src/laxor/elev/lxe-glosor-logik.js";

/** Deterministisk slump (mulberry32). */
function rng(fro = 1) {
  let a = fro >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const bilaga = (n, extra = {}) => ({
  id: "b1", typ: "glosor", fran: "Svenska", till: "Engelska",
  par: Array.from({ length: n }, (_, i) => ({ a: `ord${i}`, b: `word${i}` })),
  ...extra,
});

describe("glosKort och riktningen", () => {
  it("sv→en: ordet på svenska visas, engelska är svaret", () => {
    const g = glosKort(bilaga(3));
    assert.equal(g.fran, "Svenska");
    assert.equal(g.till, "Engelska");
    assert.deepEqual(g.kort.map((k) => [k.id, k.fram, k.bak]), [[0, "ord0", "word0"], [1, "ord1", "word1"], [2, "ord2", "word2"]]);
  });
  it("en→sv byter plats på allt, id:n är desamma", () => {
    const g = glosKort(bilaga(2), true);
    assert.equal(g.fran, "Engelska");
    assert.equal(g.till, "Svenska");
    assert.deepEqual(g.kort.map((k) => [k.id, k.fram, k.bak]), [[0, "word0", "ord0"], [1, "word1", "ord1"]]);
  });
  it("saknade rubriker blir Svenska/Engelska, tomma rader hoppas över", () => {
    const g = glosKort({ par: [{ a: " hund ", b: "dog" }, { a: "", b: "" }, { a: "katt", b: "cat" }] });
    assert.equal(g.fran, "Svenska");
    assert.equal(g.till, "Engelska");
    assert.deepEqual(g.kort.map((k) => k.fram), ["hund", "katt"]);
  });
  it("samma ord två gånger: båda översättningarna godtas för båda korten", () => {
    const g = glosKort({ par: [{ a: "glad", b: "happy" }, { a: "Glad", b: "glad" }, { a: "hund", b: "dog" }] });
    assert.deepEqual(g.kort[0].godtar, ["happy", "glad"]);
    assert.deepEqual(g.kort[1].godtar, ["happy", "glad"]);
    assert.deepEqual(g.kort[2].godtar, ["dog"]);
  });
});

describe("sprakKod (uppläsningen)", () => {
  it("kolumnrubrikerna ger rätt språk", () => {
    assert.equal(sprakKod("Svenska"), "sv-SE");
    assert.equal(sprakKod("engelska"), "en-GB");
    assert.equal(sprakKod(" Spanska "), "es-ES");
    assert.equal(sprakKod("TYSKA"), "de-DE");
    assert.equal(sprakKod("Franska"), "fr-FR");
    assert.equal(sprakKod("English"), "en-GB");
    assert.equal(sprakKod("Español"), "es-ES");
    assert.equal(sprakKod("Deutsch"), "de-DE");
    assert.equal(sprakKod("Français"), "fr-FR");
  });
  it("okänd rubrik → ingen uppläsning", () => {
    assert.equal(sprakKod("Ord"), null);
    assert.equal(sprakKod("Finska"), null);
    assert.equal(sprakKod(""), null);
    assert.equal(sprakKod(undefined), null);
  });
});

describe("Lär dig – vändkorten", () => {
  it("Kan tar bort kortet; leken är slut när alla är Kan", () => {
    const lek = nyLek(glosKort(bilaga(3)).kort, rng(2));
    const sett = new Set();
    while (lekKort(lek) !== null) {
      sett.add(lekKort(lek));
      lekKan(lek);
    }
    assert.equal(lek.kan, 3);
    assert.deepEqual([...sett].sort(), [0, 1, 2]);
  });
  it(`Inte än: kortet kommer tillbaka efter ${TILLBAKA_EFTER} andra kort`, () => {
    const lek = nyLek(glosKort(bilaga(8)).kort, rng(3));
    const forst = lekKort(lek);
    lekInteAn(lek);
    for (let n = 0; n < TILLBAKA_EFTER; n++) {
      assert.notEqual(lekKort(lek), forst);
      lekKan(lek);
    }
    assert.equal(lekKort(lek), forst);
  });
  it("Inte än med få kort kvar: kortet hamnar sist, och ensamt kort kommer direkt igen", () => {
    const lek = nyLek(glosKort(bilaga(2)).kort, rng(4));
    const [x, y] = lek.ko;
    lekInteAn(lek);
    assert.deepEqual(lek.ko, [y, x]);
    lekKan(lek);
    lekInteAn(lek);
    assert.deepEqual(lek.ko, [x]);
    assert.equal(lek.kan, 1);
  });
  it("leken är blandad", () => {
    const ordning = nyLek(glosKort(bilaga(20)).kort, rng(5)).ko;
    assert.notDeepEqual(ordning, [...ordning].sort((a, b) => a - b));
  });
});

describe("Para ihop – bräden", () => {
  it(`högst ${PARA_MAX} par per bräde, jämnt fördelat, alla ord med en gång`, () => {
    const fall = [[2, [2]], [6, [6]], [7, [4, 3]], [12, [6, 6]], [13, [5, 5, 3]], [40, [6, 6, 6, 6, 6, 6, 4]]];
    for (const [n, storlekar] of fall) {
      const b = paraOmgangar(glosKort(bilaga(n)).kort, rng(n));
      assert.deepEqual(b.map((x) => x.length), storlekar, `${n} ord`);
      assert.deepEqual(b.flat().map((k) => k.id).sort((x, y) => x - y), [...Array(n).keys()]);
    }
  });
  it("inga ord → inga bräden", () => assert.deepEqual(paraOmgangar([]), []));
  it("paraPar: ett par per ord", () => {
    assert.deepEqual(paraPar(glosKort(bilaga(2)).kort), [
      { id: 0, term: "ord0", definition: "word0" }, { id: 1, term: "ord1", definition: "word1" },
    ]);
  });
  it("paraPar: samma ord flera gånger (på någon sida) blir ett par – inga likadana kort", () => {
    const g = glosKort({ par: [
      { a: "glad", b: "happy" }, { a: "Glad", b: "cheerful" }, { a: "lycklig", b: "happy" },
      { a: "hund", b: "dog" }, { a: "hund", b: "dog" }, { a: "katt", b: "cat" },
    ] });
    assert.deepEqual(paraPar(g.kort), [
      { id: 0, term: "glad / lycklig", definition: "happy / cheerful" },
      { id: 3, term: "hund", definition: "dog" },
      { id: 5, term: "katt", definition: "cat" },
    ]);
    // en→sv: samma grupper, sidorna byter plats
    assert.deepEqual(paraPar(glosKort({ par: [{ a: "glad", b: "happy" }, { a: "glad", b: "cheerful" }] }, true).kort),
      [{ id: 0, term: "happy / cheerful", definition: "glad" }]);
  });
});

describe("Skriv – omgångarna", () => {
  const kort = glosKort(bilaga(10)).kort;
  it("första omgången: varje ord exakt en gång, blandat", () => {
    const l = skrivOmgang(kort, [], rng(6));
    assert.deepEqual([...l].sort((a, b) => a - b), [...Array(10).keys()]);
    assert.notDeepEqual(l, [...Array(10).keys()]);
  });
  it("nästa omgång: de missade orden kommer en gång extra – aldrig två gånger i rad", () => {
    for (let s = 1; s <= 50; s++) {
      const l = skrivOmgang(kort, [3, 7, 3], rng(s));
      assert.equal(l.length, 12, "10 ord + 2 missade (3 bara en gång extra)");
      assert.equal(l.filter((x) => x === 3).length, 2);
      assert.equal(l.filter((x) => x === 7).length, 2);
      for (let i = 1; i < l.length; i++) assert.notEqual(l[i], l[i - 1], `samma ord två gånger i rad (frö ${s})`);
    }
  });
  it("ordningen skiljer sig mellan omgångar", () => {
    const a = skrivOmgang(kort, [], rng(7));
    const b = skrivOmgang(kort, [], rng(8));
    assert.notDeepEqual(a, b);
  });
  it("okända id:n i missade ignoreras; två ord där ett missats går ändå", () => {
    assert.equal(skrivOmgang(kort, [99], rng(9)).length, 10);
    const tva = glosKort(bilaga(2)).kort;
    for (let s = 1; s < 20; s++) {
      const l = skrivOmgang(tva, [0], rng(s));
      assert.equal(l.length, 3);
      assert.deepEqual(l, [0, 1, 0]);
    }
  });
  it("missade ord kommer oftare än de andra i det långa loppet", () => {
    const r = rng(10);
    let missat = 0;
    let andra = 0;
    for (let n = 0; n < 200; n++) {
      const l = skrivOmgang(kort, [2], r);
      missat += l.filter((x) => x === 2).length;
      andra += l.filter((x) => x === 5).length;
    }
    assert.equal(missat, 400);
    assert.equal(andra, 200);
  });
});

describe("procent och bästa", () => {
  it("procent avrundas, 0 frågor = 0", () => {
    assert.equal(procent(11, 14), 79);
    assert.equal(procent(14, 14), 100);
    assert.equal(procent(0, 5), 0);
    assert.equal(procent(0, 0), 0);
  });
  it("nyttResultat: bästa växer bara, första 80/100 bara när man passerar", () => {
    assert.deepEqual(nyttResultat(0, 79), { basta: 79, nyttBasta: true, forsta80: false, forsta100: false });
    assert.deepEqual(nyttResultat(79, 80), { basta: 80, nyttBasta: true, forsta80: true, forsta100: false });
    assert.deepEqual(nyttResultat(80, 90), { basta: 90, nyttBasta: true, forsta80: false, forsta100: false });
    assert.deepEqual(nyttResultat(90, 50), { basta: 90, nyttBasta: false, forsta80: false, forsta100: false });
    assert.deepEqual(nyttResultat(50, 100), { basta: 100, nyttBasta: true, forsta80: true, forsta100: true });
    assert.deepEqual(nyttResultat(100, 100), { basta: 100, nyttBasta: false, forsta80: false, forsta100: false });
    assert.deepEqual(nyttResultat(undefined, 120), { basta: 100, nyttBasta: true, forsta80: true, forsta100: true });
  });
});

describe("blanda", () => {
  it("rör inte originalet och behåller alla element", () => {
    const a = [1, 2, 3, 4];
    const b = blanda(a, rng(11));
    assert.deepEqual(a, [1, 2, 3, 4]);
    assert.deepEqual([...b].sort(), [1, 2, 3, 4]);
  });
});

describe("Para ihop återanvänds ur Plugga (games-match.js)", () => {
  const src = readFileSync(new URL("../src/games-match.js", import.meta.url), "utf8");
  it("mountPara är exporterad och Plugga-läget går genom den", () => {
    assert.match(src, /export function mountPara\(body, pairs, \{ hint = /);
    const startPara = src.slice(src.indexOf("export function startPara"), src.indexOf("export function mountPara"));
    assert.match(startPara, /mountPara\(body, pairs, \{/);
    assert.match(startPara, /showResult\(/, "Plugga-läget visar resultatet med mynt som förut");
  });
  it("lxe-glosor-para.js laddar brädet lat (inte i bootgrafen)", () => {
    const para = readFileSync(new URL("../src/laxor/elev/lxe-glosor-para.js", import.meta.url), "utf8");
    assert.match(para, /await import\("\.\.\/\.\.\/games-match\.js"\)/);
    assert.doesNotMatch(para, /^import .*games-match/m);
  });
});

describe("raden under resultatet (#945)", () => {
  it("nytt rekord, bästa hittills – aldrig 'Bästa hittills: 0 %'", () => {
    assert.equal(rekordText(60, 0), "Nytt rekord!");
    assert.equal(rekordText(60, 80), "Bästa hittills: 80 %");
    assert.equal(rekordText(80, 80), "Bästa hittills: 80 %");
    assert.equal(rekordText(0, 0), "Kör igen – det går bättre för varje gång!");
    assert.doesNotMatch(rekordText(0, 0), /0 %/);
  });
});

describe("övningen syns utan att skrolla (#945)", () => {
  it("ett valt steg skrollar stegraden överst", () => {
    const src = readFileSync(new URL("../src/laxor/elev/lxe-glosor.js", import.meta.url), "utf8");
    const byt = /function byt\(nytt\) \{([\s\S]*?)\n  \}/.exec(src)[1];
    assert.match(byt, /if \(s\) \{[\s\S]*querySelector\("\.lxe-glos-steg"\)\?\.scrollIntoView\?\.\(\{ block: "start" \}\)/);
  });
});
