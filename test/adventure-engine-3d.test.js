// ============================================================================
// Äventyrsmotorns tre tillägg för 3D (#954): createScene, styr och bytTill2d.
// Kör den riktiga motorn (engine.js) och de riktiga 2D-scenerna mot en mini-DOM
// (test/helpers/aventyr-rig.js); 3D-scenen är en attrapp som loggar sina anrop.
// ============================================================================

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { THEMES } from "../src/adventure/themes/index.js";
import { testTheme } from "../src/adventure/themes/test-tema.js";

const RATT = { correct: true };
const FEL = { correct: false };

/** Öppen liten värld: tre kristaller på rad till höger om starten, målet bortom dem. */
function miniTema() {
  return {
    id: "mini", namn: "Mini", mapImage: "x.png", worldSize: { w: 1000, h: 1000 },
    startAt: { x: 0.1, y: 0.5 }, goalAt: { x: 0.8, y: 0.5 }, goal: 3, interactFrac: 0.06,
    lasningar: 0,
    // Som Gruvan: en getter som ger ett NYTT urval vid varje läsning.
    get stationsAt() {
      const y = 0.5 + 0.01 * this.lasningar++;
      return [0.2, 0.4, 0.6].map((x) => ({ x, y }));
    },
  };
}

/** Attrapp för 3D-scenen: samma metoder som createScrollScene, loggar anropen. */
function attrapp(logg, extra = {}) {
  return (o) => {
    const stage = document.createElement("div");
    stage.className = "attrapp-3d";
    const scen = { stage };
    for (const m of ["begin", "placePlayer", "setWalking", "setCount", "setPrompt", "setCompass", "playHack",
      "markStationCleared", "spawnGoal", "frame", "teardown"]) scen[m] = (...a) => { logg.push([m, ...a]); };
    logg.args = o;
    return Object.assign(scen, extra);
  };
}

let rig;
let logg;
beforeEach(async () => { rig = await skapaRigg(); logg = []; });
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

const antal = (namn) => logg.filter(([m]) => m === namn).length;
const scen = () => rig.mount.children[0];
const spelare = () => { const s = scen().querySelector(".adventure-player").style; return { x: parseFloat(s.left), y: parseFloat(s.top) }; };
const stationer = () => scen().querySelectorAll(".adv-station");
const klara = () => stationer().map((n) => n.classList.contains("cleared"));
const antalKlara = () => scen().querySelector(".adv-count").textContent;

/** Gå åt höger i 3D-attrappen tills spelaren passerat x. */
function gaTill(x) {
  rig.tangent("ArrowRight");
  for (let i = 0; i < 2000 && senastePos().x < x; i++) rig.ruta();
  rig.tangent("ArrowRight", "keyup");
  assert.ok(senastePos().x >= x);
}
const senastePos = () => logg.filter(([m]) => m === "frame").at(-1)[1];

async function brytKristall(x, svar = RATT) {
  gaTill(x);
  rig.tangent("e");
  assert.ok(rig.los, "frågan öppnades");
  await rig.svara(svar);
}

// --- Utan tilläggen -----------------------------------------------------------

test("utan createScene får varje tema sin vanliga 2D-scen, och bytTill2d gör ingenting", () => {
  for (const tema of [...Object.values(THEMES), testTheme]) {
    const spel = rig.starta({ theme: tema });
    rig.tryckStarta();
    rig.ruta(3);
    const fore = scen();
    assert.ok(fore.classList.contains("adventure-stage"), tema.id);
    assert.equal(fore.classList.contains("adv-scroll"), !!(tema.mapImage || tema.mapSvg), tema.id);
    spel.bytTill2d();
    assert.equal(scen(), fore, `${tema.id}: samma scen kvar`);
    spel.destroy();
  }
});

// --- createScene --------------------------------------------------------------

test("createScene får samma argument som createScrollScene och ersätter 2D-scenen", () => {
  rig.starta({ theme: miniTema(), createScene: attrapp(logg) });
  assert.deepEqual(Object.keys(logg.args).sort(), ["avatarHtml", "goal", "progressIcon", "theme", "world"]);
  assert.equal(logg.args.world.stations.length, 3);
  rig.tryckStarta();
  rig.ruta();
  assert.ok(scen().classList.contains("attrapp-3d"));
  assert.equal(antal("begin"), 1);
});

// --- styr ---------------------------------------------------------------------

test("styr(dir, dt) bestämmer riktningen i världen, även när ingen tangent hålls", () => {
  const anrop = [];
  const styr = (dir, dt) => { anrop.push({ dir, dt }); return { x: -dir.y, y: 0 }; }; // upp = österut
  rig.starta({ theme: miniTema(), createScene: attrapp(logg, { styr }) });
  rig.tryckStarta();
  rig.ruta(2);
  assert.deepEqual(anrop.at(-1).dir, { x: 0, y: 0 });
  assert.ok(Math.abs(anrop.at(-1).dt - 0.04) < 1e-9);
  assert.deepEqual(senastePos(), { x: 100, y: 500 });
  rig.tangent("ArrowUp");
  rig.ruta(5);
  assert.deepEqual(anrop.at(-1).dir, { x: 0, y: -1 });
  assert.ok(senastePos().x > 100, "gick österut");
  assert.equal(senastePos().y, 500);
});

