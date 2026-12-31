// ============================================================================
// Lärarsidans vänstermeny (#994, epic #985):
//   * grupperna: vilka som är öppna, vad som sparas, spärrad eller trasig lagring
//   * klassväljaren: ett val byter klass, sökning över 8 klasser, fokusläge och schema
//   * den valda klassen: sparas, säger till, överlever en spärrad lagring
//   * adressen vid ett klassbyte, vilka vyer som saknar meny, temat
// Körs med: node --test
// ============================================================================

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { installera, klick } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { doc } = await installera();
const { NYCKEL, FORSTA, skapaGrupper } = await import("../src/larare-ram/grupper.js");
const { adressForKlass, adressPaPlats } = await import("../src/larare-ram/klassadress.js");
const { sparaKlart, TAK_MS } = await import("../src/larare-ram/utloggning.js");
const { klassval, MANGA_KLASSER } = await import("../src/larare-ram/klassval.js");
const { SELECTED_KEY, gallandeKlass, klasserAndrade, onKlass, readSavedClass, saveClass } = await import("../src/teacher-classes-store.js");
const { harMeny } = await import("../src/teacher-shared.js");
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");

const lager = new Map();
const lagring = (m) => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) });
const LAGRING = lagring(lager);
const kasta = () => { throw new Error("spärrad"); };
const SPARRAD = { getItem: kasta, setItem: kasta, removeItem: kasta };
beforeEach(() => { lager.clear(); globalThis.localStorage = LAGRING; globalThis.sessionStorage = lagring(new Map()); saveClass(null); });

const ny = () => skapaGrupper({ arOmladdad: () => false });
const oppna = (g) => ["klassen", "undervisning", "material", "admin"].filter(g.arOppen);

describe("menygrupperna", () => {
  it("första gången är Klassen och Undervisning öppna", () => {
    assert.deepEqual(oppna(ny()), ["klassen", "undervisning"]);
    assert.deepEqual(FORSTA, ["klassen", "undervisning"]);
  });
  it("varje grupp öppnas och stängs för sig, och läget sparas", () => {
    const g = ny();
    assert.equal(g.vaxla("material"), true);
    assert.equal(g.vaxla("klassen"), false);
    assert.deepEqual(oppna(g), ["undervisning", "material"]);
    assert.deepEqual(oppna(ny()), ["undervisning", "material"], "nästa besök");
  });
  it("alla stängda är också ett sparat läge", () => {
    const g = ny();
    g.vaxla("klassen"); g.vaxla("undervisning");
    assert.deepEqual(oppna(ny()), []);
  });
  it("spärrad lagring: utgångsläget, och menyn fungerar ändå", () => {
    globalThis.localStorage = SPARRAD;
    const g = ny();
    assert.deepEqual(oppna(g), FORSTA);
    g.vaxla("admin");
    assert.equal(g.arOppen("admin"), true);
  });
  it("trasigt innehåll: utgångsläget", () => {
    for (const v of ["{", "null", "3", '"klassen"', '{"a":1}', '["okand"]', "[null]", ""]) {
      lager.set(NYCKEL, v);
      assert.deepEqual(oppna(ny()), FORSTA, v);
    }
  });
  it("gruppen man kommer till öppnas, de andra ligger kvar", () => {
    const g = ny();
    assert.equal(g.kom("hem", "hem"), true);
    g.kom("sasong", "admin");
    assert.deepEqual(oppna(g), ["klassen", "undervisning", "admin"]);
    assert.deepEqual(oppna(ny()), ["klassen", "undervisning", "admin"], "sparat");
  });
  it("gruppen man står i går att stänga, och förblir stängd tills man byter sida", () => {
    const g = ny();
    g.kom("live", "undervisning");
    g.vaxla("undervisning");
    assert.equal(g.kom("live", "undervisning"), false, "samma sida igen");
    assert.equal(g.arOppen("undervisning"), false);
    g.kom("laxor", "undervisning");
    assert.equal(g.arOppen("undervisning"), true);
  });
  it("en omladdning ändrar inte det sparade läget, men en länk utifrån öppnar gruppen", () => {
    lager.set(NYCKEL, '["klassen"]');
    const om = skapaGrupper({ arOmladdad: () => true });
    om.kom("live", "undervisning");
    assert.deepEqual(oppna(om), ["klassen"]);
    const lank = ny();
    lank.kom("live", "undervisning");
    assert.deepEqual(oppna(lank), ["klassen", "undervisning"]);
  });
  it("Hem och Hjälp har ingen grupp att öppna", () => {
    const g = ny();
    g.kom("hem", "hem"); g.kom("hjalp", "profil"); g.kom("", undefined);
    assert.deepEqual(oppna(g), FORSTA);
  });
});

