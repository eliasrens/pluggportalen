// ============================================================================
// Läxor E (#943, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.2, §8): rättningen i
// glosövningens "Skriv" (src/laxor/glosor-rattning.js) – versaler, mellanslag,
// to/a/the, "nästan rätt", å/ä/ö, ñ, ü.
// Ren Node: node --test test/laxor-glosor-rattning.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { avstand, normalisera, rattaGlosa } from "../src/laxor/glosor-rattning.js";

const ratt = (svar, facit) => assert.equal(rattaGlosa(svar, facit).ratt, true, `"${svar}" ska vara rätt för "${facit}"`);
const fel = (svar, facit) => {
  const r = rattaGlosa(svar, facit);
  assert.equal(r.ratt, false, `"${svar}" ska vara fel för "${facit}"`);
  assert.equal(r.nastan, false, `"${svar}" ska inte vara nästan för "${facit}"`);
};
const nastan = (svar, facit) => {
  const r = rattaGlosa(svar, facit);
  assert.equal(r.ratt, false, `"${svar}" ska INTE räknas som rätt för "${facit}"`);
  assert.equal(r.nastan, true, `"${svar}" ska vara nästan rätt för "${facit}"`);
  assert.equal(r.facit, String(facit).trim(), "facit visas som läraren skrev det");
};

describe("versaler och mellanslag", () => {
  it("versaler spelar ingen roll", () => {
    ratt("DOG", "dog");
    ratt("Dog", "dog");
    ratt("dog", "Dog");
    ratt("hUnD", "Hund");
  });
  it("mellanslag i början och slutet ignoreras", () => {
    ratt("  dog  ", "dog");
    ratt("\tdog\n", "dog");
    ratt("dog", " dog ");
  });
  it("dubbla mellanslag inne i svaret räknas som ett", () => {
    ratt("ice  cream", "ice cream");
    ratt("ice cream", "ice   cream");
  });
  it("punkt eller utropstecken sist ignoreras", () => {
    ratt("hello!", "hello");
    ratt("hello.", "hello");
    ratt("hello", "Hello!");
  });
  it("tomt svar är aldrig rätt eller nästan", () => {
    fel("", "dog");
    fel("   ", "dog");
    fel(undefined, "dog");
  });
});

describe("to / att", () => {
  it('"to run" = "run" åt båda hållen', () => {
    ratt("run", "to run");
    ratt("to run", "run");
    ratt("to run", "to run");
    ratt("TO RUN", "run");
  });
  it('"att springa" = "springa" (samma sak på svenska)', () => {
    ratt("springa", "att springa");
    ratt("att springa", "springa");
  });
  it('"to" mitt i eller ensamt tas inte bort', () => {
    fel("run to", "run");
    ratt("to", "to");
    fel("to", "run");
    ratt("tomato", "tomato");
  });
});

describe("a / an / the före substantiv", () => {
  it("godtas med eller utan, åt båda hållen", () => {
    ratt("dog", "a dog");
    ratt("a dog", "dog");
    ratt("the dog", "dog");
    ratt("dog", "the dog");
    ratt("an apple", "apple");
    ratt("apple", "an apple");
    ratt("the apple", "an apple");
    ratt("A Dog", "dog");
  });
  it("bara artikeln är inte rätt, och ord som börjar likadant påverkas inte", () => {
    fel("the", "dog");
    fel("a", "dog");
    ratt("apple", "apple");
    ratt("theatre", "theatre");
    ratt("another", "another");
    fel("other", "another");
  });
  it("artikel efter to-formen tas inte bort två gånger på fel ställe", () => {
    ratt("to the", "to the"); // "the" ensamt efter "to"
  });
});

