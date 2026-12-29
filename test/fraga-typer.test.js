// ============================================================================
// Fråga klassen (#930, spec docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md §2, §7):
// typregistret och de tre typerna – validering (fel per fält), rensaSvar,
// sammanstall och normaliseringen i onska – plus frågestundens validering,
// svarens form och sammanställning i fraga-modell.js.
// Ren Node: node --test test/fraga-typer.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { KARNA_VERSION } from "../src/fraga/delat.js";
import { FRAGETYPER, TYP_IDS, fragetyp } from "../src/fraga/fragetyper.js";
import {
  FRAGA_IDS, autosparare, besvarade, harSvarat, kanAndraFragor, kopiaAv, rensaSvar, sammanstallFragestund, tomtSvar,
  validateFragestund,
} from "../src/fraga/fraga-modell.js";

const rosta = fragetyp("rosta");
const onska = fragetyp("onska");
const skala = fragetyp("skala");

const ROSTA = { id: "f1", typ: "rosta", text: "Vad ska vi göra på fredag?", alternativ: [{ text: "Film", emoji: "🎬" }, { text: "Rast" }, { text: "Bakning" }], flera: false };
const ONSKA = { id: "f2", typ: "onska", text: "Vad vill du lära dig mer om?" };
const SKALA = { id: "f3", typ: "skala", text: "Hur kändes lektionen?", minEtikett: "Inte alls", maxEtikett: "Jättebra", stil: "stjarnor" };

describe("registret (§2)", () => {
  it("tre typer i formulärets ordning, med hela kontraktet", () => {
    assert.deepEqual(TYP_IDS, ["rosta", "onska", "skala"]);
    const KONTRAKT = ["validera", "tomtSvar", "rensaSvar", "arBesvarad", "svarText", "sammanstall", "renderElev", "renderResultat"];
    for (const t of FRAGETYPER) {
      for (const k of ["id", "namn", "ikon", "beskrivning"]) assert.equal(typeof t[k], "string", `${t.id}.${k}`);
      for (const k of KONTRAKT) assert.equal(typeof t[k], "function", `${t.id}.${k}`);
    }
    assert.deepEqual(FRAGETYPER.map((t) => [t.namn, t.ikon]), [["Rösta", "🗳️"], ["Önska", "💭"], ["Tyck till", "⭐"]]);
    assert.equal(fragetyp("gissa"), null);
  });
  it("metoderna fungerar lösryckta (ingen this)", () => {
    const { rensaSvar: r, sammanstall: s } = rosta;
    assert.deepEqual(r([1], ROSTA), [1]);
    assert.equal(s([[1]], ROSTA).antal, 1);
  });
});

