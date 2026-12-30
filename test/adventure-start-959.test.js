// ============================================================================
// Starten av 3D-Gruvan och 2D-reserven (#959): valet på startskärmen, laddningen,
// det webbläsaren minns, nivåvakten och tappad WebGL. Motorn, 2D-scenerna, 3D-scenen
// och three är de riktiga; bara WebGL-renderaren och avatarbilderna är attrapper.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { THEMES } from "../src/adventure/themes/index.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";
import { BYT_TEXT } from "../src/adventure/byt-rad.js";
import { LANGSAM_NYCKEL, NIVA_NYCKEL, VAL_NYCKEL } from "../src/adventure/val.js";

let T, rig, ritat, scen, startaAventyr, laddningar, varna;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  ({ startaAventyr } = await import("../src/adventure/start.js"));
  duk(rig.doc);
  ritat = { bilder: 0, slappt: 0 };
  scen = null;
  laddningar = [];
  rig.fonster.localStorage = lagerAttrapp();
  rig.fonster.sessionStorage = lagerAttrapp();
  varna = console.warn;
  console.warn = () => {};
});
afterEach(() => { rig.spel?.destroy(); rig.stada(); console.warn = varna; });

function lagerAttrapp() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
const val = () => rig.fonster.localStorage.getItem(VAL_NYCKEL);
const langsam = () => rig.fonster.sessionStorage.getItem(LANGSAM_NYCKEL);
const niva = () => rig.fonster.sessionStorage.getItem(NIVA_NYCKEL);

const skapa = (o) => (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare(ritat), ...o }));
const tema = (laddaScen) => Object.defineProperties({}, {
  ...Object.getOwnPropertyDescriptors(gruvanTheme),
  tre: { value: async () => ({ laddaScen: async (o) => { laddningar.push(o); return laddaScen ? laddaScen(o) : skapa; } }) },
});
/** Som pageElevAventyr: ny spelyta och ny start (även vid omspel). */
async function oppna({ theme = tema(), ...o } = {}) {
  rig.spel?.destroy();
  rig.mount = rig.doc.createElement("div");
  rig.doc.body.replaceChildren(rig.mount);
  const questions = { askNext: () => new Promise((los) => { rig.los = los; }) };
  rig.spel = await startaAventyr({ mount: rig.mount, theme, questions, player: { avatarHtml: "<i>figur</i>" }, avatarId: "fox", avatarItems: ["keps"], ...o });
  return rig.spel;
}
const paus = () => new Promise((r) => setTimeout(r, 5)); // import() går via laddaren i en egen tråd
async function vantaTills(fn) {
  for (let i = 0; i < 200 && !fn(); i++) await paus();
  assert.ok(fn(), String(fn));
}
const startskarm = () => rig.mount.querySelector("#adv-go");
/** Tema där alla kristaller står vid starten: de går att bryta utan att gå. */
function nara(laddaScen) {
  const t = tema(laddaScen);
  return Object.defineProperty(t, "stationsAt", { value: Array.from({ length: 10 }, () => t.startAt) });
}
const lank = () => rig.mount.querySelector("#adv-val");
const yta = () => rig.mount.children[0];
const i3d = () => yta().classList.contains("adv-tre");
const i2d = () => yta().classList.contains("adv-scroll");
const rad = () => yta().querySelector(".adv-byt-rad");
const introtext = () => rig.mount.querySelectorAll("p").map((p) => p.textContent).join(" ");
const tappaWebGL = (canvas = scen.tre.renderer.domElement || scen.stage.querySelector(".adv-tre-duk")) =>
  canvas.dispatchEvent(new Handelse("webglcontextlost", {}));

/** Bildrutor i en viss takt, med riktiga tider. */
function spela(sekunder, fps) {
  const forr = rig.steg;
  rig.steg = 1000 / fps;
  rig.ruta(Math.round(sekunder * fps));
  rig.steg = forr;
}

// --- Startskärmen och valet -----------------------------------------------------