describe("den valda klassen", () => {
  const KL = [{ id: "4a", name: "4A" }, { id: "4b", name: "4B" }];
  it("sparas till nästa gång och gäller före den första klassen", () => {
    saveClass("4b");
    assert.equal(lager.get(SELECTED_KEY), "4b");
    assert.equal(gallandeKlass(KL).id, "4b");
    assert.equal(gallandeKlass(KL, "4A").id, "4a", "adressen går före");
    assert.equal(gallandeKlass([]), null);
  });
  it("spärrad lagring: valet gäller ändå medan sidan är öppen", () => {
    globalThis.localStorage = SPARRAD;
    saveClass("4b");
    assert.equal(readSavedClass(), "4b");
  });
  it("onKlass får veta valet och listans ändringar, tills man slutar lyssna", () => {
    const fatt = [];
    const sluta = onKlass((id) => fatt.push(id));
    saveClass("4b");
    klasserAndrade();
    sluta();
    saveClass("4a");
    assert.deepEqual(fatt, ["4b", null]);
  });
});

describe("klassväljaren", () => {
  const klasser = (n) => Array.from({ length: n }, (_, i) => ({ id: `k${i}`, name: `K${i}`, studentIds: ["a"] }));
  const bygg = (lista, vald = "k0") => {
    const valda = [];
    const v = klassval({ valj: (id) => valda.push(id) });
    doc.body.replaceChildren(v.el);
    v.rita({ klasser: lista, vald });
    return { v, valda, knappar: () => v.el.querySelectorAll(".lm-klassknapp"), falt: v.el.querySelector(".lm-klassfilter"), rulle: v.el.querySelector("select") };
  };
  it("högst åtta klasser: en knapp per klass, och ETT klick byter", () => {
    assert.equal(MANGA_KLASSER, 8);
    const { valda, knappar, falt } = bygg(klasser(8));
    assert.equal(knappar().length, 8);
    assert.equal(falt.hidden, true);
    assert.deepEqual([...knappar()].map((k) => k.getAttribute("aria-pressed")), ["true", ...Array(7).fill("false")]);
    klick(knappar()[3]);
    assert.deepEqual(valda, ["k3"]);
  });
  it("fler än åtta: rullgardin (ett val) och sökfält", () => {
    const { valda, knappar, falt, rulle } = bygg(klasser(12));
    assert.equal(knappar().length, 0);
    assert.equal(falt.hidden, false);
    assert.equal(rulle.children.length, 12);
    rulle.value = "k7";
    rulle.dispatchEvent(new Handelse("change"));
    assert.deepEqual(valda, ["k7"]);
    falt.value = "K11";
    falt.dispatchEvent(new Handelse("input"));
    assert.ok([...rulle.children].some((o) => /K11/.test(o.textContent)));
    assert.ok(![...rulle.children].some((o) => /K3\b/.test(o.textContent)));
    falt.dispatchEvent(new Handelse("keydown", { key: "Enter" }));
    assert.deepEqual(valda, ["k7", "k11"]);
  });
  it("lås när fokusläget är på, och det släcks när tiden är ute; kalender vid aktiverat schema; ord i rullgardinen", (t) => {
    const lista = [
      { id: "k0", name: "K0", schema: { pa: true } }, { id: "k1", name: "K1", schema: { pa: false } },
      { id: "k2", name: "K2", schema: { pa: true }, lock: { mal: { typ: "lasresan" }, till: Date.now() + 60_000 } },
    ];
    const { v, knappar, rulle } = bygg(lista);
    const marken = () => [...knappar()].map((k) => [...k.querySelectorAll(".lm-marke")].map((m) => m.getAttribute("title")));
    assert.deepEqual(marken(), [["Veckoschemat är aktiverat"], [], ["Fokusläge på", "Veckoschemat är aktiverat"]]);
    assert.match(rulle.children[2].textContent, /^K2 .* · Fokusläge på · Veckoschema$/);
    t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 61_000 }); // en minut senare ritar menyn om sig själv
    v.rita({ klasser: lista, vald: "k0" });
    assert.deepEqual(marken()[2], ["Veckoschemat är aktiverat"]);
    assert.match(rulle.children[2].textContent, /^K2 [^·]* · Veckoschema$/);
    assert.doesNotMatch(v.el.textContent, /\p{Extended_Pictographic}/u, "inga emoji i menyn");
  });
  it("inga klasser: ett besked i stället för en tom rad", () => {
    const { v, rulle } = bygg([], null);
    assert.equal(rulle.hidden, true);
    assert.match(v.el.textContent, /Inga klasser än/);
  });
});