describe("validera (§2): frågetext 1–200, fel per fält", () => {
  it("frågetexten för alla typer", () => {
    for (const t of FRAGETYPER) {
      const bas = t.id === "rosta" ? ROSTA : t.id === "onska" ? ONSKA : SKALA;
      assert.equal(t.validera(bas).ok, true, t.id);
      assert.deepEqual(t.validera({ ...bas, text: "  " }).fel.text, "Skriv en fråga.");
      assert.equal(t.validera({ ...bas, text: "x".repeat(200) }).ok, true);
      assert.match(t.validera({ ...bas, text: "x".repeat(201) }).fel.text, /högst 200/);
      assert.equal(t.validera({ ...bas, text: "😀".repeat(200) }).ok, true, "emoji = ett tecken");
      assert.equal(t.validera({ ...bas, text: "  Hej   på dig " }).value.text, "Hej på dig");
    }
  });
  it("rosta: 2–8 unika alternativ, tomma rader hoppas över, fel pekar på raden", () => {
    const alt = (...t) => ({ ...ROSTA, alternativ: t.map((x) => (typeof x === "string" ? { text: x } : x)) });
    assert.equal(rosta.validera(alt("A", "B")).ok, true);
    assert.match(rosta.validera(alt("A")).fel.alternativ, /minst 2/);
    assert.match(rosta.validera(alt("A", "", "  ")).fel.alternativ, /minst 2/);
    assert.equal(rosta.validera(alt(..."ABCDEFGH")).ok, true);
    assert.match(rosta.validera(alt(..."ABCDEFGHI")).fel.alternativ, /Högst 8/);
    const dubbel = rosta.validera(alt("Film", "Rast", " film "));
    assert.equal(dubbel.ok, false);
    assert.deepEqual(Object.keys(dubbel.fel), ["alternativ.2"]);
    assert.match(dubbel.fel["alternativ.2"], /finns redan/);
    const tom = rosta.validera(alt("A", "", "B"));
    assert.equal(tom.ok, true);
    assert.deepEqual(tom.value.alternativ, [{ text: "A" }, { text: "B" }]);
    assert.match(rosta.validera(alt("A", { text: "", emoji: "🎉" })).fel["alternativ.1"], /text/);
    assert.match(rosta.validera(alt("A", "x".repeat(61))).fel["alternativ.1"], /högst 60/);
    assert.match(rosta.validera(alt("A", { text: "B", emoji: "🎉".repeat(9) })).fel["alternativ.1"], /emoji/);
  });
  it("rosta: värdet – emoji bara när den finns, flera bara true/false, strängar går också", () => {
    const v = rosta.validera({ ...ROSTA, alternativ: ["Ja", { text: " Nej ", emoji: " 👎 " }], flera: "ja" }).value;
    assert.deepEqual(v, { text: ROSTA.text, typ: "rosta", alternativ: [{ text: "Ja" }, { text: "Nej", emoji: "👎" }], flera: false });
    assert.equal(rosta.validera({ ...ROSTA, flera: true }).value.flera, true);
  });
  it("onska: valfri exempeltext ≤ 80", () => {
    assert.deepEqual(onska.validera({ ...ONSKA, exempel: " Rymden " }).value, { text: ONSKA.text, typ: "onska", exempel: "Rymden" });
    assert.ok(!("exempel" in onska.validera({ ...ONSKA, exempel: "" }).value));
    assert.match(onska.validera({ ...ONSKA, exempel: "x".repeat(81) }).fel.exempel, /högst 80/);
  });
  it("skala: etiketter ≤ 30, stil stjärnor (standard) eller smileys", () => {
    const v = skala.validera({ text: "Hur?", typ: "skala" }).value;
    assert.deepEqual(v, { text: "Hur?", typ: "skala", stil: "stjarnor" });
    assert.match(skala.validera({ ...SKALA, minEtikett: "x".repeat(31) }).fel.minEtikett, /högst 30/);
    assert.match(skala.validera({ ...SKALA, stil: "hjartan" }).fel.stil, /stjärnor eller smileys/);
    assert.equal(skala.validera({ ...SKALA, stil: "smileys" }).value.stil, "smileys");
  });
});

describe("rensaSvar (§2)", () => {
  it("rosta: tar bort okända alternativ och dubbletter; ett val utan flera", () => {
    assert.deepEqual(rosta.rensaSvar([2, 7, -1, 1.5, "0", 2], ROSTA), [2]);
    assert.deepEqual(rosta.rensaSvar([2, 0], ROSTA), [2], "första valet gäller utan flera");
    assert.deepEqual(rosta.rensaSvar([2, 0, 2], { ...ROSTA, flera: true }), [0, 2]);
    assert.deepEqual(rosta.rensaSvar(1, ROSTA), [1]);
    assert.deepEqual(rosta.rensaSvar(null, ROSTA), []);
    assert.deepEqual(rosta.rensaSvar({ a: 1 }, ROSTA), []);
    assert.deepEqual(rosta.tomtSvar(), []);
  });
  it("onska: klipper texten, tar bort tomma och dubbletter, max 3 önskningar", () => {
    assert.deepEqual(onska.rensaSvar(["x".repeat(100)]), ["x".repeat(80)]);
    assert.deepEqual(onska.rensaSvar([" Film! ", "film", "", "  ", "Bad", "Rast", "Mer"]), ["Film!", "Bad", "Rast"]);
    assert.deepEqual(onska.rensaSvar(["a", "b", "c", "d"]).length, 3);
    assert.deepEqual(onska.rensaSvar("  Rymden "), ["Rymden"]);
    assert.deepEqual(onska.rensaSvar([1, null, { a: 1 }, "Ok"]), ["Ok"]);
    assert.deepEqual(onska.rensaSvar(undefined), []);
    assert.deepEqual(onska.rensaSvar(["!!!"]), [], "bara skiljetecken = tomt");
  });
  it("skala: heltal 1–5, annars null", () => {
    for (const ok of [1, 3, 5]) assert.equal(skala.rensaSvar(ok), ok);
    for (const fel of [0, 6, 2.5, "3", null, [3]]) assert.equal(skala.rensaSvar(fel), null);
    assert.equal(skala.tomtSvar(), null);
  });
  it("arBesvarad", () => {
    assert.equal(rosta.arBesvarad([0]), true);
    assert.equal(rosta.arBesvarad([]), false);
    assert.equal(onska.arBesvarad(["Film"]), true);
    assert.equal(onska.arBesvarad([" "]), false);
    assert.equal(skala.arBesvarad(4), true);
    assert.equal(skala.arBesvarad(null), false);
  });
});