test("med WebGL: 3D laddas med elevens avatar före startskärmen, som beskriver 3D-styrningen", async () => {
  await oppna();
  assert.deepEqual(laddningar, [{ avatarId: "fox", avatarItems: ["keps"] }]);
  assert.match(introtext(), /ner backar/);
  assert.match(introtext(), /ser din figur bakifrån/);
  assert.equal(lank().textContent, "Spela på vanliga kartan");
  rig.tryckStarta();
  rig.ruta(2);
  assert.ok(i3d());
  assert.equal(rad(), null);
  assert.equal(val(), null, "Starta! sparar inget val");
});

test("laddningsvyn syns medan 3D laddas", async () => {
  let klar;
  const start = oppna({ theme: tema(() => new Promise((los) => { klar = () => los(skapa); })) });
  await vantaTills(() => klar);
  assert.match(yta().textContent, /Laddar Gruvan/);
  klar();
  await start;
  assert.ok(rig.mount.querySelector("#adv-go"));
});

test("länken startar vanliga kartan direkt, valet minns, och Spela i 3D tar tillbaka det", async () => {
  await oppna();
  lank().click();
  rig.ruta(2);
  assert.ok(i2d());
  assert.equal(rad(), null, "eget val: ingen rad om byte");
  assert.equal(ritat.slappt, 1, "3D-scenen är städad");
  assert.equal(val(), "2d");

  await oppna();
  assert.equal(laddningar.length, 1, "3D laddas inte i onödan");
  assert.match(introtext(), /gruvöppningen till vänster/);
  assert.ok(!/ner backar/.test(introtext()));
  assert.equal(lank().textContent, "Spela i 3D");
  const gammal = rig.lyssnare(rig.fonster);
  lank().click();
  assert.equal(startskarm(), null);
  await vantaTills(startskarm);
  assert.equal(val(), "3d");
  assert.match(introtext(), /ner backar/);
  assert.equal(rig.lyssnare(rig.fonster), gammal + 2, "den gamla motorn är stängd, och 3D-vakten lyssnar på fönstrets storlek (#960) och på att sidan lämnas (#980)");
  rig.tryckStarta();
  rig.ruta(2);
  assert.ok(i3d());
  rig.fonster.dispatchEvent(new Handelse("hashchange", {}));
});

test("?2d=1 före eller efter # tvingar 2D, vinner över valet, sparar inget och visar ingen länk", async () => {
  rig.fonster.localStorage.setItem(VAL_NYCKEL, "3d");
  for (const location of [{ search: "?2d=1", hash: "#/elev/aventyr?tema=gruvan" }, { search: "", hash: "#/elev/aventyr?tema=gruvan&2d=1" }]) {
    rig.fonster.location = location;
    await oppna();
    assert.equal(lank(), null);
    assert.match(introtext(), /gruvöppningen till vänster/);
    rig.tryckStarta();
    rig.ruta(2);
    assert.ok(i2d());
  }
  assert.equal(laddningar.length, 0);
  assert.equal(val(), "3d");
  assert.equal(rig.fonster.sessionStorage.m.size, 0);
});

test("utan WebGL: 2D direkt, ingen länk och inget meddelande", async () => {
  const skapaEl = rig.doc.createElement;
  rig.doc.createElement = (t) => Object.assign(skapaEl(t), t === "canvas" ? { getContext: () => null } : {});
  rig.fonster.localStorage.setItem(VAL_NYCKEL, "2d");
  await oppna();
  assert.equal(laddningar.length, 0);
  assert.equal(lank(), null);
  rig.tryckStarta();
  rig.ruta(2);
  assert.ok(i2d());
  assert.equal(rad(), null);
});

test("går laddningen eller scenen fel startar 2D med 2D-texten, utan länk och meddelande", async () => {
  const fel = () => { throw new Error("trasig"); };
  for (const theme of [tema(fel), tema(() => fel)]) {
    await oppna({ theme });
    assert.match(introtext(), /gruvöppningen till vänster/);
    assert.equal(lank(), null);
    rig.tryckStarta();
    rig.ruta(2);
    assert.ok(i2d());
    assert.equal(rad(), null);
    assert.equal(yta().querySelectorAll(".adv-station").length, 10);
  }
  assert.equal(val(), null);
  assert.equal(langsam(), null);
});

