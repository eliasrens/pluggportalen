// ============================================================================
// Tidsgränsen i laddaFigurBilder (#973): svarar nätet aldrig får spelet ändå en figur i tid.
// Laddningarna byts ut och Image är en attrapp, så varje väntan kan hänga för sig.
// ============================================================================

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { laddaFigurBilder } from "../src/tre/figur-bild.js";

const GRANS = 150;
const VERKTYG = '<svg viewBox="0 0 100 100"><path d="M0 0"/></svg>';
const aldrig = () => new Promise(() => {});
const paus = (ms) => new Promise((r) => setTimeout(r, ms));
const bakModul = { avatarBakMarkup: (id, plagg) => `<b>BAK ${plagg}</b>`, avatarBakSvg: () => "<svg >BAK</svg>" };

let rig, forrImage, hanger, vantande, ohanterade;
const ohanterad = (err) => ohanterade.push(err);
beforeEach(async () => {
  rig = await skapaRigg();
  hanger = () => false; // (svg) => ska bilden aldrig bli klar?
  vantande = [];
  ohanterade = [];
  process.on("unhandledRejection", ohanterad);
  forrImage = globalThis.Image;
  globalThis.Image = class {
    set src(url) {
      this.svg = decodeURIComponent(url.slice(url.indexOf(",") + 1));
      if (hanger(this.svg)) vantande.push(this); else queueMicrotask(() => this.onload());
    }
  };
  // Canvasen minns vad som ritats på den.
  const skapa = rig.doc.createElement;
  rig.doc.createElement = (t) => {
    const el = skapa(t);
    if (t !== "canvas") return el;
    el.ritat = [];
    const g = {
      clearRect() { el.ritat = []; }, drawImage(img) { el.ritat.push(img.svg); },
      getImageData: () => ({ data: new Uint8Array(4 * 98).fill(255) }),
      beginPath() {}, ellipse() {}, fill() { el.ritat.push("silhuett"); },
    };
    return Object.assign(el, { getContext: () => g });
  };
});
afterEach(() => {
  process.off("unhandledRejection", ohanterad);
  globalThis.Image = forrImage;
  rig.stada();
});

const ladda = (o) => laddaFigurBilder({
  avatarId: "fox", avatarItems: ["keps"], laddaBak: async () => bakModul, figurkonst: async () => {}, samlingskonst: async () => {}, ...o,
});
/** Vad canvasen visar: silhuett, bak, fram eller verktyg. */
const visar = (duk) => {
  assert.equal(duk.ritat.length, 1, "canvasen är färdigritad");
  const [s] = duk.ritat;
  if (s === "silhuett") return s;
  return s.includes("BAK") ? "bak" : s.includes("-10 -10 120 120") ? "verktyg" : "fram";
};
const sidor = (b) => [visar(b.fram), visar(b.bak)];
async function iTid(o) {
  const start = performance.now();
  const b = await ladda({ gransMs: GRANS, ...o });
  const tid = performance.now() - start;
  assert.ok(tid < GRANS + 100, `klar efter ${tid} ms`);
  return b;
}

test("varje laddning som hänger: figuren kommer ändå i tid", async () => {
  assert.deepEqual(sidor(await iTid({ laddaBak: aldrig })), ["fram", "fram"], "baksidan saknas: framsidan på båda");
  assert.deepEqual(sidor(await iTid({ figurkonst: aldrig })), ["fram", "bak"]);
  assert.deepEqual(sidor(await iTid({ samlingskonst: aldrig })), ["fram", "bak"]);
  assert.deepEqual(sidor(await iTid({ laddaBak: aldrig, figurkonst: aldrig, samlingskonst: aldrig })), ["fram", "fram"]);
});

test("ritningen hänger: den andra sidan, annars en silhuett", async () => {
  hanger = (s) => s.includes("BAK");
  assert.deepEqual(sidor(await iTid()), ["fram", "fram"]);
  hanger = (s) => !s.includes("BAK");
  assert.deepEqual(sidor(await iTid()), ["bak", "bak"]);
  hanger = () => true;
  assert.deepEqual(sidor(await iTid()), ["silhuett", "silhuett"]);
});

test("gränsen gäller sammanlagt: både laddningen och ritningen hänger", async () => {
  hanger = () => true;
  assert.deepEqual(sidor(await iTid({ laddaBak: aldrig, samlingskonst: aldrig })), ["silhuett", "silhuett"]);
});

test("med verktyg och handsak: hinner inte verktyget eller den tomma handen syns saken hela tiden", async () => {
  const o = { verktyg: VERKTYG, avatarItems: ["keps", "svard"] };
  const hel = await iTid(o);
  assert.deepEqual([...sidor(hel), visar(hel.verktyg), ...sidor(hel.handsak)], ["fram", "bak", "verktyg", "fram", "bak"]);
  const saken = hel.handsak.fram.ritat[0];
  assert.notEqual(saken, hel.fram.ritat[0]);
  for (const h of [(s) => s.includes("-10 -10 120 120"), (s) => s === hel.fram.ritat[0] || s === hel.bak.ritat[0]]) {
    hanger = h;
    const b = await iTid(o);
    assert.deepEqual([b.fram.ritat[0], b.verktyg, b.handsak], [saken, null, null]);
  }
});

test("det som kommer för sent ändrar inte bilderna, och fel därefter tas om hand", async () => {
  const varna = console.warn;
  console.warn = () => {};
  try {
    hanger = (s) => s.includes("BAK");
    let fel;
    const b = await iTid({ samlingskonst: () => new Promise((_, nej) => { fel = nej; }) });
    const fore = [b.fram, b.bak, [...b.fram.ritat]];
    assert.ok(vantande.length);
    hanger = () => false;
    vantande.forEach((img, i) => (i % 2 ? img.onerror() : img.onload()));
    fel(new Error("nätet"));
    await paus(20);
    assert.deepEqual([b.fram, b.bak, b.fram.ritat], fore);
    assert.deepEqual(ohanterade, []);
    // En laddning som går fel inom gränsen räknas som saknad.
    assert.deepEqual(sidor(await iTid({ laddaBak: () => Promise.reject(new Error("nätet")) })), ["fram", "fram"]);
  } finally { console.warn = varna; }
});

test("normal laddning: klockorna stoppas. Utan gräns: ingen klocka, väntar så länge som behövs, och fel går vidare", async () => {
  const { setTimeout: satt, clearTimeout: rensa } = globalThis;
  const igang = new Set();
  let antal = 0;
  globalThis.setTimeout = (...a) => { const id = satt(...a); antal++; igang.add(id); return id; };
  globalThis.clearTimeout = (id) => { igang.delete(id); rensa(id); };
  try {
    assert.deepEqual(sidor(await ladda({ gransMs: 60000 })), ["fram", "bak"]);
    assert.ok(antal > 0);
    assert.equal(igang.size, 0);
    antal = 0;
    assert.deepEqual(sidor(await ladda()), ["fram", "bak"]);
    assert.equal(antal, 0);
  } finally { Object.assign(globalThis, { setTimeout: satt, clearTimeout: rensa }); }

  let slapp, klar = false;
  const vantar = ladda({ laddaBak: () => new Promise((r) => { slapp = r; }) }).then((b) => { klar = true; return b; });
  await paus(GRANS);
  assert.equal(klar, false);
  slapp(bakModul);
  assert.deepEqual(sidor(await vantar), ["fram", "bak"]);
  await assert.rejects(ladda({ laddaBak: () => Promise.reject(new Error("nätet")) }), /nätet/);
});
