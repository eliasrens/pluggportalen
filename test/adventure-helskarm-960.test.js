// ============================================================================
// Helskärmen och omspelet i Gruvan (#960): den riktiga sidan (src/adventure/index.js) med de
// riktiga frågerutorna, belöningen och omspelet, mot Firestore i minnet (preview/mat-925).
// Webbläsarens helskärm är en attrapp som, precis som på riktigt, släpper elementet när det
// lämnar sidan. 3D-scenen är den riktiga med en renderare som bara räknar.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const FB = new URL("../preview/", import.meta.url).href;
const KROK = `
export async function resolve(spec, ctx, next) {
  const m = /firebasejs\\/[\\d.]+\\/firebase-(app|auth|firestore|functions)\\.js$/.exec(spec);
  if (m) return next("${FB}mat-925/fb-" + m[1] + ".js", ctx);
  if (spec === "./seed.js" && ctx.parentURL?.includes("/mat-925/")) return next("${FB}aventyr-3d/seed.js", ctx);
  return next(spec, ctx);
}`;

let rig, T, gruvan, skattjakten, pageElevAventyr, skapaHelskarmsram, skapaTreScen, fake;
let visad = null; // elementet i helskärm
let ritat, scen;
const orig = {};

before(async () => {
  T = await laddaThree();
  // Sidomenyns bevakningar (live, klasslås …) tickar för alltid: de får inte hålla testet vid liv.
  for (const n of ["setInterval", "setTimeout"]) {
    const vanlig = globalThis[n];
    globalThis[n] = (fn, ms, ...a) => { const t = vanlig(fn, ms, ...a); if (n === "setInterval" || ms > 1000) t.unref(); return t; };
  }
  // ui.js hämtar #app en gång, när den laddas: sidan ritas rakt i body.
  const P = new Proxy(function () {}, { get: (_, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => "" : P), apply: () => P, construct: () => P, set: () => true });
  globalThis.document = new Proxy({}, {
    get: (_, k) => (k === "getElementById" ? (id) => (id === "app" ? { replaceChildren: (...n) => rig.doc.body.replaceChildren(...n) } : P) : P[k]),
    set: () => true,
  });
  const forst = globalThis.window = new Proxy({}, { get: (t, k) => (k in t ? t[k] : P[k]) }); // fångar __fakeFs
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
  const skapa = rig.doc.createElement;
  rig.doc.createElement = (t) => Object.assign(skapa(t), {
    requestFullscreen() { visad = this; return byt(); },
  });
  rig.doc.fullscreenEnabled = true;
  rig.doc.documentElement = { requestFullscreen() {} };
  rig.doc.exitFullscreen = () => { visad = null; return byt(); };
  Object.defineProperty(rig.doc, "fullscreenElement", { get: () => (visad?.isConnected ? visad : null) });
  ({ pageElevAventyr } = await import("../src/adventure/index.js"));
  ({ skapaHelskarmsram } = await import("../src/adventure/helskarmsram.js"));
  ({ skapaTreScen } = await import("../src/adventure/tre/scen-tre.js"));
  const { THEMES } = await import("../src/adventure/themes/index.js");
  ({ gruvan, skattjakten } = THEMES);
  fake = forst.__fakeFs;
});
const byt = async () => { rig.doc.dispatchEvent(new Handelse("fullscreenchange")); };

beforeEach(() => {
  ritat = { bilder: 0, slappt: 0 };
  scen = [];
  // Alla kristaller och målet står vid starten: banan går att klara utan att gå.
  for (const t of [gruvan, skattjakten]) {
    orig[t.id] = Object.getOwnPropertyDescriptors(t);
    const start = t.startAt, n = t.stationsAt.length;
    Object.defineProperty(t, "stationsAt", { configurable: true, value: Array.from({ length: n }, () => start) });
    Object.defineProperty(t, "goalAt", { configurable: true, value: start });
  }
  Object.defineProperty(gruvan, "tre", {
    configurable: true,
    value: async () => ({
      laddaScen: async () => (o) => {
        const s = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare(ritat), ...o });
        scen.push(s);
        return s;
      },
    }),
  });
});
afterEach(() => {
  rig.fonster.dispatchEvent(new Handelse("hashchange"));
  for (const t of [gruvan, skattjakten]) Object.defineProperties(t, orig[t.id]);
  rig.doc.body.replaceChildren();
  visad = null;
});