describe("adressen vid ett klassbyte", () => {
  it("Läxor och en ny läxa byter adress (så att sidans varning frågar först)", () => {
    assert.equal(adressForKlass("#/larare/laxor", "4b"), "#/larare/laxor?klass=4b");
    assert.equal(adressForKlass("#/larare/laxor?vy=ny&klass=4a", "4b"), "#/larare/laxor?vy=ny&klass=4b");
  });
  it("en sparad läxa och en kopia hör till sin klass, och andra sidor byter på plats", () => {
    for (const a of ["laxor?id=l1", "laxor?kopia=l1", "klassen/hur?klass=4a", "live", "prov/ratta?t=t1", "hem"]) assert.equal(adressForKlass(`#/larare/${a}`, "4b"), null, a);
  });
  it("en ?klass= i adressen följer med, med de andra parametrarna kvar", () => {
    assert.equal(adressPaPlats("#/larare/klassen/hur?klass=4a&del=live", "4b"), "#/larare/klassen/hur?klass=4b&del=live");
    assert.equal(adressPaPlats("#/larare/klassen/hur?klass=4b", "4b"), null);
    assert.equal(adressPaPlats("#/larare/klassen/hur", "4b"), null);
  });
  it("bara sidorna under Klassen får adressen omskriven: de andra jämför den för att veta om man är kvar", () => {
    for (const a of ["live?klass=4a", "hem?klass=4a", "prov/ratta?t=t1&klass=4a", "fraga?klass=4a"]) assert.equal(adressPaPlats(`#/larare/${a}`, "4b"), null, a);
  });
});