describe("sammanstall (§2)", () => {
  it("rosta: antal och procent per alternativ, vinnaren – och delad vinst", () => {
    const s = rosta.sammanstall([[0], [0], [1], [], null, [9], [2, 0]], ROSTA); // [2, 0] utan flera = [2]
    assert.equal(s.antal, 4, "tomma och trasiga svar räknas inte");
    assert.deepEqual(s.alternativ.map((a) => [a.text, a.emoji, a.antal, a.procent]), [["Film", "🎬", 2, 50], ["Rast", "", 1, 25], ["Bakning", "", 1, 25]]);
    assert.deepEqual(s.vinnare, [0]);
    assert.deepEqual(rosta.sammanstall([[0], [1]], ROSTA).vinnare, [0, 1]);
    assert.deepEqual(rosta.sammanstall([], ROSTA), { antal: 0, alternativ: rosta.sammanstall([], ROSTA).alternativ, vinnare: [] });
  });
  it("rosta med flera val: procent av dem som röstat", () => {
    const s = rosta.sammanstall([[0, 1], [0]], { ...ROSTA, flera: true });
    assert.deepEqual(s.alternativ.map((a) => a.procent), [100, 50, 0]);
  });
  it("onska: identiska önskningar slås ihop, vanligaste stavningen visas", () => {
    const s = onska.sammanstall([["Film!", "Bad"], ["Film"], [" Film  "], ["film"], ["titta på film"], [], ["bad."], null]);
    assert.equal(s.antal, 6);
    assert.equal(s.totalt, 7);
    assert.deepEqual(s.grupper.map((g) => [g.nyckel, g.text, g.antal]), [
      ["film", "Film", 4], ["bad", "Bad", 2], ["titta på film", "titta på film", 1],
    ]);
  });
  it("onska: lika vanliga stavningar → samma val oavsett ordningen svaren lästes i", () => {
    const a = onska.sammanstall([["Bad!"], ["bad"]]).grupper[0].text;
    const b = onska.sammanstall([["bad"], ["Bad!"]]).grupper[0].text;
    assert.equal(a, b);
  });
  it("skala: fördelning och medelvärde med en decimal", () => {
    assert.deepEqual(skala.sammanstall([5, 4, 4, 3, null, 9, "2"]), { antal: 4, fordelning: [0, 0, 1, 2, 1], medel: 4 });
    assert.deepEqual(skala.sammanstall([1, 2, 2]), { antal: 3, fordelning: [1, 2, 0, 0, 0], medel: 1.7 });
    assert.deepEqual(skala.sammanstall([]), { antal: 0, fordelning: [0, 0, 0, 0, 0], medel: null });
  });
});

describe("normaliseringen i onska (§2)", () => {
  it("\"Film!\", \"film\" och \" Film \" räknas som samma önskan", () => {
    const s = onska.sammanstall([["Film!"], ["film"], [" Film "]]);
    assert.equal(s.grupper.length, 1);
    assert.equal(s.grupper[0].antal, 3);
  });
  it("en elev kan inte önska samma sak tre gånger", () => {
    const s = onska.sammanstall([["Film", "film!", "FILM"]]);
    assert.deepEqual(s.grupper.map((g) => g.antal), [1]);
  });
});

