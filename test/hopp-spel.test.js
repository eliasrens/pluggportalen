// ============================================================================
// Havshoppet (#968): hela spelet i Node – slingan, HTML-lagret och 3D-scenen med riktig
// three.js. Bara WebGL-renderaren är en attrapp. Kör: node --test test/hopp-spel.test.js
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { SAKERT_FLAK } from "../src/hopp/hopp-logik.js";
import { EFTER_RATT, FLYT_IN, HOPP, VISA_SVAR } from "../src/hopp/hopp-tider.js";
import { losning, startaSpel } from "../src/hopp/hopp-spel.js";
import { skapaTreScen } from "../src/hopp/hopp-scen-tre.js";
import { tabellFragor } from "../src/hopp/hopp-kallor.js";
import { seededRng } from "../src/mult/generator.js";

let T, rig, ritat, spel, mount, slutade, svarade;
before(async () => { T = await laddaThree(); });
beforeEach(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  ritat = { bilder: 0, slappt: 0 };
  slutade = [];
  svarade = [];
  mount = rig.doc.createElement("div");
  rig.doc.body.append(mount);
});
afterEach(() => { spel?.stada(); rig.stada(); });

const kalla3 = () => tabellFragor({ tabeller: [3] }, { rng: seededRng(7) });
function starta(o = {}) {
  spel = startaSpel({
    mount, kalla: kalla3(), uid: "elev1",
    skapaScen: (s) => skapaTreScen({ T, bilder: { ...bilder(), verktyg: null }, skapaRenderare: () => renderare(ritat), ...s }),
    paSvar: (s) => svarade.push(s.ratt), paSluta: (s) => slutade.push(s), ...o,
  });
  // Mini-domen räknar inga mått: ytan är 800 × 600 (aventyr-rig.js).
  return spel;
}
/** Kör tills läget är nått. @returns sekunder i speltid */
function till(lage, max = 400) {
  let n = 0;
  while (spel.lage() !== lage && n < max) { rig.ruta(); n++; }
  assert.equal(spel.lage(), lage);
  return (n * rig.steg) / 1000;
}
const rattI = () => spel.fraga().alternativ.findIndex((a) => a.ratt);
const knappar = () => mount.querySelectorAll(".hopp-block");
function svara(ratt) {
  till("val");
  const i = rattI();
  knappar()[ratt ? i : (i + 1) % knappar().length].click();
  assert.equal(spel.lage(), "hopp");
  rig.ruta(Math.ceil((HOPP * 1000) / rig.steg) + 1);
}
const text = (sel) => mount.querySelector(sel).textContent;

test("tio rätt i rad: räknaren, det säkra flaket, ön och nästa varv", () => {
  starta();
  for (let i = 1; i <= 10; i++) {
    svara(true);
    assert.match(text(".hopp-raknare"), new RegExp(`${i} av 10`));
    if (i === SAKERT_FLAK) assert.match(text(".hopp-besked"), /Säkert flak!.*börjar du om från 5/);
  }
  assert.match(text(".hopp-besked"), /Tio rätt!.*Sköldpaddslagunen väntar/);
  till("in");
  assert.match(text(".hopp-raknare"), /0 av 10/);
  assert.deepEqual([spel.spel.klarade, spel.spel.rekord, svarade.length], [1, 10, 10]);
});

test("från landning till nästa val: högst 1,5 s, också vid 10 bilder/s", () => {
  assert.ok(EFTER_RATT + FLYT_IN <= 1.5);
  for (const steg of [16, 40, 100]) {
    rig.steg = steg;
    starta();
    till("val");
    knappar()[rattI()].click();
    till("ratt");
    assert.ok(till("val") <= 1.5, `${steg} ms per bild`);
    spel.stada();
  }
});

test("plask före 5 → 0, plask efter 5 → 5, och lösningen visas i 2,5 s", () => {
  starta();
  svara(true);
  svara(false);
  assert.equal(spel.lage(), "fel");
  assert.match(text(".hopp-besked"), /Plask! .* = \d+.*om från 0 av 10/);
  assert.ok(mount.querySelector(".hopp-block.ratt") && mount.querySelector(".hopp-block.fel"));
  assert.match(text(".hopp-block.ratt"), /✓/);
  assert.ok(Math.abs(till("omstart") - VISA_SVAR) <= 0.1);
  till("val");
  assert.match(text(".hopp-raknare"), /0 av 10/);
  for (let i = 0; i < 6; i++) svara(true);
  svara(false);
  assert.match(text(".hopp-besked"), /säkra flaket: 5 av 10/);
  till("val");
  assert.match(text(".hopp-raknare"), /5 av 10/);
  assert.equal(spel.spel.rekord, 6);
});