describe("ramen", () => {
  it("projektorn och provspelet i Hitta rätt! visas utan meny, resten av lärarsidan med", () => {
    for (const a of ["laxor/visa?id=1", "fraga/projektor?id=1", "live?id=1", "live?id=1&skarm=elev", "material/spel?flik=hitta-ratt&prov=x"]) assert.equal(harMeny(`/larare/${a}`, true), false, a);
    assert.equal(harMeny("/larare/material/spel?flik=hitta-ratt&prov=x", false), true, "årskurslärare får beskedet om admin, med menyn kvar");
    for (const a of ["hem", "laxor", "live", "live?vy=ny", "fraga/resultat?id=1", "prov/ratta?t=1", "material/spel?flik=hitta-ratt"]) assert.equal(harMeny(`/larare/${a}`), true, a);
    for (const a of ["/", "/hem", "/live/1", "/larare"]) assert.equal(harMeny(a), false, a);
  });
  it("menyn laddas bara med import(), och varje fil är under 400 rader (#271)", () => {
    for (const f of ["app.js", "teacher-shared.js"]) assert.doesNotMatch(src(f), /^import .*larare-ram/m, f);
    for (const f of readdirSync(new URL("../src/larare-ram/", import.meta.url))) assert.ok(src(`larare-ram/${f}`).split("\n").length <= 400, f);
  });
  it("sökfältet göms aldrig på en smalare skärm: mer än åtta klasser går alltid att söka bland", () => {
    assert.doesNotMatch(src("larare-ram/ram.css"), /\.lm-klassfilter[^{}]*\{[^}]*display: none/);
  });
  it("namnet göms på den smala menyn, men aldrig beskedet Loggar ut…", () => {
    const css = src("larare-ram/ram.css");
    for (const [, valjare] of css.matchAll(/([^{}]*\.lm-profilnamn)\s*\{[^}]*width: 1px/g)) assert.match(valjare, /:not\(\.lm-besked\)/);
    assert.match(css, /\.lm-besked \.lm-initialer \{ display: none; \}/);
  });
  it("menyn skrivs aldrig ut", () => {
    assert.match(src("larare-ram/ram.css"), /@media print \{[^}]*#larare-ram[^}]*display: none/);
  });
});

describe("utloggningen väntar på det sista som sparas", () => {
  const vila = (ms) => new Promise((r) => setTimeout(r, ms));
  /** Rättningens riktiga sparare mot en databas som svarar efter 20 ms. */
  async function rigg() {
    const { skapaSparare, LARARENS_SPARNING } = await import("../src/prov/prov-sparning.js");
    const paVag = new Set(), sparat = [];
    let varde = 0;
    const sparare = skapaSparare({ instl: LARARENS_SPARNING, spara: () => {
      const v = varde, p = vila(20).then(() => { sparat.push(v); paVag.delete(p); });
      paVag.add(p);
      return p;
    } });
    return { sparat, andra: (v) => { varde = v; sparare.andrat(); }, spara: () => void sparare.spolaNu(), vantaPaSkrivningar: () => Promise.all([...paVag]) };
  }
  it("den osparade ändringen är framme innan utloggningen går vidare", async () => {
    const r = await rigg();
    r.andra(3);
    await sparaKlart(r);
    assert.deepEqual(r.sparat, [3]);
  });
  it("också när en sparning redan pågår", async () => {
    const r = await rigg();
    r.andra(1);
    r.spara();
    await vila(5);
    r.andra(2);
    await sparaKlart(r);
    assert.deepEqual(r.sparat, [1, 2]);
  });
  it("utan svar väntar den högst till taket, och ett fel stoppar den inte", async () => {
    const start = Date.now();
    await sparaKlart({ spara() {}, vantaPaSkrivningar: () => new Promise(() => {}), tak: 40 });
    assert.ok(Date.now() - start < 1000);
    await sparaKlart({ spara() { throw new Error("nej"); }, vantaPaSkrivningar: async () => {}, tak: 40 });
    assert.equal(TAK_MS, 3000);
  });
  it("menyn frågar sidans varning först, sparar sedan och loggar ut sist", () => {
    const kod = src("larare-ram/ram.js"), ut = kod.slice(kod.indexOf("async loggaUt()"));
    const ordning = ["__ppLamnaVakt", "await sparaKlart(", "signOutCurrent()", 'ctx.go("#/")'].map((x) => ut.indexOf(x));
    assert.deepEqual(ordning, [...ordning].sort((a, b) => a - b));
    assert.ok(ordning[0] > 0);
  });
});

describe("mörkt eller ljust (#999)", () => {
  it("mörkt är standard, valet sparas, och en spärrad lagring stör inte", async () => {
    const { lasTema, sparaTema } = await import("../src/larare-ui/tema.js");
    globalThis.localStorage = SPARRAD;
    assert.equal(lasTema(), "mork");
    globalThis.localStorage = LAGRING;
    sparaTema("ljus");
    assert.equal(lager.get("pp:larare:tema"), "ljus");
    assert.equal(lasTema(), "ljus");
    globalThis.localStorage = SPARRAD;
    sparaTema("mork");
    assert.equal(lasTema(), "mork");
  });
  it("allt på lärarsidan byter läge, och bara det: projektorn och Förhandsvisa som elev står utanför", () => {
    assert.match(src("larare-ui/tema.js"), /querySelectorAll\("\.larare-ui"\)/);
    for (const f of ["laxor/larare/laxl-visa.js", "prov/larare/provl-forhandsvisa.js"]) {
      const klass = [...src(f).matchAll(/class="([^"]*teacher-dark[^"]*)"/g)].map((m) => m[1]);
      assert.ok(klass.length, f);
      for (const k of klass) { assert.match(k, /\blarare-projektor\b/, f); assert.doesNotMatch(k, /larare-ui/, f); }
      assert.doesNotMatch(src(f), /lasTema|data-tema/, f);
    }
  });
  it("lärarsidans färger når alla äldre delar: .teacher-dark ligger på eller i .larare-ui", () => {
    const utan = [];
    for (const f of ["teacher-shared.js", "teacher-classes.js", "teacher-gate.js", "teacher-login-print.js", "teacher-login-edit.js", "brakresan/larare/omgang-vy.js"])
      for (const [, k] of src(f).matchAll(/class="([^"]*teacher-dark[^"]*)"/g)) if (!/larare-ui/.test(k)) utan.push(`${f}: ${k}`);
    assert.deepEqual(utan, []);
    assert.match(src("teacher-detalj.js"), /classList\.add\("larare-ui"\)/);
  });
});