describe("frågestunden (§2–§3, fraga-modell.js)", () => {
  const giltig = (over = {}) => ({ classId: "4a", titel: "Fredag", fragor: [ROSTA, ONSKA, SKALA], ...over });
  it("giltig: id f1 … efter plats, standardvalen anonym och tyst resultat", () => {
    const r = validateFragestund(giltig({ fragor: [{ ...SKALA, id: "x" }, { ...ROSTA, id: "f9" }] }));
    assert.equal(r.ok, true);
    assert.deepEqual(r.fel, {});
    assert.deepEqual(r.value.fragor.map((f) => [f.id, f.typ]), [["f1", "skala"], ["f2", "rosta"]]);
    assert.deepEqual([r.value.visning, r.value.anonym, r.value.visaForElever], ["live", true, false]);
    assert.deepEqual(Object.keys(r.value).sort(), ["anonym", "classId", "fragor", "karnaVersion", "titel", "visaForElever", "visning"]);
  });
  it("#951: karnaVersion är alltid kärnans egen, också för en kopia av en äldre frågestund", () => {
    assert.equal(KARNA_VERSION, 1);
    assert.equal(validateFragestund(giltig()).value.karnaVersion, KARNA_VERSION);
    assert.equal(validateFragestund(giltig({ karnaVersion: 99 })).value.karnaVersion, KARNA_VERSION);
    const { karnaVersion, ...aldre } = validateFragestund(giltig()).value;
    assert.equal(validateFragestund(kopiaAv(aldre, "4b")).value.karnaVersion, KARNA_VERSION);
  });
  it("tom titel = första frågans text (högst 80 tecken)", () => {
    assert.equal(validateFragestund(giltig({ titel: "  " })).value.titel, ROSTA.text);
    const lang = { ...ONSKA, text: "x".repeat(150) };
    assert.equal(validateFragestund(giltig({ titel: "", fragor: [lang] })).value.titel, "x".repeat(80));
  });
  it("fel per fält med sökväg, value null", () => {
    const r = validateFragestund({
      classId: "", titel: "t".repeat(81), visning: "hemlig",
      fragor: [{ typ: "rosta", text: "", alternativ: ["A", "a"] }, { typ: "gissa", text: "?" }, ONSKA],
    });
    assert.equal(r.ok, false);
    assert.equal(r.value, null);
    assert.deepEqual(Object.keys(r.fel).sort(), [
      "classId", "fragor.0.alternativ.1", "fragor.0.text", "fragor.1.typ", "titel", "visning",
    ]);
    assert.match(r.fel["fragor.1.typ"], /Rösta, Önska, Tyck till/);
  });
  it("högst 10 frågor, minst en", () => {
    assert.equal(validateFragestund(giltig({ fragor: Array(10).fill(SKALA) })).ok, true);
    assert.match(validateFragestund(giltig({ fragor: Array(11).fill(SKALA) })).fel.fragor, /Högst 10/);
    assert.match(validateFragestund(giltig({ fragor: [] })).fel.fragor, /minst en/);
    assert.equal(FRAGA_IDS.at(-1), "f10");
  });
  it("kopia: ny förberedd utan status, tider och resultat", () => {
    const fs = { id: "x", ...validateFragestund(giltig()).value, status: "stangd", oppnad: 1, stangd: 2, resultat: {}, createdBy: "ak4" };
    const k = kopiaAv(fs, "4b");
    assert.deepEqual(Object.keys(k).sort(), ["anonym", "classId", "fragor", "titel", "visaForElever", "visning"]);
    assert.equal(k.classId, "4b");
    assert.notEqual(k.fragor, fs.fragor, "djup kopia");
    assert.equal(validateFragestund(k).ok, true);
    assert.equal(kanAndraFragor({ status: "forberedd" }), true);
    assert.equal(kanAndraFragor({ status: "oppen" }), false);
  });
  it("svaren: bara frågestundens frågor, rensade; tomt svar; besvarade", () => {
    const fragor = validateFragestund(giltig()).value.fragor;
    assert.deepEqual(tomtSvar(fragor), { f1: [], f2: [], f3: null });
    assert.deepEqual(rensaSvar({ f1: [5], f2: ["Film", "film"], f3: 4, f9: 1, x: 2 }, fragor), { f1: [], f2: ["Film"], f3: 4 });
    assert.deepEqual(rensaSvar(null, fragor), {});
    assert.equal(harSvarat({ f1: [], f3: null }, fragor), false);
    assert.equal(harSvarat({ f3: 2 }, fragor), true);
    assert.equal(besvarade({ f1: [0], f2: ["a"], f3: 9 }, fragor), 2);
  });
  it("hela sammanställningen: per fråga, antal som svarat, inga uid, inga listor i listor", () => {
    const fragor = validateFragestund(giltig()).value.fragor;
    const s = sammanstallFragestund(fragor, [
      { id: "e1", svar: { f1: [0], f2: ["Film"], f3: 5 } },
      { id: "e2", svar: { f1: [0] } },
      { id: "e3", svar: {} },
      { id: "e4", svar: { f1: [7], f3: "x" } },
    ]);
    assert.equal(s.antalSvar, 2);
    assert.equal(s.fragor.f1.antal, 2);
    assert.equal(s.fragor.f2.grupper[0].text, "Film");
    assert.equal(s.fragor.f3.medel, 5);
    assert.doesNotMatch(JSON.stringify(s), /"e[1-4]"/);
    const nastlad = (x) => Array.isArray(x) ? x.some((y) => Array.isArray(y) || nastlad(y))
      : x && typeof x === "object" ? Object.values(x).some(nastlad) : false;
    assert.equal(nastlad(s), false, "Firestore: inga listor i listor");
  });
});

