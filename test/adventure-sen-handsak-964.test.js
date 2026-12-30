// ============================================================================
// Säsongssaken i handen laddas sent (#964): starten väntar bara när den måste.
// Filen kör i en egen process, så säsongskatalogen är oladdad tills sista testet.
// ============================================================================

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { THEMES } from "../src/adventure/themes/index.js";
import { testTheme } from "../src/adventure/themes/test-tema.js";
import { getItem } from "../src/shop-items.js";
import { vantaPaHandsak } from "../src/adventure/sen-handsak.js";

const { gruvan, skattjakten, spokjakten } = THEMES;
const aldrig = () => new Promise(() => {});
const paus = () => new Promise((r) => setImmediate(r));

let rig, mount, anrop, varna;
beforeEach(async () => {
  rig = await skapaRigg();
  mount = document.createElement("div");
  document.body.replaceChildren(mount);
  anrop = [];
  varna = console.warn;
});
afterEach(() => { console.warn = varna; rig.stada(); });

/** Katalogen är den riktiga om inget annat sägs; teckningen är alltid en attrapp här. */
const starta = (avatarItems, { theme = gruvan, ...o } = {}) =>
  vantaPaHandsak({ theme, avatarItems, mount, konst: async () => { anrop.push("konst"); }, ...o });

test("ingen väntan: inget okänt, en vanlig handsak, eller ett tema utan verktyg", () => {
  assert.equal(getItem("jul-paket"), null, "säsongskatalogen är inte laddad");
  const katalog = () => assert.fail("katalogen ska inte laddas");
  for (const plagg of [[], ["keps", "cape"], ["keps", "svard"], ["jul-tomteluva", "svard"]]) assert.equal(starta(plagg, { katalog }), null, plagg.join());
  for (const theme of [skattjakten, spokjakten, testTheme]) assert.equal(starta(["jul-paket"], { theme, katalog }), null, theme.id);
  assert.equal(mount.children.length, 0, "ingen laddtext");
});

test("säsongssak i handen: laddtexten syns tills den sena teckningen är klar", async () => {
  for (const id of ["jul-paket", "jul-polkagrisstav", "hw-haxstav", "hw-godispase"]) {
    let klar, svar = null;
    const vantan = starta(["keps", id], { konst: () => new Promise((los) => { klar = los; }) });
    vantan.then((v) => { svar = v; });
    assert.equal(mount.children[0].getAttribute("role"), "status");
    assert.match(mount.children[0].textContent, /^Laddar /);
    while (!klar) await paus();
    await paus();
    assert.equal(svar, null, "väntar på teckningen");
    klar();
    assert.equal(await vantan, true, id);
  }
});

test("annan säsongssak, eller en sak som inte finns längre: bara katalogen, aldrig teckningen", async () => {
  for (const plagg of [["jul-tomteluva"], ["hw-haxhatt", "keps"], ["jul-borttagen"], ["borttagen"]]) assert.equal(await starta(plagg), true, plagg.join());
  assert.deepEqual(anrop, []);
});

test("laddas det aldrig startar spelet ändå, högst 3 s för katalog och teckning tillsammans", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const paket = [{ id: "jul-paket", slot: "hand" }];
  const segKatalog = () => new Promise((los) => setTimeout(() => los(paket), 2000));
  for (const o of [{ katalog: aldrig }, { konst: aldrig }, { katalog: segKatalog, konst: aldrig }]) {
    let svar = null;
    starta(["jul-paket"], { katalog: async () => paket, ...o }).then((v) => { svar = v; });
    for (const ms of [2000, 999]) { await paus(); t.mock.timers.tick(ms); }
    await paus();
    assert.equal(svar, null);
    t.mock.timers.tick(1);
    await paus();
    assert.equal(svar, true);
  }
});

test("laddningen misslyckas: spelet startar direkt", async () => {
  const varningar = [];
  console.warn = (...a) => varningar.push(a);
  const fel = async () => { throw new Error("nätet"); };
  assert.equal(await starta(["jul-paket"], { katalog: fel }), true);
  assert.equal(await starta(["jul-paket"], { konst: fel }), true);
  assert.equal(varningar.length, 2);
});

test("lämnar eleven sidan under väntan startar inget", async () => {
  let klar;
  const vantan = starta(["jul-paket"], { konst: () => new Promise((los) => { klar = los; }) });
  while (!klar) await paus();
  document.body.replaceChildren();
  klar();
  assert.equal(await vantan, false);
});

test("med den riktiga teckningen: saken ritas i figuren, och nästa start väntar inte", async () => {
  const { avatarMarkup } = await import("../src/avatars.js");
  const { loadCollectionArt } = await import("../src/art-items.js");
  assert.equal(await starta(["keps", "jul-paket"], { konst: loadCollectionArt }), true);
  const html = avatarMarkup("fox", ["keps", "jul-paket"]);
  assert.match(html, /af-hand/);
  assert.doesNotMatch(html, /af-kostym-vantar/);
  assert.equal(starta(["keps", "jul-paket"]), null);
});