test("det går bara att svara när frågan är framme, och inget är markerat från början", () => {
  starta();
  assert.equal(spel.lage(), "in");
  knappar()[rattI()].click();
  rig.tangent("1");
  rig.tangent("1", "keyup");
  assert.equal(spel.lage(), "in");
  till("val");
  assert.equal(mount.querySelectorAll(".vald").length, 0);
  rig.tangent(" ");
  rig.tangent(" ", "keyup");
  assert.equal(spel.lage(), "val", "mellanslag utan markering gör ingenting");
  rig.tangent("ArrowRight");
  assert.ok(knappar()[2].classList.contains("vald"));
  rig.tangent(" ");
  assert.equal(spel.lage(), "hopp");
  knappar()[0].click();
  rig.ruta(20);
  assert.equal(svarade.length, 1);
});

test("en tangent som hålls nere genom fem frågor ger högst ett svar", () => {
  for (const key of ["1", " ", "Enter"]) {
    svarade.length = 0;
    starta();
    till("val");
    rig.tangent("ArrowLeft");
    rig.tangent(key);
    for (let fraga = 0; fraga < 5; fraga++) {
      for (let i = 0; i < 160; i++) { rig.tangent(key); rig.ruta(); }
      if (fraga) { rig.tangent("ArrowLeft", "keyup"); rig.tangent("ArrowLeft"); } // markerat och klart att hoppa
    }
    assert.equal(svarade.length, 1, key);
    spel.stada();
  }
});

test("fel svar kommer tillbaka: nästa fråga dras före missad()", () => {
  const ordning = [];
  const k = kalla3();
  starta({ kalla: { next: () => { ordning.push("next"); return k.next(); }, missad: (f) => { ordning.push("missad"); k.missad(f); } } });
  svara(false);
  till("val");
  assert.deepEqual(ordning, ["next", "next", "missad"]);
});

test("långa svar: A–D på blocken, hela texten i rutorna, och båda går att klicka på", () => {
  const lang = "Ett svar som är för långt för ett block";
  const fraga = { text: "Vilket?", alternativ: [{ text: lang, ratt: true }, { text: "Kort", ratt: false }, { text: "Annat", ratt: false }] };
  starta({ kalla: { next: () => fraga, missad() {} } });
  assert.deepEqual([...knappar()].map((k) => k.textContent), ["A", "B", "C"]);
  const rutor = mount.querySelectorAll(".hopp-ruta");
  assert.deepEqual(rutor.map((r) => r.textContent), [`A${lang}`, "BKort", "CAnnat"]);
  till("val");
  rutor[0].click();
  rig.ruta(20);
  assert.deepEqual(svarade, [true]);
  assert.equal(losning(fraga), `Rätt svar: ${lang}`);
  assert.equal(losning(fraga, true), "Rätt svar: A");
  assert.equal(losning({ text: "3 × 7", alternativ: [], forklaring: "3 × 7 = 21" }), "3 × 7 = 21");
});

test("högst 25 ritanrop, som mest i plasket med allt framme", () => {
  starta();
  let mest = 0;
  const rakna = () => { let n = 0; ritat.scen.traverseVisible((o) => { if (o.isMesh) n++; }); mest = Math.max(mest, n); };
  for (const ratt of [true, true, true, true, true, false, true, false]) { svara(ratt); for (let i = 0; i < 90; i++) { rig.ruta(); rakna(); } }
  assert.ok(mest >= 8 && mest <= 25, `${mest}`);
});

/** Plattorna får mått som i webbläsaren: ungefär 0,62 × textstorleken per tecken. */
function matbaraPlattor() {
  const skapa = rig.doc.createElement;
  rig.doc.createElement = (t) => Object.defineProperty(skapa(t), "offsetWidth", {
    get() { return this.textContent.length * 0.62 * Math.max(28, parseFloat(this.parentNode?.parentNode?.style.fontSize) || 0) + 26; },
  });
}
const quiz = (...svar) => ({ text: "Vad?", alternativ: svar.map((text, i) => ({ text, ratt: i === 0 })) });

