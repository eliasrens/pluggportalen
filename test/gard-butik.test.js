// Shoppen (#1027): gömd gård säljer allt som förut, utom frön, odlingsbäddar, lador och ladornas utseenden.
// Med gården påslagen: gard-butik-pa.test.js. Kör: node --test test/gard-butik.test.js
import { register } from "node:module";
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { GARD } from "./helpers/gard-lage.js";
import { El } from "./helpers/prov-mini-dom.js";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";
import { VarldEl } from "./helpers/varld-rigg.js";

const FRON = ["crop_carrot", "crop_clover", "crop_berries", "crop_pumpkin", "crop_lettuce"];
const UPPGRADERINGAR = ["odling-2", "odling-3", "lada-2", "lada-3"], LADOR = ["lada-bla", "lada-godis", "lada-rymd"];
const BARA_GARDEN = [...FRON, ...UPPGRADERINGAR, ...LADOR];
const HIT = /(?<!träd)gården|laggård|hagen|\bladan\b|\blada\b|odla|odling|skörd|baksida|frön/i;

// Sidomenyn är utbytt: den startar en klocka som aldrig stannar.
const UI = new URL("../src/ui.js", import.meta.url).href;
const MENY = `export * from ${JSON.stringify(new URL("ui-grund.js", UI).href)}; export const renderTopbar = async () => {};`;

let rigg, doc, app, katalog;
before(async () => {
  rigg = await skapaRumRigg();
  register(`data:text/javascript,${encodeURIComponent(`export const load = (url, ctx, next) => (url === ${JSON.stringify(UI)}
    ? { shortCircuit: true, format: "module", source: ${JSON.stringify(MENY)} } : next(url, ctx));`)}`);
  doc = Object.assign(new El(null, "document"), { createElement: (t) => new VarldEl(doc, t), activeElement: null });
  doc.body = new VarldEl(doc, "body");
  doc.documentElement = new VarldEl(doc, "html");
  doc.body.innerHTML = `<main id="app"></main>`;
  doc.getElementById = (id) => doc.body.querySelector(`#${id}`);
  globalThis.document = doc;
  app = doc.getElementById("app");
  rigg.satt("alva", { coins: 99999, ownedItems: [], ownedCounts: {} });
  await rigg.loggaIn("alva");
  localStorage.setItem("pluggportalen.session", JSON.stringify({ studentId: "alva", namn: "Alva", username: "alva" }));
  katalog = await import("../src/shop-items.js");
});

/** Går igenom varje flik och underflik. → { id: "flik/underflik" } för allt som visas, och all text */
async function shoppen() {
  const { pageElevShop } = await import("../src/pages-shop.js");
  await pageElevShop();
  const ut = {}, texter = {};
  const las = (var_) => {
    const namn = app.querySelectorAll(".shop-namn").map((e) => e.textContent);
    for (const n of namn) (ut[n] ??= []).push(var_);
    texter[var_] = app.textContent;
  };
  for (const flik of app.querySelectorAll(".shop-tab").map((t) => t.dataset.cat).filter((id) => id !== "klasscentrum")) {
    app.querySelector(`.shop-tab[data-cat="${flik}"]`).click();
    const under = app.querySelectorAll(".shop-subtab").map((t) => t.dataset.sub);
    if (!under.length) las(flik);
    for (const u of under) {
      app.querySelector(`.shop-subtab[data-sub="${u}"]`).click();
      las(`${flik}/${u}`);
    }
  }
  return { ut, texter };
}

test("allt som är till salu: samma varor, på samma ställe, utom det som bara används på gården", async () => {
  const { ut, texter } = await shoppen();
  // Katalogen är facit: varje vara som inte är säsong, lottas ut eller är gömd syns exakt en gång.
  const vantat = katalog.SHOP_ITEMS.filter((v) => !v.mysteryOnly && !v.collection && !v.hatchSpecies && (GARD || !BARA_GARDEN.includes(v.id))).map((v) => v.name);
  assert.deepEqual(Object.keys(ut).sort(), [...new Set(vantat)].sort());
  for (const [namn, stallen] of Object.entries(ut)) assert.equal(stallen.length, vantat.filter((n) => n === namn).length, `${namn}: ${stallen}`);
  for (const id of ["buske", "blomrabatt", "trad", "cykel", "parkering", "damm", "gunga", "fontan", "bil", "sportbil", "monstertruck"]) {
    assert.deepEqual(ut[katalog.getItem(id).name], ["baksidan/tradgard"], id);
  }
  for (const id of ["animal_horse", "animal_cow", "animal_pig"]) assert.deepEqual(ut[katalog.getItem(id).name], ["baksidan/bondgardsdjur"], id);
  assert.deepEqual([...new Set(Object.values(ut).flat())].filter((s) => s.startsWith("baksidan/")),
    GARD ? ["baksidan/odling", "baksidan/bondgardsdjur", "baksidan/tradgard", "baksidan/uppgraderingar", "baksidan/lada"] : ["baksidan/bondgardsdjur", "baksidan/tradgard"]);
  const traffar = Object.entries(texter).filter(([, t]) => HIT.test(t)).map(([s]) => s);
  if (GARD) assert.ok(traffar.length > 0);
  else assert.deepEqual(traffar, [], "ingen text om gården");
});

test("en sparad flik som är gömd nu öppnar den första i stället", async () => {
  localStorage.setItem("pp:shop:aktivFlik", "baksidan");
  localStorage.setItem("pp:shop:baksidanFlik", "odling");
  const { pageElevShop } = await import("../src/pages-shop.js");
  await pageElevShop();
  assert.equal(app.querySelector(".shop-subtab.active").dataset.sub, GARD ? "odling" : "bondgardsdjur");
  assert.equal(app.querySelector(".shop-tab.active").dataset.cat, "baksidan");
});

test("säsongernas flikar och lotterierna har inget av det som göms", async () => {
  const { SAMLINGAR } = await import("../src/butik-samlingar.js");
  for (const s of SAMLINGAR) for (const { items } of s.sektioner()) for (const v of items) assert.ok(!v.seed && !v.farmUpgrade && !v.barnSkin, v.id);
  const { MYSTERY_ITEMS } = await import("../src/mystery-items.js");
  for (const v of MYSTERY_ITEMS) assert.ok(!BARA_GARDEN.includes(v.id), v.id);
  assert.deepEqual(katalog.SHOP_ITEMS.filter((v) => v.seed || v.farmUpgrade || v.barnSkin).map((v) => v.id).sort(), [...BARA_GARDEN].sort(), "listan över det som göms är hel");
});

test("köptexterna för det som säljs", async () => {
  const { kopMeddelande } = await import("../src/pages-shop-kopt.js");
  const alla = katalog.SHOP_ITEMS.filter((v) => !v.mysteryOnly && !BARA_GARDEN.includes(v.id)).map((v) => kopMeddelande(v, { appleCount: 1 }));
  assert.equal(alla.some((t) => HIT.test(t)), GARD);
  assert.match(kopMeddelande(katalog.getItem("animal_horse"), {}), GARD ? /i Mitt rum\. I laggården kan du/ : /Du hittar den i Mitt rum\.$/);
});