test("spärrad lagring stoppar varken starten, valet eller nivåvakten", async () => {
  for (const n of ["localStorage", "sessionStorage"]) {
    Object.defineProperty(rig.fonster, n, { configurable: true, get() { throw new Error("SecurityError"); } });
  }
  await oppna();
  rig.tryckStarta();
  spela(30, 10);
  assert.ok(i2d(), "för långsam dator byter ändå");
  await oppna();
  lank().click();
  rig.ruta(2);
  assert.ok(i2d());
});

test("lämnar eleven sidan under laddningen startar ingenting", async () => {
  let klar;
  const start = oppna({ theme: tema(() => new Promise((los) => { klar = () => los(skapa); })) });
  await vantaTills(() => klar);
  rig.doc.body.replaceChildren();
  const fore = rig.lyssnare(rig.fonster);
  klar();
  assert.equal(await start, null);
  assert.equal(scen, null);
  assert.equal(rig.lyssnare(rig.fonster), fore);
});

test("lämnar eleven startskärmen städas 3D-scenen och tangentlyssnarna", async () => {
  await oppna();
  rig.fonster.dispatchEvent(new Handelse("hashchange", {}));
  assert.equal(ritat.slappt, 1);
  assert.equal(rig.lyssnare(rig.fonster), 0);
});

test("teman utan tre går rakt till motorn: samma startskärm som förut, ingen länk", async () => {
  for (const id of ["spokjakten", "skattjakten"]) {
    rig.fonster.localStorage.setItem(VAL_NYCKEL, "2d");
    await oppna({ theme: THEMES[id] });
    assert.equal(lank(), null);
    assert.match(introtext(), /håll fingret på spelytan och gå mot det\. Gå fram till en station/);
    rig.tryckStarta();
    rig.ruta(2);
    assert.ok(i2d(), id);
  }
});

// --- Nivåvakten --------------------------------------------------------------------

test("under 24 bilder/s i 3 s sänker ett steg: lägre upplösning och inget pynt, fortfarande 3D", async () => {
  await oppna();
  rig.tryckStarta();
  spela(10, 30);
  assert.equal(ritat.faktor, 1, "30 bilder/s räcker på Mellan");
  assert.equal(niva(), null);
  assert.equal(scen.tre.gruva.pynt.visible, true);
  spela(5, 20);
  assert.ok(i3d());
  assert.equal(ritat.faktor, 0.6);
  assert.equal(scen.tre.gruva.pynt.visible, false);
  assert.equal(niva(), "0");
  spela(20, 20);
  assert.ok(i3d(), "20 bilder/s räcker på Låg");
  assert.equal(langsam(), null);
  await oppna();
  rig.tryckStarta();
  assert.equal(ritat.faktor, 0.6, "nivån är kvar vid omspel");
});

test("under 15 på Låg: 2D med raden, fliken minns det men inte elevens val, och Spela i 3D glömmer det", async () => {
  await oppna();
  rig.tryckStarta();
  spela(12, 10);
  assert.ok(i2d());
  assert.equal(rad().textContent, "Vi byter till den vanliga kartan så att det flyter bättre.");
  assert.equal(BYT_TEXT, rad().textContent);
  assert.equal(langsam(), "1");
  assert.equal(val(), null);
  rig.ruta(250);
  assert.equal(rad(), null, "raden går bort av sig själv");

  await oppna();
  assert.equal(laddningar.length, 1, "omspelet börjar i 2D");
  lank().click();
  await vantaTills(startskarm);
  assert.equal(langsam(), null);
  assert.equal(val(), "3d");
  await oppna();
  assert.equal(laddningar.length, 3, "nästa omspel är 3D");
});

test("tiden när fliken är dold räknas inte", async () => {
  await oppna();
  rig.tryckStarta();
  spela(3, 30);
  for (let i = 0; i < 6; i++) { // eleven byter flik fram och tillbaka: dold i 5 s, framme en kort stund
    rig.doc.dispatchEvent(new Handelse("visibilitychange", {}));
    spela(5, 0.2);
    spela(0.3, 30);
  }
  assert.equal(niva(), null);
  assert.ok(i3d());
});