test("svar som skulle täcka varandra blir A–D fast de är korta, i vilken ordning de än står", () => {
  matbaraPlattor();
  for (const svar of [["Stockholm", "Göteborg", "Linköping", "Sundsvall"], ["Göteborg", "Oslo", "Stockholm", "Linköping"], ["Oslo", "Linköping", "Göteborg", "Kiruna"]]) {
    starta({ kalla: { next: () => quiz(...svar), missad() {} } });
    assert.deepEqual(knappar().map((k) => k.textContent), ["A", "B", "C", "D"], svar.join());
    assert.deepEqual(mount.querySelectorAll(".hopp-ruta").map((r) => r.textContent.slice(1)), svar);
    till("val");
    knappar()[1].click();
    till("fel");
    assert.match(text(".hopp-besked"), /Plask! Rätt svar: A/);
    spel.stada();
  }
  for (const svar of [["Ko", "Får", "Gris", "Häst"], ["21", "24", "100", "18"], ["Sant", "Falskt"]]) {
    starta({ kalla: { next: () => quiz(...svar), missad() {} } });
    assert.deepEqual(knappar().map((k) => k.textContent), svar);
    spel.stada();
  }
});

test("blir ytan smalare mitt i en fråga byter svaren till A–D, och markeringen är kvar", () => {
  matbaraPlattor();
  let andrad;
  globalThis.ResizeObserver = class { constructor(fn) { andrad = fn; } observe() {} disconnect() {} };
  try { starta({ kalla: { next: () => quiz("Norge", "Island", "Polen", "Kina"), missad() {} } }); } finally { delete globalThis.ResizeObserver; }
  till("val");
  rig.tangent("ArrowRight");
  assert.equal(mount.querySelector(".hopp-ruta"), null);
  mount.querySelector(".hopp").clientWidth = 358;
  andrad();
  assert.deepEqual(knappar().map((k) => k.textContent), ["A", "B", "C", "D"]);
  assert.ok(knappar()[2].classList.contains("vald"));
  rig.ruta(3);
  rig.tangent(" ");
  assert.equal(spel.lage(), "hopp");
});

test("ytan växer för en lång fråga och krymper igen för nästa", () => {
  const fragor = [quiz("Ja", "Nej"), quiz("Ja", "Nej"), quiz("Ja", "Nej")];
  let n = 0;
  starta({ kalla: { next: () => fragor[n++ % 3], missad() {} } });
  const stage = mount.querySelector(".hopp"), topp = mount.querySelector(".hopp-topp");
  topp.offsetHeight = 500;
  svara(true);
  till("val");
  assert.equal(stage.style.minHeight, "800px");
  topp.offsetHeight = 60;
  svara(true);
  till("val");
  assert.equal(stage.style.minHeight, "");
});

/** Sidan rullar som i webbläsaren: `topp` och `botten` är elementens plats på sidan, skärmen är 667 px hög. */
function rullbarSida(lagen) {
  const sida = rig.doc.body, flyttar = [];
  let y = 0;
  Object.defineProperty(sida, "scrollTop", { configurable: true, get: () => y, set(v) { y = v; flyttar.push(v); } });
  for (const [sel, [topp, botten]] of Object.entries(lagen)) {
    const e = mount.querySelector(sel);
    e.getBoundingClientRect = () => ({ top: topp - y, bottom: botten - y });
    e.scrollIntoView = () => {
      const { top, bottom } = e.getBoundingClientRect();
      if (top < 0) sida.scrollTop = y + top;
      else if (bottom > 667) sida.scrollTop = y + bottom - 667;
    };
  }
  return { sida, flyttar };
}

test("plask: sidan rullar till beskedet och tillbaka till nästa fråga, men inte om eleven själv har rullat", () => {
  starta();
  const { sida, flyttar } = rullbarSida({ ".hopp-besked": [840, 907], ".hopp-fraga": [130, 400] });
  svara(false);
  assert.equal(sida.scrollTop, 240);
  till("in");
  assert.equal(sida.scrollTop, 0);
  svara(false);
  sida.scrollTop = 200; // eleven rullar medan beskedet visas
  till("val");
  assert.equal(sida.scrollTop, 200);
  flyttar.length = 0;
  svara(true);
  till("val");
  assert.deepEqual(flyttar, [], "vanliga rätta svar flyttar inte sidan");
});

test("plask när beskedet redan syns: sidan ligger still", () => {
  starta();
  const { flyttar } = rullbarSida({ ".hopp-besked": [500, 567], ".hopp-fraga": [130, 200] });
  svara(false);
  till("val");
  assert.deepEqual(flyttar, []);
});

