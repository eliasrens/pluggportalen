// ============================================================================
// Läxor D (#940, spec §4.1 + §8): glosor som läraren klistrar in –
//   • alla inklistringsformat: tab (Excel/Docs), semikolon, bindestreck,
//     likhetstecken/kolon, två kolumner (mellanslag eller två block)
//   • tomma rader, numrering och punkter, rubrikrad med språknamn
//   • dubbletter = varning (inget fel), 40-gränsen när listan slås ihop
//   • återanvänd: gloslistorna i tidigare läxor
// Ren Node: node --test test/laxor-glosor-inklistring.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { delaRad, dubbletter, slaIhop, tidigareGloslistor, tolkaGlosor } from "../src/laxor/glosor-inklistring.js";
import glosor from "../src/laxor/typer/glosor.js";

const par = (...p) => p.map(([a, b]) => ({ a, b }));

describe("inklistringsformaten (§4.1)", () => {
  it("tab – kopierat från Excel eller en tabell i Docs", () => {
    const r = tolkaGlosor("hund\tdog\nkatt\tcat\r\nhäst\thorse\n");
    assert.deepEqual(r.par, par(["hund", "dog"], ["katt", "cat"], ["häst", "horse"]));
    assert.deepEqual(r.fel, []);
    assert.equal(r.format, "rader");
  });
  it("tab: tomma celler och en nummerkolumn först hoppas över", () => {
    assert.deepEqual(delaRad("hund\t\tdog"), ["hund", "dog"]);
    assert.deepEqual(delaRad("1\thund\tdog"), ["hund", "dog"]);
    assert.deepEqual(delaRad("hund\tdog\tanteckning"), ["hund", "dog"]);
    assert.equal(delaRad("hund\t"), null);
  });
  it("en nummerkolumn först tas bort i alla kolumnformat", () => {
    assert.deepEqual(delaRad("1;hund;dog"), ["hund", "dog"]);
    assert.deepEqual(delaRad("12  hund  dog"), ["hund", "dog"]);
    assert.deepEqual(delaRad("hund;dog;anteckning"), ["hund", "dog"]);
    assert.deepEqual(delaRad("3 ; three"), ["3", "three"], "ett tal som ord behålls när det bara finns två celler");
  });
  it("semikolon, med och utan mellanslag", () => {
    assert.deepEqual(tolkaGlosor("hund;dog\nkatt ; cat").par, par(["hund", "dog"], ["katt", "cat"]));
  });
  it("bindestreck med mellanslag, tankstreck – och —", () => {
    const r = tolkaGlosor("hund - dog\nkatt – cat\nhäst—horse\nfågel -bird\nko- cow");
    assert.deepEqual(r.par, par(["hund", "dog"], ["katt", "cat"], ["häst", "horse"], ["fågel", "bird"], ["ko", "cow"]));
  });
  it("bindestreck inne i ett ord delar inte raden", () => {
    assert.deepEqual(tolkaGlosor("glass - ice-cream\ne-post - e-mail").par, par(["glass", "ice-cream"], ["e-post", "e-mail"]));
    assert.equal(tolkaGlosor("ice-cream").fel.length, 1);
  });
  it("likhetstecken och kolon", () => {
    assert.deepEqual(tolkaGlosor("hund = dog\nkatt: cat").par, par(["hund", "dog"], ["katt", "cat"]));
  });
  it("två kolumner med mellanslag emellan", () => {
    assert.deepEqual(tolkaGlosor("ett hus     a house\nen bil  a car").par, par(["ett hus", "a house"], ["en bil", "a car"]));
  });
  it("två kolumner som två block (alla svenska, tom rad, alla engelska)", () => {
    const r = tolkaGlosor("hund\nkatt\nhäst\n\ndog\ncat\nhorse\n");
    assert.equal(r.format, "block");
    assert.deepEqual(r.par, par(["hund", "dog"], ["katt", "cat"], ["häst", "horse"]));
    assert.deepEqual(r.fel, []);
  });
  it("två block med olika längd är inga kolumner – varje rad blir ett fel", () => {
    const r = tolkaGlosor("hund\nkatt\n\ndog");
    assert.equal(r.format, "rader");
    assert.deepEqual(r.par, []);
    assert.deepEqual(r.fel.map((f) => f.rad), [1, 2, 4]);
  });
  it("blandade format i samma text", () => {
    assert.deepEqual(tolkaGlosor("hund\tdog\nkatt;cat\nhäst - horse").par, par(["hund", "dog"], ["katt", "cat"], ["häst", "horse"]));
  });
  it("flerordsuttryck och å/ä/ö, ñ, ü behålls som de är", () => {
    assert.deepEqual(tolkaGlosor("god morgon - good morning\nmañana - i morgon\nüber - över").par,
      par(["god morgon", "good morning"], ["mañana", "i morgon"], ["über", "över"]));
  });
  it("citattecken runt Excel-celler tas bort", () => {
    assert.deepEqual(tolkaGlosor('"hund"\t"dog"').par, par(["hund", "dog"]));
  });
});

