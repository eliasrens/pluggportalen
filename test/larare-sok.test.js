// ============================================================================
// Lärarsidans sökning "Vad vill du göra?" (#998):
//   * orden: första träffen, stavfel, småord, en klass i frågan, rollerna
//   * adresserna: varje länk är en sida som finns, och sidan läser det som står efter ?
//   * inkopplingen i menyn, att den laddas sist och att filerna är små
// Att allt i inventeringen går att hitta: test/larare-sok-inventering.test.js. Fältet, och
// när eleverna läses: test/larare-sok-falt.test.js.
// Körs med: node --test
// ============================================================================

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { installera } from "./helpers/larare-ui-dom.js";

await installera();
const { avstand, sokrader, traffar } = await import("../src/larare-ram/sok-traffar.js");
const { FUNKTIONER } = await import("../src/larare-ram/sok-funktioner.js");
const { skapaGrupper } = await import("../src/larare-ram/grupper.js");
const { TEACHER_TABS } = await import("../src/teacher-shared.js");
const { KLASS_SIDOR } = await import("../src/teacher-mina-val.js");
const { STATS_TABS } = await import("../src/teacher-class.js");
const { MATERIAL_FLIKAR } = await import("../src/teacher-material-flikar.js");
const { TOGGLABLE_MODULES } = await import("../src/gamemode-moduler.js");
const { GUIDER } = await import("../src/teacher-hjalp-guider.js");
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");

const lager = new Map();
globalThis.localStorage = { getItem: (k) => lager.get(k) ?? null, setItem: (k, v) => void lager.set(k, String(v)), removeItem: (k) => void lager.delete(k) };
beforeEach(() => lager.clear());

const klass = (id, ...ids) => ({ id, name: id.toUpperCase(), studentIds: ids });
const A = klass("4a", "alva", "bilal"), B = klass("4b", "cleo"), C = klass("5a", "dante", "ebba");
const forst = (q, o) => traffar(q, { klasser: [A, B], vald: "4a", ...o })[0];