test("en scen utan styr får input.dir() rakt av", () => {
  rig.starta({ theme: miniTema(), createScene: attrapp(logg) });
  rig.tryckStarta();
  rig.tangent("ArrowUp");
  rig.ruta(5);
  assert.equal(senastePos().x, 100);
  assert.ok(senastePos().y < 500);
});

// --- blockedAt (#957) -----------------------------------------------------------

test("scenens blockedAt gäller i stället för världens, läses varje steg och försvinner med 3D-scenen", () => {
  let vagg = 200;
  const blockedAt = (x) => x > vagg;
  rig.starta({ theme: miniTema(), createScene: attrapp(logg, { blockedAt }) });
  rig.tryckStarta();
  rig.tangent("ArrowRight");
  rig.ruta(60);
  assert.ok(senastePos().x > 180 && senastePos().x <= 200, "stoppas vid scenens vägg");
  vagg = 300;
  rig.ruta(60);
  assert.ok(senastePos().x > 280 && senastePos().x <= 300);
  assert.equal(logg.args.world.blockedAt(500, 500), false, "den delade världen är orörd");
  rig.spel.bytTill2d();
  rig.ruta(60);
  assert.ok(spelare().x > 320, "väggen är borta i 2D");
});

test("en scen utan blockedAt använder världens kollision som förut", () => {
  const tema = Object.defineProperties({}, Object.getOwnPropertyDescriptors(miniTema()));
  tema.collision = { blockedAt: (x) => x > 200 };
  rig.starta({ theme: tema, createScene: attrapp(logg) });
  rig.tryckStarta();
  rig.tangent("ArrowRight");
  rig.ruta(60);
  assert.ok(senastePos().x > 180 && senastePos().x <= 200);
});

// --- bytTill2d ----------------------------------------------------------------

test("bytTill2d behåller klarade kristaller, räknare, position och kristallernas platser", async () => {
  const tema = miniTema();
  rig.starta({ theme: tema, createScene: attrapp(logg) });
  rig.tryckStarta();
  await brytKristall(180);
  await brytKristall(380);
  const platser = logg.args.world.stations.map((s) => ({ ...s }));
  const pos = { ...senastePos() };
  const lasningar = tema.lasningar;

  rig.spel.bytTill2d();
  assert.equal(antal("teardown"), 1);
  assert.equal(rig.mount.children.length, 1);
  assert.ok(scen().classList.contains("adv-scroll"));
  assert.deepEqual(klara(), [true, true, false]);
  assert.equal(antalKlara(), "2");
  assert.deepEqual(spelare(), pos);
  assert.deepEqual(stationer().map((n) => ({ x: parseFloat(n.style.left), y: parseFloat(n.style.top) })), platser);
  assert.equal(tema.lasningar, lasningar, "stationsAt läses inte om");
  assert.equal(scen().querySelector(".adv-goal").hidden, true);

  // Den gamla scenen rörs inte mer, och spelet går vidare i 2D.
  const foreAnrop = logg.length;
  rig.tangent("ArrowRight");
  rig.ruta(5);
  assert.ok(spelare().x > pos.x);
  assert.equal(logg.length, foreAnrop);
  assert.equal(rig.vantandeRutor(), 1, "en enda loop");
  rig.spel.bytTill2d();
  assert.equal(antal("teardown"), 1, "ett andra byte gör ingenting");
});

test("bytTill2d behåller felen, så resultatet blir rätt i 2D", async () => {
  let resultat = null;
  rig.starta({ theme: miniTema(), createScene: attrapp(logg), onComplete: (r) => { resultat = r; } });
  rig.tryckStarta();
  await brytKristall(180, FEL);
  await brytKristall(181);
  await brytKristall(380);
  rig.spel.bytTill2d();
  const ga = (x) => {
    rig.tangent("ArrowRight");
    for (let i = 0; i < 2000 && spelare().x < x; i++) rig.ruta();
    rig.tangent("ArrowRight", "keyup");
  };
  ga(580);
  rig.tangent("e");
  await rig.svara(RATT);
  assert.equal(scen().querySelector(".adv-goal").hidden, false, "målet tänds i 2D");
  ga(780);
  rig.tangent("e");
  assert.equal(resultat.mistakes, 1);
  assert.equal(resultat.stationsCleared, 3);
});