describe("tomma rader, numrering och rubriker", () => {
  it("tomma rader hoppas över och räknas", () => {
    const r = tolkaGlosor("\n\nhund - dog\n\n   \nkatt - cat\n\n");
    assert.deepEqual(r.par, par(["hund", "dog"], ["katt", "cat"]));
    assert.equal(r.tomma, 2, "bara raderna mellan orden");
    assert.deepEqual(r.fel, []);
  });
  it("tom text → inget", () => {
    for (const t of ["", "   \n\n", null, undefined]) {
      const r = tolkaGlosor(t);
      assert.deepEqual(r.par, []);
      assert.equal(r.format, "tom");
    }
  });
  it("numrering och punkter först på raden tas bort", () => {
    assert.deepEqual(tolkaGlosor("1. hund - dog\n2) katt - cat\n• häst - horse\n- ko - cow\n* får - sheep").par,
      par(["hund", "dog"], ["katt", "cat"], ["häst", "horse"], ["ko", "cow"], ["får", "sheep"]));
  });
  it("rader med bara ett ord blir fel med radnummer – resten tas med", () => {
    const r = tolkaGlosor("hund - dog\nkatt\nhäst - horse");
    assert.deepEqual(r.par, par(["hund", "dog"], ["häst", "horse"]));
    assert.deepEqual(r.fel.map((f) => [f.rad, f.text]), [[2, "katt"]]);
  });
  it("orsaken: ett ord, eller två ord utan skiljetecken (#945)", () => {
    const r = tolkaGlosor("hund - dog\nkatt\nhäst horse");
    assert.deepEqual(r.fel.map((f) => [f.rad, f.orsak]), [
      [2, "bara ett ord – skriv t.ex. hund - dog"],
      [3, "skriv ett streck mellan orden, t.ex. hund - dog"],
    ]);
  });
  it("ett tomt ord på ena sidan är ett fel", () => {
    const r = tolkaGlosor("hund;\n;dog\nkatt;cat");
    assert.deepEqual(r.par, par(["katt", "cat"]));
    assert.deepEqual(r.fel.map((f) => f.rad), [1, 2]);
  });
  it("för långa ord (över 100 tecken) blir fel", () => {
    const r = tolkaGlosor(`${"a".repeat(101)} - dog\nkatt - cat`);
    assert.deepEqual(r.fel.map((f) => f.rad), [1]);
    assert.equal(r.par.length, 1);
  });
  it("första raden med två språknamn blir kolumnrubriker", () => {
    const r = tolkaGlosor("SVENSKA\tspanska\nhund\tperro\nkatt\tgato");
    assert.deepEqual(r.rubriker, { fran: "Svenska", till: "Spanska" });
    assert.deepEqual(r.par, par(["hund", "perro"], ["katt", "gato"]));
  });
  it("rubrikrad med en Nr-kolumn först", () => {
    const r = tolkaGlosor("Nr\tSvenska\tEngelska\n1\thund\tdog\n2\tkatt\tcat");
    assert.deepEqual(r.rubriker, { fran: "Svenska", till: "Engelska" });
    assert.deepEqual(r.par, par(["hund", "dog"], ["katt", "cat"]));
  });
  it("rubriker i blockformatet", () => {
    const r = tolkaGlosor("Svenska\nhund\nkatt\n\nTyska\nHund\nKatze");
    assert.deepEqual(r.rubriker, { fran: "Svenska", till: "Tyska" });
    assert.deepEqual(r.par, par(["hund", "Hund"], ["katt", "Katze"]));
  });
  it("vanliga ord blir inga rubriker", () => {
    const r = tolkaGlosor("hund - dog\nkatt - cat");
    assert.equal(r.rubriker, null);
    assert.equal(r.par.length, 2);
  });
});