describe("det läraren skriver", () => {
  const SER = "#/larare/klassen/ser?klass=4a", ELEVER = "#/larare/klassen/elever?klass=4a";
  /** Orden ur specen, som admin och som årskurslärare: [ord, adress, adress för årskurs om den är en annan]. */
  const FRAGOR = [
    ["byt lösenord", ELEVER], ["fokusläge", "#/larare/klassen/schema?klass=4a"], ["pokal", "#/larare/klassen/klasscentret?klass=4a&del=pokaler", "#/larare/live?vy=ny"],
    ["schack", `${SER}&del=spel&oppen=schack`], ["dölja", `${SER}&del=spel`], ["logga in", ELEVER], ["mynt", ELEVER, "#/larare/live?vy=ny"], ["havshoppet", `${SER}&del=omraden&oppen=lagen`],
    // Det lärare säger
    ["glömt lösenord", ELEVER], ["skriva ut lösenord", ELEVER], ["lägga upp en läxa", "#/larare/laxor?klass=4a&vy=ny"], ["jag vill låsa klassen", "#/larare/klassen/schema?klass=4a"],
    ["rätta prov", "#/larare/prov/tillfallen"], ["extra tid", "#/larare/prov/tillfallen"], ["omprov", "#/larare/prov/tillfallen?oppen=avslutade"], ["göra ett prov", "#/larare/prov?vy=ny"],
    ["snilleblixten", "#/larare/live?vy=ny"], ["omröstning", "#/larare/fraga?vy=ny"], ["veckoschema", "#/larare/klassen/schema?klass=4a"], ["skapa område", "#/larare/material/plugga?vy=ny"],
    ["shoppen", `${SER}&del=spel&oppen=shop`], ["facit bråkresan", "#/larare/material/spel?flik=brakresan"], ["hjälp", "#/larare/hjalp"], ["statistik", "#/larare/klassen/hur?klass=4a"],
  ];
  it("första träffen leder rätt, för båda rollerna", () => {
    for (const [q, admin, arskurs = admin] of FRAGOR) {
      assert.equal(forst(q, { admin: true })?.hash, admin, `${q} (admin)`);
      assert.equal(forst(q, { admin: false })?.hash, arskurs, `${q} (årskurs)`);
    }
  });
  it("adminsaker: första träffen för admin", () => {
    for (const [q, hash] of [["ny klass", "admin/klasser?vy=ny"], ["döp om klass", "admin/klasser?verktyg=dopom"], ["lärarkonton", "konton"], ["nytt lärarkonto", "konton?vy=ny"], ["halloween", "admin/sasong"], ["ny elev", "klassen/elever?klass=4a"], ["klasskassan", "klassen/klasscentret?klass=4a&del=kassa"], ["mattematch", "mattematchen"]])
      assert.equal(forst(q, { admin: true })?.hash.split("&vy")[0], `#/larare/${hash}`, q);
  });
  it("små stavfel och halva ord hittar samma sak", () => {
    for (const [fel, ratt] of [["fokusläg", "fokusläge"], ["fokuslage", "fokusläge"], ["foksuläge", "fokusläge"], ["lösenor", "byt lösenord"], ["lösneord", "byt lösenord"], ["lössenord", "byt lösenord"], ["havshopet", "havshoppet"], ["schak", "schack"], ["glosr", "glosor"], ["VECKOSCHEMAT", "veckoschema"]])
      assert.equal(forst(fel, { admin: true })?.hash, forst(ratt, { admin: true }).hash, fel);
    assert.deepEqual([avstand("prov", "porv"), avstand("prov", "pro"), avstand("prov", "prova")], [1, 1, 1]);
    assert.ok(avstand("schack", "live") > 2);
  });
  it("småord räknas inte, och nonsens ger ingenting", () => {
    assert.equal(forst("hur gör jag för att byta lösenord på en elev", { admin: true }).hash, forst("byt lösenord", { admin: true }).hash);
    for (const q of ["", "   ", "!!", "xyzzy", "qqqqqqqq"]) assert.deepEqual(traffar(q, { admin: true, klasser: [A] }), [], q);
    assert.ok(traffar("jag vill", { admin: true }).length <= 8);
  });
  it("en klass: dess Hur går det?, och en klass i frågan byter klass i länken", () => {
    assert.deepEqual([forst("4b").typ, forst("4b").hash], ["klass", "#/larare/klassen/hur?klass=4b"]);
    assert.equal(forst("4").typ, "klass");
    for (const admin of [true, false]) {
      for (const q of ["klass 4b", "Klass 4B", "klassen 4b", "visa klass 4b"]) assert.equal(forst(q, { admin }).hash, "#/larare/klassen/hur?klass=4b", q);
      assert.equal(forst("fokusläge klass 4b", { admin }).hash, "#/larare/klassen/schema?klass=4b");
      assert.notEqual(forst("klass", { admin }).typ, "klass", "bara ordet klass är ingen klass");
    }
    assert.equal(forst("klass 4b", { klasser: [A, { ...B, name: "Klass 4B" }] }).typ, "klass", "klassen heter Klass 4B");
    assert.equal(forst("fokusläge 4b").hash, "#/larare/klassen/schema?klass=4b");
    assert.match(forst("fokusläge 4b").plats, /4B/);
    assert.equal(forst("5a"), undefined, "en klass läraren inte har");
  });
  it("högst åtta träffar, och samma adress bara en gång", () => {
    for (const q of ["prov", "elev", "e", "nivå", "område"]) {
      const h = traffar(q, { admin: true, klasser: [A, B, C], vald: "4a" }).map((t) => t.hash);
      assert.ok(h.length > 0 && h.length <= 8, q);
      assert.equal(new Set(h).size, h.length, q);
    }
  });
});

describe("rollerna", () => {
  const adminsidor = TEACHER_TABS.filter((t) => t.admin).map((t) => t.hash);
  it("årskurs hittar aldrig en sida eller en sak som bara admin har", () => {
    const hashar = sokrader(false).map((r) => r.hash);
    for (const h of hashar) assert.ok(!adminsidor.includes(h.split("?")[0]), h);
    for (const h of ["klassen/ser?del=spel&oppen=byar", "material/spel?flik=hitta-ratt&vy=mina"]) assert.ok(!hashar.includes(`#/larare/${h}`), h);
    for (const q of ["skapa klass", "lärarkonto", "ge mynt", "ta bort konto", "byar", "kurragömma", "säsong", "klasskassan", "nytt ämne"])
      for (const t of traffar(q, { admin: false })) assert.ok(!sokrader(true).some((r) => r.roll === "admin" && r.namn === t.namn), `${q} → ${t.namn}`);
  });
  it("det bara årskurs har syns inte för admin", () => {
    assert.ok(sokrader(false).some((r) => r.roll === "arskurs"));
    assert.ok(!sokrader(true).some((r) => r.roll === "arskurs"));
  });
});