test("bytTill2d när jättekristallen redan är framme: den syns och går att nå", async () => {
  let klar = false;
  rig.starta({ theme: miniTema(), createScene: attrapp(logg), onComplete: () => { klar = true; } });
  rig.tryckStarta();
  for (const x of [180, 380, 580]) await brytKristall(x);
  assert.equal(antal("spawnGoal"), 1);
  gaTill(780);
  rig.spel.bytTill2d();
  const mal = scen().querySelector(".adv-goal");
  assert.equal(mal.hidden, false);
  assert.equal(mal.style.left, "800px");
  assert.equal(antalKlara(), "3");
  rig.tangent("e");
  assert.ok(klar, "banan går att avsluta");
});

test("bytTill2d med en öppen fråga: spelet är fryst tills svaret, som räknas i 2D", async () => {
  rig.starta({ theme: miniTema(), createScene: attrapp(logg) });
  rig.tryckStarta();
  gaTill(180);
  rig.tangent("e");
  const pos = { ...senastePos() };
  rig.spel.bytTill2d();
  const forsta = rig.los;
  rig.tangent("ArrowRight");
  rig.tangent("e");
  rig.ruta(5);
  assert.deepEqual(spelare(), pos, "står still bakom frågan");
  assert.equal(rig.los, forsta, "ingen andra fråga öppnas");
  rig.tangent("ArrowRight", "keyup");
  await rig.svara(RATT);
  assert.deepEqual(klara(), [true, false, false]);
  assert.equal(antalKlara(), "1");
  rig.tangent("ArrowRight");
  rig.ruta(5);
  assert.ok(spelare().x > pos.x, "tinat efter svaret");
});

test("bytTill2d flyttar pekstyrningen till nya spelytan och behåller hållna tangenter", () => {
  rig.starta({ theme: miniTema(), createScene: attrapp(logg) });
  rig.tryckStarta();
  const yta3d = scen();
  rig.tangent("ArrowRight");
  rig.ruta(3);
  const x = senastePos().x;
  rig.spel.bytTill2d();
  rig.ruta(3);
  assert.ok(spelare().x > x, "tangenten som hålls gäller fortfarande");
  rig.tangent("ArrowRight", "keyup");

  assert.equal(rig.lyssnare(yta3d), 0, "inga lyssnare kvar på gamla ytan");
  const y = spelare().y;
  rig.pek(scen(), "pointerdown", 400, 300);
  rig.pek(scen(), "pointermove", 400, 500);
  rig.ruta(3);
  assert.ok(spelare().y > y, "går mot fingret på nya ytan");
});

test("bytTill2d inifrån scenens frame() mitt i en bildruta", () => {
  let byt = false;
  const createScene = attrapp(logg, { frame: () => { if (byt) rig.spel.bytTill2d(); } });
  rig.starta({ theme: miniTema(), createScene });
  rig.tryckStarta();
  rig.ruta(2);
  byt = true;
  rig.ruta(3);
  assert.ok(scen().classList.contains("adv-scroll"));
  assert.equal(antal("teardown"), 1);
  assert.equal(rig.vantandeRutor(), 1);
});

test("bytTill2d på startskärmen: startskärmen är kvar och Starta! öppnar 2D", () => {
  rig.starta({ theme: miniTema(), createScene: attrapp(logg) });
  rig.spel.bytTill2d();
  assert.ok(rig.mount.querySelector("#adv-go"), "startskärmen är kvar");
  rig.tryckStarta();
  rig.ruta(2);
  assert.ok(scen().classList.contains("adv-scroll"));
  assert.equal(antal("begin"), 0);
  assert.deepEqual(spelare(), { x: 100, y: 500 });
});

test("bytTill2d efter att spelet stängts gör ingenting (webglcontextlost vid städning)", () => {
  for (const stang of [() => rig.spel.destroy(), () => rig.fonster.dispatchEvent({ type: "hashchange" })]) {
    rig.starta({ theme: miniTema(), createScene: attrapp(logg) });
    rig.tryckStarta();
    rig.ruta();
    stang();
    const fore = scen();
    rig.spel.bytTill2d();
    assert.equal(scen(), fore);
    assert.equal(rig.lyssnare(rig.fonster), 0, "inga lyssnare läcker");
    assert.equal(rig.vantandeRutor(), 0);
  }
});

test("bytTill2d i riktiga Gruvan: samma tio kristaller i 2D", () => {
  rig.starta({ theme: THEMES.gruvan, createScene: attrapp(logg) });
  rig.tryckStarta();
  rig.ruta();
  rig.spel.bytTill2d();
  assert.deepEqual(
    stationer().map((n) => ({ x: parseFloat(n.style.left), y: parseFloat(n.style.top) })),
    logg.args.world.stations,
  );
  assert.equal(stationer().length, 10);
});

test("uppdraget och skissen finns i docs/", () => {
  for (const f of ["UTVECKLINGSUPPDRAG_AVENTYR_3D.md", "aventyr-3d/skiss.html"]) {
    assert.ok(existsSync(new URL(`../docs/${f}`, import.meta.url)), f);
  }
});