describe("autosparare (§6.2, §8): högst en skrivning per ~600 ms", () => {
  it("många ändringar → en sparning med det senaste svaret; flush sparar direkt", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const sparat = [];
    const status = [];
    const a = autosparare(async (s) => { sparat.push(s); }, { vantan: 600, onStatus: (x) => status.push(x) });
    a.andra({ f1: [0] });
    a.andra({ f1: [1] });
    t.mock.timers.tick(599);
    assert.deepEqual(sparat, []);
    t.mock.timers.tick(1);
    await a.flush(); // inget väntar – väntar bara in sparningen som pågår
    assert.deepEqual(sparat, [{ f1: [1] }]);
    a.andra({ f1: [2] });
    await a.flush();
    assert.deepEqual(sparat, [{ f1: [1] }, { f1: [2] }]);
    assert.deepEqual(status, ["sparar", "sparat", "sparar", "sparat"]);
    a.andra({ f1: [0] });
    a.avbryt();
    t.mock.timers.tick(1000);
    await a.flush();
    assert.equal(sparat.length, 2, "avbrutet sparas inte");
  });
  it("fel: flush avvisas, svaret ligger kvar och sparas vid nästa försök", async () => {
    const status = [];
    const sparat = [];
    let nekad = true;
    const a = autosparare(async (s) => { if (nekad) throw new Error("nekad"); sparat.push(s); }, { onStatus: (x) => status.push(x) });
    a.andra({ f1: [0] });
    await assert.rejects(a.flush(), /nekad/);
    assert.deepEqual(status, ["sparar", "fel"]);
    nekad = false;
    await a.flush();
    assert.deepEqual(sparat, [{ f1: [0] }]);
    assert.deepEqual(status, ["sparar", "fel", "sparar", "sparat"]);
    await a.flush();
    assert.equal(sparat.length, 1, "inget kvar att spara");
  });
});

// En minimal DOM – bara det h() och typernas render-funktioner använder.
class Nod {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.barn = []; this.attrs = {}; this.lyss = {}; this.className = ""; this.text = ""; }
  get textContent() { return this.text + this.barn.map((b) => (typeof b === "string" ? b : b.textContent)).join(""); }
  set textContent(v) { this.text = String(v); this.barn = []; }
  get value() { return this.attrs.value ?? ""; }
  set value(v) { this.attrs.value = String(v); }
  get classList() { return { toggle: (c, pa) => { const s = new Set(this.className.split(" ").filter(Boolean)); if (pa) s.add(c); else s.delete(c); this.className = [...s].join(" "); } }; }
  append(...b) { this.barn.push(...b); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(ev, fn) { (this.lyss[ev] ||= []).push(fn); }
  fire(ev) { for (const fn of this.lyss[ev] || []) fn({ target: this }); }
  alla() { return this.barn.filter((b) => typeof b !== "string").flatMap((b) => [b, ...b.alla()]); }
  hitta(klass) { return this.alla().filter((n) => n.className.split(" ").includes(klass)); }
}