test("säkert flak: beskedet rullas fram, men aldrig så att frågan försvinner", () => {
  for (const [besked, fraga, start, slut] of [
    [[620, 686], [130, 400], 0, 19],    // hela beskedet får plats med frågan
    [[840, 907], [130, 400], 0, 130],   // får inte plats: frågan går före
    [[840, 907], [130, 400], 150, 150], // eleven har rullat förbi frågan
    [[500, 566], [130, 400], 0, 0],
  ]) {
    starta();
    for (let i = 1; i < SAKERT_FLAK; i++) svara(true);
    const { sida } = rullbarSida({ ".hopp-besked": besked, ".hopp-fraga": fraga });
    sida.scrollTop = start;
    svara(true);
    till("val");
    assert.match(text(".hopp-besked"), /Säkert flak!/);
    assert.equal(sida.scrollTop, slut);
    spel.stada();
  }
});

test("nivå Låg: dekoren försvinner och upplösningen sänks, blocken och figuren är kvar", () => {
  const m = new Map();
  rig.fonster.sessionStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const synliga = () => { rig.ruta(); let n = 0; ritat.scen.traverseVisible((o) => { if (o.isMesh) n++; }); return n; };
  starta();
  const mellan = [synliga(), ritat.faktor];
  spel.stada();
  m.set("pp:havshoppet:niva", "0");
  starta();
  assert.equal(synliga(), mellan[0] - 1);
  assert.ok(ritat.faktor < mellan[1]);
  assert.equal(knappar().length, 4);
});

test("inget nytt byggs under spelet, och stada släpper allt", () => {
  starta();
  const allt = () => {
    const s = new Set();
    ritat.scen.traverse((o) => { if (o.isMesh) for (const r of [o.geometry, o.material, o.material.map].filter(Boolean)) s.add(r); });
    return s;
  };
  const fore = allt();
  for (let i = 0; i < 12; i++) svara(true);
  svara(false);
  till("val");
  assert.deepEqual([...allt()].filter((r) => !fore.has(r)), []);
  const kvar = new Set(fore);
  for (const r of fore) r.addEventListener("dispose", () => kvar.delete(r));
  spel.stada();
  assert.equal(kvar.size, 0);
  assert.equal(ritat.slappt, 1);
  assert.equal(rig.vantandeRutor(), 0);
  assert.equal(rig.lyssnare(rig.fonster) + rig.lyssnare(rig.doc), 0);
  assert.equal(mount.children.length, 0);
});

test("Sluta: spelet städar och lämnar över läget. Lämnas sidan städar det sig självt", () => {
  starta();
  svara(true);
  mount.querySelector(".hopp-sluta").click();
  assert.deepEqual(slutade.map((s) => [s.ratt, s.langst]), [[1, 1]]);
  assert.equal(ritat.slappt, 1);
  starta();
  rig.doc.body.replaceChildren();
  rig.ruta(2);
  assert.equal(ritat.slappt, 2);
  assert.equal(slutade.length, 1);
});

test("rekordet sparas per elev och sjunker aldrig", () => {
  const m = new Map();
  rig.fonster.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  starta();
  svara(true);
  svara(true);
  svara(false);
  svara(true);
  assert.deepEqual([...m], [["pp:havshoppet:elev1:rekord", "2"]]);
  assert.match(text(".hopp-rekord"), /2/);
});

test("prefers-reduced-motion: blocken ligger still på sin plats direkt, och hoppet är lågt", () => {
  rig.fonster.matchMedia = () => ({ matches: true });
  starta();
  const lagen = () => JSON.stringify(spel.scen.rutor().map((r) => [r.x, r.y].map(Math.round)));
  rig.ruta(3);
  const fore = lagen();
  rig.ruta(40);
  assert.equal(lagen(), fore);
  till("val");
  knappar()[rattI()].click();
  let topp = 0;
  for (let i = 0; i < 14; i++) { rig.ruta(); topp = Math.max(topp, spel.scen.tre.figur.kropp.position.y); }
  assert.ok(topp > 0.3 && topp < 0.6, `${topp}`);
});

test("knapparna följer blocken, och hoppet landar mitt på det valda blocket", () => {
  starta();
  till("val");
  const i = rattI();
  const { tre: { figur }, bana: { block } } = spel.scen;
  knappar()[i].click();
  const vald = { x: 0 };
  while (spel.lage() === "hopp") { vald.x = figur.kropp.position.x; rig.ruta(); }
  // Efter landningen är blocket den nya mitten: figuren och plattformen står i (0, 0).
  assert.ok(Math.abs(figur.kropp.position.x) < 1e-6 && Math.abs(figur.kropp.position.z) < 1e-6);
  assert.ok(block.some((b) => b.iBruk && b.sjunker === null && Math.abs(b.x) < 1e-6 && Math.abs(b.z) < 1e-6));
  assert.ok(Math.abs(vald.x) > 1, "figuren var på väg dit");
});