const $ = (sel) => rig.doc.body.querySelector(sel);
async function vantaTills(fn) {
  for (let i = 0; i < 400 && !fn(); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(fn(), String(fn));
}
async function oppna(tema, { tvinga2d = false } = {}) {
  rig.fonster.location = { search: tvinga2d ? "?2d=1" : "", hash: `#/elev/aventyr?subj=so&area=vikingar&tema=${tema}` };
  await pageElevAventyr();
  await vantaTills(() => $("#adv-go"));
}
const ram = () => $(".adv-ram");
const knapp = () => $(".adv-helskarm");
const antal = () => $(".adv-count").textContent;
/** Spelets lyssnare: allt på window, och helskärm och frågerutor på document (sidomenyn har egna där). */
const lyssnare = () => rig.lyssnare(rig.fonster) + ["fullscreenchange", "webkitfullscreenchange", "keydown"].reduce((s, t) => s + (rig.doc._ls[t]?.length || 0), 0);
const starta = () => { $("#adv-go").click(); rig.ruta(3); };
const klick = (el) => el.dispatchEvent(new Handelse("click", { detail: 0 }));
/** Öppna frågan och svara i den riktiga rutan. Ger elementet som rutan låg i. */
async function svara(ratt = true) {
  rig.tangent("e");
  const ruta = $(".adv-q-overlay"), host = ruta.parentNode;
  const { SEED } = await import("../preview/aventyr-3d/seed.js");
  const q = SEED["subjects/so/areas/vikingar"].quiz.find((f) => ruta.textContent.includes(f.question));
  klick(ruta.querySelectorAll(".quiz-opt").find((b) => (b.textContent === q.options[q.answerIndex]) === ratt));
  klick(ruta.querySelectorAll("button").at(-1));
  await new Promise((r) => setImmediate(r));
  rig.ruta(2);
  return host;
}
async function tillResultatet() {
  while (Number(antal()) < 10 && $(".adv-goal")?.hidden !== false) {
    const fore = antal();
    await svara();
    assert.notEqual(antal(), fore);
  }
  rig.tangent("e");
  await vantaTills(() => $("#again"));
}

test("utan stöd för helskärm: ramen finns men ingen knapp och inga lyssnare", () => {
  rig.doc.fullscreenEnabled = false;
  try {
    const fore = lyssnare();
    const plats = rig.doc.createElement("div");
    const r = skapaHelskarmsram(plats);
    assert.deepEqual(plats.children, [r.el]);
    assert.deepEqual(r.el.children, [r.mount]);
    assert.equal(lyssnare(), fore);
  } finally {
    rig.doc.fullscreenEnabled = true;
  }
});

test("knappen finns från startskärmen, även när Gruvan startar på vanliga kartan, och slår av och på", async () => {
  for (const tvinga2d of [false, true]) {
    await oppna("gruvan", { tvinga2d });
    assert.equal(knapp().getAttribute("aria-label"), "Helskärm");
    starta();
    assert.equal(!!$(".adv-tre"), !tvinga2d);
    knapp().focus();
    knapp().click();
    assert.equal(visad, ram());
    assert.ok(ram().classList.contains("adv-helskarm-pa"));
    assert.equal(knapp().getAttribute("aria-label"), "Lämna helskärm");
    assert.equal(rig.doc.activeElement, null, "knappen behåller inte fokus");
    rig.tangent(" ");
    assert.ok($(".adv-q-overlay"), "mellanslag går till kristallen");
    assert.equal(visad, ram());
    klick($("#adv-q-close"));
    await new Promise((r) => setImmediate(r));
    knapp().click();
    assert.equal(visad, null);
    assert.ok(!ram().classList.contains("adv-helskarm-pa"));
    rig.fonster.dispatchEvent(new Handelse("hashchange"));
  }
});

test("mellanslag och Enter på knappen når inte spelet, men E gör det", async () => {
  await oppna("gruvan");
  for (const [key, stoppas] of [[" ", true], ["Enter", true], ["e", false]]) {
    const e = new Handelse("keydown", { key });
    knapp().dispatchEvent(e);
    assert.equal(!!e._stopp, stoppas, key);
  }
});

test("Esc med en öppen fråga lämnar bara helskärmen, utan helskärm når Esc frågan", async () => {
  await oppna("gruvan");
  starta();
  knapp().click();
  rig.tangent("e");
  const esc = () => { const e = new Handelse("keydown", { key: "Escape" }); rig.fonster.dispatchEvent(e); return e; };
  assert.ok(esc()._stopp);
  assert.equal(visad, null);
  assert.ok($(".adv-q-overlay"), "frågan är kvar");
  assert.ok(!esc()._stopp);
  klick($("#adv-q-close"));
  await new Promise((r) => setImmediate(r));
});

test("helskärmen rymmer frågan, bytestexten och resultatet och överlever 3D → 2D och två omspel", async () => {
  await oppna("gruvan");
  knapp().click();
  const el = ram();
  const fore = lyssnare();
  const spelar = () => { assert.equal(visad, el); assert.equal(ram(), el); assert.equal(rig.doc.fullscreenElement, el); };

  starta();
  assert.equal(await svara(), el, "frågerutan ligger i ramen");
  $(".adv-tre-duk").dispatchEvent(new Handelse("webglcontextlost"));
  assert.ok($(".adv-scroll"));
  assert.ok(el.contains($(".adv-byt-rad")));
  assert.equal(antal(), "1");
  spelar();
  const mynt = () => fake.store.get("studentData/elev1").coins;
  const spelade = () => fake.store.get("studentData/elev1").progress?.vikingar?.["aventyr:gruvan"]?.plays || 0;
  const forstaMynt = mynt();
  await tillResultatet();
  assert.ok(el.contains($(".result-card")));
  assert.ok(el.contains(rig.doc.body.querySelector(".confetti-layer")), "konfettin syns i helskärm");
  assert.ok(mynt() > forstaMynt);
  spelar();

  for (let omspel = 1; omspel <= 2; omspel++) {
    const klara = spelade();
    $("#again").click();
    assert.equal($("#again"), null, "resultatet är borta direkt: inget dubbeltryck");
    await vantaTills(() => $("#adv-go"));
    spelar();
    assert.equal(ritat.slappt, omspel, "den gamla 3D-scenen är städad");
    assert.equal(rig.vantandeRutor(), 0, "ingen gammal loop");
    assert.equal(lyssnare(), fore, `omspel ${omspel}: lika många lyssnare`);
    starta();
    assert.ok($(".adv-tre"), "3D igen: bytet gällde bara den rundan");
    assert.equal(scen.length, omspel + 1);
    assert.equal(antal(), "0");
    assert.equal(rig.vantandeRutor(), 1);
    await tillResultatet();
    assert.equal(spelade(), klara + 1, "sparas en gång");
    spelar();
  }

  $("#again").click();
  await vantaTills(() => $("#adv-go"));
  starta();
  rig.fonster.dispatchEvent(new Handelse("hashchange"));
  assert.equal(visad, null, "att lämna äventyret lämnar helskärmen");
  assert.deepEqual([lyssnare(), rig.vantandeRutor()], [0, 0]);
  assert.equal(ritat.slappt, 4);
});

test("lämnar eleven sidan medan omspelet laddas startar ingenting", async () => {
  await oppna("gruvan", { tvinga2d: true });
  starta();
  await tillResultatet();
  $("#again").click();
  rig.fonster.dispatchEvent(new Handelse("hashchange"));
  rig.doc.body.replaceChildren();
  await new Promise((r) => setTimeout(r, 100));
  assert.deepEqual([lyssnare(), rig.vantandeRutor()], [0, 0]);
});

test("Skattjakten är orörd: ingen ram eller knapp, frågan i body, och omspelet öppnar sidan igen", async () => {
  await oppna("skattjakten");
  assert.equal(ram(), null);
  assert.equal(knapp(), null);
  const fore = lyssnare();
  for (let i = 0; i < 2; i++) {
    const sida = $("#game-body");
    starta();
    assert.equal(await svara(), rig.doc.body);
    await tillResultatet();
    $("#again").click();
    await vantaTills(() => $("#adv-go"));
    assert.notEqual($("#game-body"), sida, "ny sida");
    assert.equal(lyssnare(), fore);
    assert.equal(rig.vantandeRutor(), 0);
  }
});
