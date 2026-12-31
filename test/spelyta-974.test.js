// ============================================================================
// Spelet fyller hela ytan (#974): klassen finns bara medan spelytan visas, i alla utgångar,
// och vanliga kartan visar mer av världen på en stor yta i stället för att förstora.
// Sidan (src/adventure/index.js), frågerutorna, belöningen och omspelet är de riktiga, mot
// Firestore i minnet (preview/mat-925), som i adventure-helskarm-960.test.js.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync } from "node:fs";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { VANLIG_BREDD, clampFocus, createCamera, fitZoom } from "../src/adventure/camera.js";

const FB = new URL("../preview/", import.meta.url).href;
const KROK = `
export async function resolve(spec, ctx, next) {
  const m = /firebasejs\\/[\\d.]+\\/firebase-(app|auth|firestore|functions)\\.js$/.exec(spec);
  if (m) return next("${FB}mat-925/fb-" + m[1] + ".js", ctx);
  if (spec === "./seed.js" && ctx.parentURL?.includes("/mat-925/")) return next("${FB}aventyr-3d/seed.js", ctx);
  return next(spec, ctx);
}`;

let rig, app, pageElevAventyr, foljSpelyta, createScrollScene, createImageWorld, THEMES, SEED;

before(async () => {
  const { laddaThree } = await import("../src/tre/tre-ladda.js");
  const T = await laddaThree();
  // Sidomenyns bevakningar tickar för alltid: de får inte hålla testet vid liv.
  for (const n of ["setInterval", "setTimeout"]) {
    const vanlig = globalThis[n];
    globalThis[n] = (fn, ms, ...a) => { const t = vanlig(fn, ms, ...a); if (n === "setInterval" || ms > 1000) t.unref(); return t; };
  }
  // ui.js hämtar #app en gång, när den laddas.
  const P = new Proxy(function () {}, { get: (_, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => "" : P), apply: () => P, construct: () => P, set: () => true });
  globalThis.document = new Proxy({}, {
    get: (_, k) => (k === "getElementById" ? (id) => (id === "app" ? { replaceChildren: (...n) => app.replaceChildren(...n) } : P) : P[k]),
    set: () => true,
  });
  globalThis.window = new Proxy({}, { get: (t, k) => (k in t ? t[k] : P[k]) });
  const lager = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  };
  globalThis.localStorage = lager();
  localStorage.setItem("pluggportalen.session", JSON.stringify({ studentId: "elev1", namn: "Elev Ett", username: "elev1" }));
  localStorage.setItem("pluggportalen.muted", "1");
  globalThis.location = { search: "", hash: "" };
  const { installeraFirebaseStubbe } = await import("./helpers/firebase-stub-loader.js");
  installeraFirebaseStubbe(); // först: kroken nedan ska gå före den
  register(`data:text/javascript,${encodeURIComponent(KROK)}`);
  rig = await skapaRigg();
  duk(rig.doc);
  Object.assign(rig.fonster, { localStorage, sessionStorage: lager() });
  ({ pageElevAventyr } = await import("../src/adventure/index.js"));
  ({ foljSpelyta } = await import("../src/spelyta.js"));
  ({ createScrollScene } = await import("../src/adventure/scene-scroll.js"));
  ({ createImageWorld } = await import("../src/adventure/world.js"));
  ({ THEMES } = await import("../src/adventure/themes/index.js"));
  ({ SEED } = await import("../preview/aventyr-3d/seed.js"));
  const { skapaTreScen } = await import("../src/adventure/tre/scen-tre.js");
  // Stationerna och målet står vid starten: banan går att klara utan att gå.
  for (const t of Object.values(THEMES)) {
    const start = t.startAt, n = t.stationsAt.length;
    Object.defineProperty(t, "stationsAt", { configurable: true, value: Array.from({ length: n }, () => start) });
    Object.defineProperty(t, "goalAt", { configurable: true, value: start });
    Object.defineProperty(t, "fleeing", { configurable: true, value: false });
  }
  Object.defineProperty(THEMES.gruvan, "tre", {
    configurable: true,
    value: async () => ({ laddaScen: async () => (o) => skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({ bilder: 0, slappt: 0 }), ...o }) }),
  });
});

beforeEach(() => {
  app = rig.doc.createElement("main");
  rig.doc.body.replaceChildren(app);
});
afterEach(async () => {
  rig.fonster.dispatchEvent(new Handelse("hashchange"));
  rig.doc.body.replaceChildren();
  await mikro();
  assert.equal(pa(), false, "klassen är borta efter testet");
});