describe("nästan rätt (ett tecken fel) räknas inte som rätt", () => {
  it("ett tecken bytt, saknas, för mycket eller två bredvid varandra i fel ordning", () => {
    nastan("dgo", "dog");
    nastan("dogg", "dog");
    nastan("dg", "dog");
    nastan("dob", "dog");
    fel("elefant", "elephant"); // ph → f är två tecken
    nastan("beautifull", "beautiful");
    nastan("freind", "friend");
  });
  it("nästan även när artikeln eller to finns med", () => {
    nastan("a dgo", "dog");
    nastan("to rum", "to run");
  });
  it("två tecken fel är bara fel", () => {
    fel("dgoo", "dog");
    fel("cat", "dog");
    fel("beutifull", "beautiful");
  });
  it("ord på ett tecken är aldrig nästan", () => {
    fel("b", "a");
    fel("y", "x");
  });
  it("facit i svaret är lärarens text, trimmad", () => {
    assert.equal(rattaGlosa("dgo", "  Dog ").facit, "Dog");
    assert.equal(rattaGlosa("dog", "Dog").facit, "Dog");
  });
});

describe("å, ä, ö, ñ, ü", () => {
  it("svenska bokstäver: versaler godtas, utan prickar är nästan", () => {
    ratt("HÄST", "häst");
    ratt("Ö", "ö");
    ratt("blåbär", "BLÅBÄR");
    nastan("hast", "häst");
    nastan("blabär", "blåbär");
    nastan("smor", "smör");
    fel("blabar", "blåbär"); // två tecken fel
  });
  it("ñ och ü", () => {
    ratt("ESPAÑOL", "español");
    ratt("niño", "NIÑO");
    nastan("espanol", "español");
    ratt("GRÜN", "grün");
    ratt("über", "Über");
    nastan("grun", "grün");
    nastan("uber", "über");
  });
  it("samma bokstav som ett eller två Unicode-tecken (NFC/NFD) är samma", () => {
    ratt("häst", "häst");
    ratt("häst", "häst");
    ratt("español", "español");
    ratt("grün", "grün");
  });
  it("franska accenter och tyskt ß är egna tecken", () => {
    ratt("ÉCOLE", "école");
    nastan("ecole", "école");
    ratt("straße", "Straße");
  });
});

describe("facit med alternativ och parentes", () => {
  it("alternativ med komma eller snedstreck – ett räcker", () => {
    ratt("glad", "glad, lycklig");
    ratt("lycklig", "glad, lycklig");
    ratt("lycklig", "glad / lycklig");
    ratt("big", "big/large");
    nastan("lyckig", "glad, lycklig");
  });
  it("hela facit godtas också", () => {
    ratt("glad, lycklig", "glad, lycklig");
    ratt("big/large", "big/large");
  });
  it("komma i en fras är inga alternativ", () => {
    fel("hej", "Hej, hur mår du?");
    fel("hur mår du", "Hej, hur mår du?");
    ratt("hej, hur mår du", "Hej, hur mår du?");
    ratt("dog", "a dog, a hound");
    ratt("hound", "a dog, a hound");
  });
  it("¿ och ¡ först spelar ingen roll", () => {
    ratt("cómo estás", "¿Cómo estás?");
    ratt("¡hola!", "hola");
    ratt("hola", "¡Hola!");
  });
  it("parentes är valfri", () => {
    ratt("hund", "(en) hund");
    ratt("en hund", "(en) hund");
    ratt("run", "(to) run");
    ratt("to run", "(to) run");
  });
});

describe("hjälparna", () => {
  it("normalisera", () => {
    assert.equal(normalisera("  Ice   Cream! "), "ice cream");
    assert.equal(normalisera("it’s"), "it's");
    ratt("it's", "it’s");
  });
  it("avstand", () => {
    assert.equal(avstand("dog", "dog"), 0);
    assert.equal(avstand("dog", "dgo"), 1);
    assert.equal(avstand("dog", "do"), 1);
    assert.equal(avstand("dog", "cat"), 3);
    assert.equal(avstand("a", "abcd"), 2);
    assert.equal(avstand("häst", "hast"), 1);
  });
});
