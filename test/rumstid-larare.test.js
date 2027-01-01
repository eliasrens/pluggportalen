// ============================================================================
// Raden Rumstid under Vad eleverna ser → Spel och delar (#1023, #1049): platsen, läget,
// sparandet, felen och vad som visas när läraren byter sida medan det sparas.
// Ren Node: node --test test/rumstid-larare.test.js
// ============================================================================

import { after, afterEach, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { installera, klick, lugn, paSidan } from "./helpers/larare-ui-dom.js";
import { bytKonto } from "./helpers/firebase-stub-loader.js";
import { RUMSTID } from "../src/rum3d/rum-tal.js";

const { doc } = await installera();
doc.getElementById = () => null; // skalets element (ui-grund.js) finns inte i mini-DOM:en
Object.assign(globalThis.window, { addEventListener() {}, removeEventListener() {} });
const { TOGGLABLE_MODULES } = await import("../src/gamemode-visibility.js");
const { klassHash, startVal } = await import("../src/teacher-mina-val.js");
const { spelOchDelar } = await import("../src/larare-klassen/ser-spel.js");
const { rumstidsdel } = await import("../src/larare-klassen/rumstid.js");
const { narSparat } = await import("../src/larare-klassen/tur.js");
await bytKonto(null); // uppstarten
await bytKonto({ uid: "larare-1" });

const varna = console.warn;
before(() => (console.warn = () => {}));
after(() => (console.warn = varna));

const vy = (cls, admin = false) => ({ ctx: {}, cls: { name: "4A", studentIds: [], ...cls }, admin, nu: {}, store: { classes: [], state: { students: [] } }, oppnad() {} });
const switchen = (el) => el.querySelectorAll("[role=switch]").find((b) => b.getAttribute("aria-label").startsWith("Rumstid"));
const pa = (el) => switchen(el).getAttribute("aria-checked") === "true";
const fel = (el) => el.querySelector(".lu-fel").textContent;
const ruta = () => doc.body.querySelector(".kl-missat");
const kod = (code) => Object.assign(new Error("english text"), { code });
/** Ett sparande som testet själv avslutar. */
function hallen() {
  const anrop = [];
  return { anrop, skriv: (...a) => new Promise((klar, nej) => anrop.push({ a, klar, nej })) };
}
/** Raden på sidan, med räkning av andrat(). */
function raden(cls, beroenden) {
  const d = rumstidsdel(cls, { andrat: () => d.antal++, ...beroenden });
  d.antal = 0;
  paSidan(d.el);
  return d;
}

describe("raden i Spel och delar", () => {
  it("ligger efter spelen och före Byar, för båda rollerna", () => {
    for (const admin of [false, true]) {
      const el = spelOchDelar(vy({ id: "4a" }, admin)).el;
      assert.deepEqual(el.querySelectorAll("[data-lu-valj]").map((b) => b.getAttribute("data-lu-valj")), [...TOGGLABLE_MODULES.map((m) => m.id), "rumstid"]);
      const spalt = switchen(el).closest("section").parentNode.children;
      assert.equal(spalt.indexOf(switchen(el).closest("section")), 1);
      assert.equal(spalt.length, admin ? 3 : 2);
      if (admin) assert.match(spalt[2].textContent, /Byar/);
    }
  });
  it("räknas inte i x av y på, och håller inte kvar Visa alla", () => {
    const alla = { hiddenModules: [], enabledModules: TOGGLABLE_MODULES.map((m) => m.id) };
    for (const rumstid of [true, false]) {
      const el = spelOchDelar(vy({ id: "4a", rumstid, ...alla })).el;
      assert.match(el.textContent, new RegExp(`${TOGGLABLE_MODULES.length} av ${TOGGLABLE_MODULES.length} på`));
      assert.equal(!!el.querySelectorAll("button").find((b) => b.textContent === "Visa alla").disabled, true);
      assert.equal(pa(el), rumstid);
    }
  });
  it("adressen öppnar raden och läses tillbaka", () => {
    const hash = "#/larare/klassen/ser?klass=4a&del=spel&oppen=rumstid";
    assert.equal(klassHash("4a", "ser", { del: "spel", oppen: "rumstid" }), hash);
    assert.equal(startVal([{ id: "4a", name: "4A" }], { sida: "ser", query: new URLSearchParams(hash.split("?")[1]) }).oppen, "rumstid");
  });
  it("förklaringen har samma tal som RUMSTID, och säger att alla klasser måste ha den på", () => {
    const text = spelOchDelar(vy({ id: "4a" })).panel("rumstid").innehall.map((e) => e.textContent).join(" ");
    assert.match(text, new RegExp(`\\b${RUMSTID.startMin} minuter per dag.*pluggar, högst ${RUMSTID.maxMin} minuter`));
    assert.match(text, /alla klasserna har Rumstid på/);
  });
  it("av är standard: bara exakt true är på", () => {
    for (const v of [undefined, false, null, "true", 1, true]) assert.equal(pa(spelOchDelar(vy({ id: "4a", rumstid: v })).el), v === true, String(v));
  });
  it("har sparats från en annan sida: raden och de öppna detaljerna visar det", () => {
    const v = vy({ id: "4a" }), s = spelOchDelar(v), p = s.panel("rumstid");
    assert.match(p.innehall[0].textContent, /^Av för 4A/);
    v.cls.rumstid = true;
    s.synka();
    assert.equal(pa(s.el), true);
    assert.equal(p.innehall[0].textContent, "På för 4A.");
  });
});

describe("att spara", () => {
  it("sparas direkt, och klassen ändras först när servern har svarat", async () => {
    const { anrop, skriv } = hallen(), cls = { id: "4a", name: "4A" }, d = raden(cls, { skriv });
    for (const ny of [true, false]) {
      const fore = cls.rumstid;
      klick(switchen(d.el));
      await lugn();
      assert.deepEqual([anrop.at(-1).a, pa(d.el), cls.rumstid], [["4a", ny], ny, fore]);
      klick(switchen(d.el)); // en ändring i taget
      anrop.at(-1).klar();
      await lugn();
      assert.deepEqual([pa(d.el), cls.rumstid, fel(d.el)], [ny, ny, ""]);
      assert.match(d.el.querySelector(".lu-sparat").textContent, /^Sparat/);
    }
    assert.deepEqual([anrop.length, d.antal], [2, 2]);
  });
  it("går det inte: reglaget visar det servern har, från båda hållen, och det går att försöka igen", async () => {
    for (const fran of [false, true]) {
      let skriv = async () => { throw kod("unavailable"); };
      const cls = { id: "4b", rumstid: fran }, d = raden(cls, { skriv: (...a) => skriv(...a), las: async () => fran });
      klick(switchen(d.el));
      await lugn();
      assert.deepEqual([pa(d.el), cls.rumstid, d.antal], [fran, fran, 0]);
      assert.equal(fel(d.el), `Det gick inte att spara. Rumstid är fortfarande ${fran ? "på" : "av"}. Försök igen.`);
      skriv = async () => {};
      klick(switchen(d.el));
      await lugn();
      assert.deepEqual([pa(d.el), cls.rumstid, fel(d.el)], [!fran, !fran, ""]);
    }
  });
  it("svaret kom bort men servern har sparat: då är det sparat", async () => {
    for (const ny of [true, false]) {
      const cls = { id: "4c", rumstid: !ny }, d = raden(cls, { skriv: async () => { throw kod("unavailable"); }, las: async () => ny });
      klick(switchen(d.el));
      await lugn();
      assert.deepEqual([pa(d.el), cls.rumstid, fel(d.el)], [ny, ny, ""]);
    }
  });
  it("går det inte heller att läsa: reglaget hoppar tillbaka, och texten påstår inte vad som gäller", async () => {
    const nej = async () => { throw kod("unavailable"); };
    for (const fran of [false, true]) {
      const cls = { id: "4c", rumstid: fran }, d = raden(cls, { skriv: nej, las: nej });
      klick(switchen(d.el));
      await lugn();
      assert.deepEqual([pa(d.el), cls.rumstid], [fran, fran]);
      assert.match(fel(d.el), /vet inte om ändringen kom fram.*ladda om sidan/);
      assert.doesNotMatch(fel(d.el), /fortfarande/);
    }
  });
  it("en klass som kontot inte har: ett begripligt fel, utan en extra läsning", async () => {
    let lasta = 0;
    const cls = { id: "5a" }, d = raden(cls, { skriv: async () => { throw kod("permission-denied"); }, las: async () => lasta++ });
    klick(switchen(d.el));
    await lugn();
    assert.deepEqual([pa(d.el), lasta, fel(d.el)], [false, 0, "Det gick inte att spara. Kontot får inte ändra den här klassen."]);
  });
});

describe("läraren byter sida medan det sparas", () => {
  afterEach(() => { if (ruta()) klick(ruta().querySelector("button")); });
  /** Som teacher-mina-klasser.js: den nya sidan har ett eget klassobjekt och följer narSparat. */
  function nySida(cls) {
    const d = raden(cls, { skriv: async () => {} });
    after(narSparat((id, nytt) => { if (id === cls.id) { Object.assign(cls, nytt); d.synka(); } }));
    return d;
  }
  it("det sparades: den nya sidan visar det", async () => {
    const { anrop, skriv } = hallen();
    klick(switchen(raden({ id: "6a", name: "6A" }, { skriv }).el));
    await lugn();
    const d = nySida({ id: "6a", name: "6A" });
    assert.equal(pa(d.el), false);
    anrop[0].klar();
    await lugn();
    assert.equal(pa(d.el), true);
    assert.equal(ruta(), null);
  });
  it("det sparades inte: den nya sidan visar det som gäller, och rutan säger vad som hände", async () => {
    const { anrop, skriv } = hallen();
    klick(switchen(raden({ id: "6b", name: "6B" }, { skriv, las: async () => false }).el));
    await lugn();
    const d = nySida({ id: "6b", name: "6B" });
    anrop[0].nej(kod("unavailable"));
    await lugn();
    assert.equal(pa(d.el), false);
    assert.match(ruta().textContent, /Sparades inte för 6B: Rumstid på\. Rumstid är fortfarande av/);
  });
});

it("det gamla reglaget är borta, och koden importerar inget från rum3d", () => {
  const src = (f) => new URL(`../src/${f}`, import.meta.url);
  for (const f of ["rumstid-reglage.js", "styles/66-rumstid-reglage.css"]) assert.equal(existsSync(src(f)), false, f);
  assert.doesNotMatch(readFileSync(src("larare-klassen/rumstid.js"), "utf8"), /from "[^"]*rum3d/);
  assert.doesNotMatch(readFileSync(src("styles.css"), "utf8"), /rumstid-reglage/);
});