test("med en öppen fråga mäts ingenting, hur långsamt det än går", async () => {
  await oppna({ theme: nara() });
  rig.tryckStarta();
  rig.ruta(3);
  rig.tangent("e");
  assert.ok(rig.los, "frågan är öppen");
  spela(60, 5);
  assert.ok(i3d());
  assert.equal(niva(), null);
  await rig.svara({ correct: false });
  spela(12, 10);
  assert.ok(i2d(), "efter svaret mäts det igen");
});

// --- Tappad WebGL --------------------------------------------------------------------

test("webglcontextlost med 5 av 10 klara: 2D med raden, räknare, plats och kristaller kvar", async () => {
  await oppna({ theme: nara() });
  rig.tryckStarta();
  rig.ruta(3);
  for (let i = 0; i < 5; i++) {
    rig.tangent("e");
    await rig.svara({ correct: true });
  }
  rig.tangent("ArrowUp");
  rig.ruta(20);
  rig.tangent("ArrowUp", "keyup");
  const p = { x: scen.tre.figur.kropp.position.x * 40, y: scen.tre.figur.kropp.position.z * 40 };
  tappaWebGL();
  assert.ok(i2d());
  assert.equal(rad().textContent, BYT_TEXT);
  assert.equal(yta().querySelector(".adv-count").textContent, "5");
  assert.equal(yta().querySelectorAll(".adv-station").filter((n) => n.classList.contains("cleared")).length, 5);
  const s = yta().querySelector(".adventure-player").style;
  assert.ok(Math.hypot(parseFloat(s.left) - p.x, parseFloat(s.top) - p.y) < 1e-6);
  assert.equal(langsam(), null, "en tappad kontext betyder inte att datorn är långsam");
  assert.equal(val(), null);
});

test("webglcontextlost med en öppen fråga och 5 av 10 klara: svaret räknas i 2D, även ett felsvar", async () => {
  let klart = null;
  await oppna({ theme: nara(), onComplete: (r) => { klart = r; } });
  rig.tryckStarta();
  rig.ruta(3);
  for (let i = 0; i < 5; i++) {
    rig.tangent("e");
    await rig.svara({ correct: true });
  }
  rig.tangent("e");
  assert.ok(rig.los, "den sjätte frågan är öppen");
  tappaWebGL();
  assert.ok(i2d());
  const antal = () => yta().querySelector(".adv-count").textContent;
  assert.equal(antal(), "5");
  await rig.svara({ correct: false });
  assert.equal(antal(), "5");
  for (let i = 6; i <= 10; i++) {
    rig.tangent("e");
    await rig.svara({ correct: true });
    assert.equal(antal(), String(i));
  }
  assert.equal(klart, null, "jättekristallen är kvar att väcka");
});

test("raden väntar medan en fråga är öppen", async () => {
  await oppna({ theme: nara() });
  rig.tryckStarta();
  rig.ruta(3);
  rig.tangent("e");
  tappaWebGL();
  spela(60, 25);
  assert.ok(rad(), "kvar när eleven har svarat");
  await rig.svara({ correct: true });
  spela(9, 25);
  assert.equal(rad(), null);
});

test("stängning, omspel och startskärmen visar aldrig raden, även om städningen tappar WebGL", async () => {
  await oppna();
  rig.tryckStarta();
  rig.ruta(3);
  const canvas = scen.stage.querySelector(".adv-tre-duk");
  assert.equal(rig.lyssnare(canvas), 1);
  rig.spel.destroy();
  tappaWebGL(canvas);
  assert.equal(rad(), null);
  assert.equal(rig.lyssnare(canvas), 0);
  assert.equal(rig.lyssnare(rig.doc), 0);
  assert.equal(rig.vantandeRutor(), 0);

  await oppna();
  tappaWebGL(); // på startskärmen: byt text och starta 2D, utan rad
  assert.match(introtext(), /gruvöppningen till vänster/);
  assert.equal(lank(), null);
  rig.tryckStarta();
  rig.ruta(2);
  assert.ok(i2d());
  assert.equal(rad(), null);
});