describe("adresserna", () => {
  const fraga = (r) => [r.hash.split("?")[0], new URLSearchParams(r.hash.split("?")[1] || "")];
  const TILLATNA = { vy: ["ny", "mina", "fardiga"], mall: ["laslaxa"], verktyg: ["dopom", "tabort"] };
  it("varje rad leder till en sida som finns, och sidan läser det som står efter ?", () => {
    for (const r of sokrader(true).concat(sokrader(false))) {
      const [vag, q] = fraga(r), sida = KLASS_SIDOR.find((s) => vag === `#/larare/klassen/${s.key}`);
      assert.ok(TEACHER_TABS.some((t) => t.hash === vag), r.hash);
      for (const [k, v] of q) {
        if (k === "del") assert.ok(sida.key === "hur" ? STATS_TABS.some((t) => t.key === v) : sida.del.includes(v), r.hash);
        else if (k === "flik") assert.ok(MATERIAL_FLIKAR.some((f) => f.key === v && (!f.admin || r.roll === "admin")), r.hash);
        else if (k === "guide") assert.ok(GUIDER.some((g) => g.key === v), r.hash);
        else if (k === "oppen") assert.ok(sida ? sida.oppen.includes(v) : ["#/larare/fraga tidigare", "#/larare/prov/tillfallen avslutade"].includes(`${vag} ${v}`), r.hash);
        else assert.ok(TILLATNA[k]?.includes(v), r.hash);
      }
    }
    assert.match(src("prov/prov-tillfallen-sida.js"), /getParams\(\)\.oppen === "avslutade"/);
    assert.match(src("fraga/larare/page-larare-fraga.js"), /p\.oppen === "tidigare"/);
  });
  it("varje del i Hur går det?, varje rad i elevernas meny, varje spel och varje guide har en rad", () => {
    const h = sokrader(true).map((r) => r.hash);
    const finns = (x) => assert.ok(h.some((y) => y === x || y.startsWith(`${x}&`)), x);
    for (const t of STATS_TABS) finns(`#/larare/klassen/hur?del=${t.key}`);
    for (const m of TOGGLABLE_MODULES) finns(`#/larare/klassen/ser?del=spel&oppen=${m.id}`);
    for (const s of KLASS_SIDOR) for (const d of s.del || []) finns(`#/larare/klassen/${s.key}?del=${d}`);
    for (const f of MATERIAL_FLIKAR.filter((x) => x.key !== "plugga")) finns(`#/larare/material/spel?flik=${f.key}`);
    for (const g of GUIDER) finns(`#/larare/hjalp?guide=${g.key}`);
    for (const t of TEACHER_TABS) assert.ok(FUNKTIONER.some((s) => s.key === t.key), t.key);
  });
  it("klassen står i adressen där sidan läser den, så att en ny flik visar samma sak", () => {
    for (const q of ["fokusläge", "ny läxa", "schack", "klasskassan"]) assert.match(forst(q, { admin: true }).hash, /[?&]klass=4a/, q);
    for (const q of ["nytt prov", "säsong"]) assert.doesNotMatch(forst(q, { admin: true }).hash, /klass=/, q);
  });
});

describe("i menyn", () => {
  it("gruppen för träffens sida öppnas, även när man står där, och de andra ligger kvar", () => {
    const g = skapaGrupper({ arOmladdad: () => false });
    g.kom("sasong", "admin");
    g.vaxla("admin");
    g.oppna("admin");
    assert.deepEqual(["klassen", "undervisning", "material", "admin"].map(g.arOppen), [true, true, false, true]);
    g.oppna("hem"); g.oppna(null); g.oppna(undefined);
    assert.deepEqual(JSON.parse(lager.get("pp:larare:menygrupper")), ["klassen", "undervisning", "admin"]);
  });
  it("sökningen ligger överst, utanför delen som rullar, och frågar vakten före adressbytet", () => {
    const ram = src("larare-ram/ram.js");
    assert.match(ram, /hem, sok\.el, val\.el, lista, prof\.el\)/);
    const ga = ram.slice(ram.indexOf("function ga("), ram.indexOf("function kortkommando"));
    assert.ok(ga.indexOf("stang()") < ga.indexOf("__ppLamnaVakt") && ga.indexOf("__ppLamnaVakt") < ga.indexOf("return false") && ga.indexOf("return false") < ga.indexOf("ctx.go("));
    assert.match(ram, /removeEventListener\("keydown", kortkommando\)/, "ett annat konto: lyssnaren städas");
  });
  it("raderna och träffarna laddas först i fältet, och elevkällan drar inte in något", () => {
    assert.match(src("larare-ram/sok.js"), /import\("\.\/sok-traffar\.js"\)/);
    assert.doesNotMatch(src("larare-ram/sok.js"), /^import .*sok-(traffar|funktioner)/m);
    assert.doesNotMatch(src("larare-ram/sok-elever.js"), /^import /m);
    for (const f of ["app.js", "teacher-shared.js"]) assert.doesNotMatch(src(f), /sok-|\/sok\.js/);
  });
  it("inga emojier, och varje fil är under 400 rader", () => {
    const filer = readdirSync(new URL("../src/larare-ram/", import.meta.url)).filter((f) => f.startsWith("sok"));
    assert.equal(filer.length, 5);
    for (const f of filer) {
      assert.ok(src(`larare-ram/${f}`).split("\n").length < 400, f);
      assert.doesNotMatch(src(`larare-ram/${f}`), /\p{Extended_Pictographic}/u, f);
    }
  });
});