const mikro = () => new Promise((r) => setImmediate(r));
const $ = (sel) => app.querySelector(sel);
const pa = () => rig.doc.body.classList.contains("spel-lage");
const klick = (el) => el.dispatchEvent(new Handelse("click", { detail: 0 }));
async function vantaTills(fn) {
  for (let i = 0; i < 400 && !fn(); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(fn(), String(fn));
}
async function oppna(tema, { tvinga2d = false } = {}) {
  rig.fonster.location = { search: tvinga2d ? "?2d=1" : "", hash: `#/elev/aventyr?subj=so&area=vikingar&tema=${tema}` };
  await pageElevAventyr();
  await vantaTills(() => $("#adv-go"));
}
async function starta() {
  $("#adv-go").click();
  await mikro();
  rig.ruta(3);
}
async function tillResultatet() {
  for (let i = 0; i < 40 && !$("#again"); i++) {
    rig.tangent("e");
    const ruta = rig.doc.body.querySelector(".adv-q-overlay");
    if (!ruta) { await vantaTills(() => $("#again")); break; }
    const q = SEED["subjects/so/areas/vikingar"].quiz.find((f) => ruta.textContent.includes(f.question));
    klick(ruta.querySelectorAll(".quiz-opt").find((b) => b.textContent === q.options[q.answerIndex]));
    assert.equal(pa(), true, "ytan är fylld medan frågan är öppen");
    klick(ruta.querySelectorAll("button").at(-1));
    await mikro();
    rig.ruta(2);
  }
  await mikro();
}

const SPEL = [["skattjakten", false], ["spokjakten", false], ["gruvan", false], ["gruvan", true]];

// --- Klassen ------------------------------------------------------------------------

for (const [tema, tvinga2d] of SPEL) {
  const namn = tema + (tvinga2d ? " (vanliga kartan)" : "");
  test(`${namn}: klassen finns bara medan världen visas, och kommer tillbaka vid omspel`, async () => {
    await oppna(tema, { tvinga2d });
    assert.equal(pa(), false, "startkortet är som vanligt");
    await starta();
    assert.equal(!!$(".adv-tre"), tema === "gruvan" && !tvinga2d);
    assert.equal(pa(), true);
    assert.ok($(".spelyta").querySelector(".back-link"), "tillbaka-knappen ligger på ytan");
    for (let omspel = 0; omspel < 2; omspel++) {
      await tillResultatet();
      assert.ok($(".result-card"));
      assert.equal(pa(), false, "resultatet är som vanligt");
      assert.equal($(".spelyta"), null);
      $("#again").click();
      await vantaTills(() => $("#adv-go"));
      await mikro();
      assert.equal(pa(), false, "startkortet igen");
      await starta();
      assert.equal(pa(), true, "omspel fyller ytan igen");
    }
  });
}

test("bytet från 3D till vanliga kartan mitt i spelet behåller klassen", async () => {
  await oppna("gruvan");
  await starta();
  $(".adv-tre-duk").dispatchEvent(new Handelse("webglcontextlost"));
  assert.equal(pa(), true);
  await mikro();
  assert.ok($(".adv-scroll"));
  assert.equal(pa(), true);
});

test("← Till området, bakåtknappen och ett menyval tar bort klassen direkt och för gott", async () => {
  const utgangar = {
    "← Till området": () => { klick($("#back")); assert.match(rig.fonster.location.hash, /^#\/elev\/omrade/); },
    "bakåtknappen": () => { rig.fonster.location.hash = "#/elev/plugga"; },
    "menyval": () => { rig.fonster.location.hash = "#/elev/by"; },
  };
  for (const [namn, ga] of Object.entries(utgangar)) {
    await oppna("spokjakten");
    await starta();
    assert.equal(pa(), true, namn);
    ga();
    rig.fonster.dispatchEvent(new Handelse("hashchange")); // webbläsaren skickar den när hashen byts
    assert.equal(pa(), false, namn);
    await mikro(); // den gamla vyn ligger kvar tills nästa sida ritas
    app.append(rig.doc.createElement("i"));
    await mikro();
    assert.equal(pa(), false, `${namn}: klassen kommer inte tillbaka`);
    app.replaceChildren();
  }
});

test("sidan byts ut utan ruttbyte: klassen och lyssnaren försvinner", async () => {
  const fore = rig.lyssnare(rig.fonster);
  const kort = rig.doc.createElement("section"), plats = rig.doc.createElement("div"), yta = rig.doc.createElement("div");
  yta.className = "adventure-stage hopp";
  kort.append(plats);
  app.append(kort);
  foljSpelyta(plats); // som i läxan: spelet ligger djupt inne i en sida
  assert.equal(pa(), false);
  plats.append(yta);
  await mikro();
  assert.deepEqual([pa(), plats.classList.contains("spelyta")], [true, true]);
  app.replaceChildren(); // inte plats självt, utan något runt omkring
  await mikro();
  assert.deepEqual([pa(), plats.classList.contains("spelyta"), rig.lyssnare(rig.fonster)], [false, false, fore]);
});

test("nästa spel tar över, och det förra kan inte ta bort dess klass", async () => {
  const [a, b] = [0, 1].map(() => {
    const p = rig.doc.createElement("div"), y = rig.doc.createElement("div");
    y.className = "adventure-stage";
    p.append(y);
    app.append(p);
    return p;
  });
  const fore = rig.lyssnare(rig.fonster);
  const slutaA = foljSpelyta(a);
  assert.equal(pa(), true, "ytan finns redan när spelet kopplas på");
  const slutaB = foljSpelyta(b);
  assert.deepEqual([a, b].map((p) => p.classList.contains("spelyta")), [false, true]);
  assert.equal(rig.lyssnare(rig.fonster), fore + 1);
  slutaA();
  assert.equal(pa(), true);
  slutaB();
  assert.deepEqual([pa(), rig.lyssnare(rig.fonster)], [false, fore]);
});

test("bara äventyret kopplar på det: kortspelen rör det inte", () => {
  const las = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  for (const f of ["game-shared.js", "games-quiz.js", "games-match.js", "games-sanningsjakt.js", "app.js"]) assert.doesNotMatch(las(f), /spelyta/, f);
  const css = las("styles/64-spelyta.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css.trim(), /^@media \(min-width: 821px\) \{[\s\S]*\}$/, "allt gäller bara över 820 px");
  for (const [, valjare] of css.replace(/^\s*@media[^{]*\{/, "").matchAll(/([^{}]+)\{[^{}]*\}/g))
    for (const v of valjare.split(",")) assert.match(v.trim(), /^(body\.spel-lage|\.spelyta) /, v);
});

test("resten av sidan göms, men inte <main> själv: skärmläsaren ska hitta den", () => {
  const css = readFileSync(new URL("../src/styles/64-spelyta.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const regler = [...css.replace(/^\s*@media[^{]*\{/, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, v, r]) => [v.trim(), r]);
  const dolda = regler.filter(([, r]) => /visibility: hidden|display: none/.test(r)).map(([v]) => v);
  assert.deepEqual(dolda, ["body.spel-lage .container > *"]);
  const synlig = regler.findIndex(([v, r]) => v === "body.spel-lage .spelyta" && /visibility: visible/.test(r));
  assert.ok(synlig > regler.findIndex(([v]) => v === dolda[0]), "lika tung väljare: spelytans regel måste komma efter");
});

// --- Vanliga kartans skala ------------------------------------------------------------

const YTOR = [[1102, 768], [1656, 1080], [916, 1180], [1366, 768], [1920, 1080]]; // i sidan och i helskärm
const vf = { skattjakten: 0.36, spokjakten: 0.36, gruvan: 0.25 };

test("skalan växer inte med ytan, och man ser aldrig utanför kartan", () => {
  for (const id of Object.keys(vf)) {
    const { worldSize: varld, viewFraction } = THEMES[id];
    assert.equal(viewFraction, vf[id]);
    const vanlig = fitZoom({ w: VANLIG_BREDD, h: 600 }, varld, viewFraction);
    assert.equal(vanlig, VANLIG_BREDD / (varld.w * viewFraction), "som förut på en vanlig sida");
    for (const [w, h] of YTOR) {
      const zoom = fitZoom({ w, h }, varld, viewFraction);
      assert.equal(zoom, vanlig, `${id} ${w}×${h}`);
      for (const p of [{ x: 0, y: 0 }, { x: varld.w, y: varld.h }]) {
        const f = clampFocus(p, { w, h }, varld, zoom);
        assert.ok(f.x - w / zoom / 2 >= -1e-9 && f.x + w / zoom / 2 <= varld.w + 1e-9, `${id} ${w}×${h} x`);
        assert.ok(f.y - h / zoom / 2 >= -1e-9 && f.y + h / zoom / 2 <= varld.h + 1e-9, `${id} ${w}×${h} y`);
      }
    }
    // En skärm större än kartan: då måste den förstoras, precis så mycket att den täcker.
    assert.equal(fitZoom({ w: 3840, h: 2160 }, varld, viewFraction), Math.max(3840 / varld.w, 2160 / varld.h));
  }
});

test("fönster mellan 821 och 1143 px: samma skala som när spelet låg i sidans ruta", () => {
  const las = (f) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), "utf8");
  const luft = 2 * Number(/\.container \{[^}]*padding: \d+px (\d+)px/.exec(las("02-layout-meny.css"))[1]);
  const bredare = Number(/--spel-bredare: (\d+)px/.exec(las("64-spelyta.css"))[1]);
  assert.equal(bredare, luft, "det som .container har i sidled");
  const MENY = 264;
  for (const id of Object.keys(vf)) {
    const { worldSize: varld, viewFraction } = THEMES[id];
    for (let fonster = 821; fonster <= 1200; fonster++) {
      const forut = Math.min(fonster - MENY - luft, VANLIG_BREDD); // rutans bredd i 120aa054
      const yta = { w: fonster - MENY, h: 768, bredare };
      const zoom = fitZoom(yta, varld, viewFraction);
      assert.equal(zoom, forut / (varld.w * viewFraction), `${id} ${fonster}`);
      const f = clampFocus({ x: varld.w, y: 0 }, yta, varld, zoom);
      assert.ok(f.x + yta.w / zoom / 2 <= varld.w + 1e-9 && f.y - yta.h / zoom / 2 >= -1e-9, `${id} ${fonster}: aldrig utanför kartan`);
    }
    // En hög och smal yta: att täcka kartans höjd går före skalan.
    assert.equal(fitZoom({ w: 557, h: 2000, bredare }, varld, viewFraction), Math.max(2000 / varld.h, 517 / (varld.w * viewFraction)));
  }
});

test("mindre ytor är som förut", () => {
  for (const w of [350, 600, 840]) assert.equal(fitZoom({ w, h: 400 }, { w: 1536, h: 1024 }, 0.36), Math.max(w / 1536, 400 / 1024, w / (1536 * 0.36)));
  assert.ok(createCamera({ world: { w: 1536, h: 1024 }, viewFraction: 0.36 }));
});

test("scenen: kartan flyttas direkt när ytan byter storlek, och fingret pekar från figuren", () => {
  let andrad;
  const forr = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class { constructor(fn) { andrad = fn; } observe() {} disconnect() {} };
  try {
    const t = THEMES.skattjakten;
    const scen = createScrollScene({ world: createImageWorld(t), theme: t, avatarHtml: "", progressIcon: "", goal: 1 });
    const storlek = (w, h) => {
      Object.defineProperties(scen.stage, { clientWidth: { configurable: true, value: w }, clientHeight: { configurable: true, value: h } });
      scen.stage.getBoundingClientRect = () => ({ left: 264, top: 0, width: w, height: h });
    };
    const flytt = () => scen.stage.children[0].style.transform.match(/-?[\d.]+/g).map(Number);
    storlek(840, 476);
    scen.begin();
    assert.equal(scen.getAimOrigin(), null, "innan första bildrutan");
    const pos = { x: 300, y: 250 }; // nära kartans hörn: kameran når inte ända fram
    scen.frame(pos, 0);
    const zoom = flytt()[2];
    storlek(1656, 1080);
    andrad();
    const [tx, ty, nyZoom] = flytt();
    assert.equal(nyZoom, zoom);
    storlek(736, 768);
    scen.stage.style["--spel-bredare"] = " 40px"; // sätts av 64-spelyta.css medan ytan är fylld
    andrad();
    assert.ok(Math.abs(flytt()[2] - (zoom * 696) / 840) < 1e-9, "ett fönster på 1000 px: som i sidans ruta");
    storlek(1656, 1080);
    andrad();
    assert.equal(flytt()[2], zoom);
    assert.deepEqual([Math.round(tx), Math.round(ty)], [0, 0], "kartans hörn i ytans hörn, utan att vänta på nästa bildruta");
    const o = scen.getAimOrigin();
    assert.ok(Math.abs(o.x - (264 + tx + pos.x * zoom)) < 1e-6 && Math.abs(o.y - (ty + pos.y * zoom)) < 1e-6, JSON.stringify(o));
    scen.teardown();
  } finally {
    globalThis.ResizeObserver = forr;
  }
});