describe("dubbletter = varning, inte fel", () => {
  it("tolkaGlosor behåller dubbletterna", () => {
    const r = tolkaGlosor("hund - dog\nHund - hound\nkatt - cat");
    assert.equal(r.par.length, 3);
    assert.deepEqual(r.fel, []);
    assert.deepEqual(dubbletter(r.par), ["Hund"]);
  });
  it("dubbletter ignorerar tomma rader och halva rader", () => {
    assert.deepEqual(dubbletter(par(["hund", "dog"], ["", ""], ["hund", ""], ["katt", "cat"])), []);
  });
  it("bilagetypen ger en varning och sparar ändå", () => {
    const r = glosor.validera({ fran: "Svenska", till: "Engelska", par: tolkaGlosor("hund - dog\nhund - hound").par });
    assert.equal(r.ok, true);
    assert.equal(r.varningar.length, 1);
  });
});

describe("40-gränsen och sammanslagningen", () => {
  const n = (k, pre = "ord") => Array.from({ length: k }, (_, i) => ({ a: `${pre}${i + 1}`, b: `word${i + 1}` }));

  it("tolkaGlosor tar emot fler än 40 – gränsen gäller listan", () => {
    const text = n(45).map((p) => `${p.a}\t${p.b}`).join("\n");
    assert.equal(tolkaGlosor(text).par.length, 45);
  });
  it("ersätt: de första 40 tas med, resten räknas", () => {
    const r = slaIhop(n(3), n(45, "ny"), { ersatt: true });
    assert.equal(r.par.length, 40);
    assert.equal(r.par[0].a, "ny1");
    assert.equal(r.utanfor, 5);
  });
  it("lägg till sist: tomma rader i listan försvinner, gränsen räknas på helheten", () => {
    const befintliga = [...n(30), { a: "", b: "" }, { a: " ", b: "" }];
    const r = slaIhop(befintliga, n(15, "ny"));
    assert.equal(r.par.length, 40);
    assert.equal(r.par[29].a, "ord30");
    assert.equal(r.par[30].a, "ny1");
    assert.equal(r.utanfor, 5);
  });
  it("exakt 40 → inget utanför; en halv rad i listan behålls", () => {
    const r = slaIhop([{ a: "hund", b: "" }], n(39));
    assert.equal(r.par.length, 40);
    assert.equal(r.utanfor, 0);
    assert.deepEqual(r.par[0], { a: "hund", b: "" });
  });
  it("40 par klarar bilagetypens validering, 41 inte", () => {
    assert.equal(glosor.validera({ par: n(40) }).ok, true);
    assert.equal(glosor.validera({ par: n(41) }).ok, false);
    assert.equal(glosor.validera({ par: n(1) }).ok, false, "minst 2");
  });
});

describe("hämta glosor från en tidigare läxa (§4.1)", () => {
  const laxa = (id, klar, bilagor, titel = id) => ({ id, titel, klarTill: { toMillis: () => klar }, bilagor });
  const g = (p, fran = "Svenska", till = "Engelska") => ({ id: "b1", typ: "glosor", fran, till, par: p });

  it("nyast först, bara glosbilagor med ord, tomma rader bort", () => {
    const r = tidigareGloslistor([
      laxa("gammal", 1000, [g(par(["hund", "dog"], ["katt", "cat"]))]),
      laxa("ny", 5000, [{ id: "b1", typ: "pdf" }, g(par([" häst ", "horse"], ["", ""], ["ko", "cow"]), "Svenska", "Tyska")]),
      laxa("tom", 9000, [g([])]),
      laxa("utan", 9000, [{ id: "b1", typ: "text", text: "x" }]),
    ]);
    assert.deepEqual(r.map((x) => x.laxaId), ["ny", "gammal"]);
    assert.deepEqual(r[0].par, par(["häst", "horse"], ["ko", "cow"]));
    assert.equal(r[0].till, "Tyska");
    assert.equal(r[0].klarTill, 5000);
  });
  it("samma lista i flera läxor (en per klass) visas en gång; läxan som redigeras visas inte", () => {
    const p = par(["hund", "dog"], ["katt", "cat"]);
    const r = tidigareGloslistor([laxa("a", 2000, [g(p)]), laxa("b", 2000, [g(p)]), laxa("c", 3000, [g(par(["ko", "cow"]))])], { utom: "c" });
    assert.equal(r.length, 1);
  });
  it("tål trasiga läxor", () => {
    assert.deepEqual(tidigareGloslistor([null, { id: "x" }, { id: "y", bilagor: [{ typ: "glosor" }] }]), []);
    assert.deepEqual(tidigareGloslistor(undefined), []);
  });
});
