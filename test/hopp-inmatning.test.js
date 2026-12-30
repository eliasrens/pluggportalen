// Havshoppet (#968): tangenterna (src/hopp/hopp-inmatning.js).
// Ren Node: node --test test/hopp-inmatning.test.js
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { El, Handelse } from "./helpers/prov-mini-dom.js";
import { flyttaMarkering, lyssnaTangenter } from "../src/hopp/hopp-inmatning.js";

let forr, fonster, gjort, oppen, sluta;
beforeEach(() => {
  forr = globalThis.window;
  fonster = globalThis.window = new El(null, "window");
  gjort = [];
  oppen = true;
  sluta = lyssnaTangenter({
    oppen: () => oppen,
    flytta: (s) => gjort.push(s < 0 ? "v" : "h"),
    hoppa: () => gjort.push("hopp"),
    valj: (i) => gjort.push(i),
  });
});
afterEach(() => { sluta(); globalThis.window = forr; });

const skicka = (typ, key, o = {}) => {
  const e = new Handelse(typ, { key, code: key, ...o });
  (o.target || fonster).dispatchEvent(e);
  return e;
};
const tryck = (key, o) => { const e = skicka("keydown", key, o); skicka("keyup", key, o); return e; };
const knapp = (attr) => {
  const k = new El(null, "button");
  if (attr) k.setAttribute(attr, "0");
  fonster.append(k);
  return k;
};

test("alla tangenter i uppdraget §4", () => {
  for (const k of ["ArrowLeft", "a", "A", "ArrowRight", "d", " ", "Enter", "ArrowUp", "1", "4"]) tryck(k);
  assert.deepEqual(gjort, ["v", "v", "v", "h", "h", "hopp", "hopp", "hopp", 0, 3]);
});

test("markeringen: från ingen till mittblocket åt det hållet, sedan ett steg i taget utan att gå runt", () => {
  assert.deepEqual([4, 3, 2].map((n) => [flyttaMarkering(null, -1, n), flyttaMarkering(null, 1, n)]), [[1, 2], [0, 2], [0, 1]]);
  assert.equal(flyttaMarkering(0, -1, 4), 0);
  assert.equal(flyttaMarkering(3, 1, 4), 3);
  assert.equal(flyttaMarkering(1, 1, 4), 2);
});

test("en hållen tangent räknas en gång, med och utan repeat från webbläsaren", () => {
  for (const repeat of [true, false]) {
    skicka("keydown", " ");
    for (let i = 0; i < 20; i++) skicka("keydown", " ", { repeat });
    skicka("keyup", " ");
  }
  assert.deepEqual(gjort, ["hopp", "hopp"]);
});

test("ett tryck medan det är låst sparas inte: tangenten måste släppas och tryckas igen", () => {
  oppen = false;
  skicka("keydown", "2");
  oppen = true;
  skicka("keydown", "2");
  assert.deepEqual(gjort, []);
  skicka("keyup", "2");
  skicka("keydown", "2");
  assert.deepEqual(gjort, [1]);
});

test("tangenten hölls när fönstret tappade fokus: upprepningarna räknas inte när det kommer tillbaka", () => {
  skicka("keydown", "Enter");
  fonster.dispatchEvent(new Handelse("blur"));
  skicka("keydown", "Enter", { repeat: true });
  assert.deepEqual(gjort, ["hopp"]);
});

test("spelets tangenter skrollar inte sidan, Esc och kortkommandon rörs inte", () => {
  for (const k of [" ", "ArrowUp", "ArrowLeft", "ArrowRight"]) assert.equal(tryck(k).defaultPrevented, true, k);
  oppen = false;
  assert.equal(tryck(" ").defaultPrevented, true, "också när det är låst");
  oppen = true;
  gjort.length = 0;
  for (const [k, o] of [["Escape"], ["Tab"], ["ArrowDown"], ["1", { ctrlKey: true }], ["d", { metaKey: true }], ["ArrowLeft", { altKey: true }]])
    assert.equal(tryck(k, o).defaultPrevented, false, k);
  assert.deepEqual(gjort, []);
});

test("mellanslag på Sluta gäller den knappen, på en svarsknapp det markerade blocket (en gång)", () => {
  assert.equal(tryck(" ", { target: knapp() }).defaultPrevented, false);
  assert.deepEqual(gjort, []);
  tryck("ArrowRight", { target: knapp() });
  assert.deepEqual(gjort, ["h"]);
  const svar = knapp("data-svar");
  skicka("keydown", " ", { target: svar });
  assert.equal(skicka("keyup", " ", { target: svar }).defaultPrevented, true, "släppet klickar inte");
  assert.deepEqual(gjort, ["h", "hopp"]);
});