describe("renderElev och renderResultat (enkla DOM-renderare)", () => {
  const forr = globalThis.document;
  const dom = () => { globalThis.document = { createElement: (t) => new Nod(t) }; };
  const aterstall = () => { globalThis.document = forr; };

  it("rosta: korten väljer, ett val utan flera, onChange får rensat svar", (t) => {
    dom(); t.after(aterstall);
    const andrat = [];
    const el = rosta.renderElev(ROSTA, [1], { onChange: (v) => andrat.push(v) });
    const kort = el.hitta("fkv-kort");
    assert.equal(kort.length, 3);
    assert.deepEqual(kort.map((k) => k.getAttribute("aria-pressed")), ["false", "true", "false"]);
    assert.match(kort[0].textContent, /🎬\s*Film/);
    kort[0].fire("click");
    kort[2].fire("click");
    kort[2].fire("click");
    assert.deepEqual(andrat, [[0], [2], []]);
    const flera = rosta.renderElev({ ...ROSTA, flera: true }, [], { onChange: (v) => andrat.push(v) });
    flera.hitta("fkv-kort")[2].fire("click");
    flera.hitta("fkv-kort")[0].fire("click");
    assert.deepEqual(andrat.at(-1), [0, 2]);
  });
  it("onska: tre rutor med exemplet, onChange rensar", (t) => {
    dom(); t.after(aterstall);
    const andrat = [];
    const el = onska.renderElev({ ...ONSKA, exempel: "Rymden" }, ["Film"], { onChange: (v) => andrat.push(v) });
    const rutor = el.hitta("fkv-onskan");
    assert.equal(rutor.length, 3);
    assert.equal(rutor[0].value, "Film");
    assert.equal(rutor[0].getAttribute("placeholder"), "T.ex. Rymden");
    rutor[1].value = " film! ";
    rutor[2].value = "Bad";
    rutor[2].fire("input");
    assert.deepEqual(andrat, [["Film", "Bad"]]);
  });
  it("skala: fem knappar, stjärnorna fylls, samma knapp igen = inget svar", (t) => {
    dom(); t.after(aterstall);
    const andrat = [];
    const el = skala.renderElev(SKALA, 3, { onChange: (v) => andrat.push(v) });
    const k = el.hitta("fkv-skala-knapp");
    assert.equal(k.length, 5);
    assert.deepEqual(k.map((x) => x.className.includes("fkv-fylld")), [true, true, true, false, false]);
    k[4].fire("click");
    k[4].fire("click");
    assert.deepEqual(andrat, [5, null]);
    assert.match(el.textContent, /Inte alls.*Jättebra/);
  });
  it("renderResultat: staplar, vinnare, ordmoln, medel – och projektorns prefix", (t) => {
    dom(); t.after(aterstall);
    const r = rosta.renderResultat(ROSTA, rosta.sammanstall([[0], [0], [1]], ROSTA));
    assert.equal(r.hitta("fkl-stapel").length, 3);
    assert.equal(r.hitta("fkl-vinnare").length, 1);
    assert.match(r.textContent, /Film2 \(67 %\)/);
    const p = rosta.renderResultat(ROSTA, rosta.sammanstall([[2]], ROSTA), { projektor: true });
    assert.equal(p.hitta("fkp-vinnare").length, 1);
    const o = onska.renderResultat(ONSKA, onska.sammanstall([["Film"], ["film!"], ["Bad"]]));
    assert.deepEqual(o.hitta("fkl-ord").map((x) => [x.textContent, x.getAttribute("data-niva")]), [["Bad", "1"], ["Film", "5"]]);
    assert.equal(o.hitta("fkl-onskelista").length, 1);
    assert.equal(onska.renderResultat(ONSKA, onska.sammanstall([["Film"]]), { projektor: true }).hitta("fkp-onskelista").length, 0);
    assert.match(skala.renderResultat(SKALA, skala.sammanstall([4, 5])).textContent, /Medel: 4,5/);
    for (const typ of FRAGETYPER) {
      const bas = typ.id === "rosta" ? ROSTA : typ.id === "onska" ? ONSKA : SKALA;
      assert.match(typ.renderResultat(bas, typ.sammanstall([], bas)).textContent, /Inga svar än/);
    }
  });
});
