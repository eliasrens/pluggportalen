// Trädgårdssaker som står på gården (#1027). Gömd gård: de är lediga i framsidans låda, och inget skrivs förrän eleven ställer ut dem.
// Med gården påslagen: gard-tradgard-pa.test.js. Kör: node --test test/gard-tradgard.test.js
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { GARD } from "./helpers/gard-lage.js";
import { El, Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";
import { VarldEl } from "./helpers/varld-rigg.js";

let rigg, data, mountTradgard, doc;
before(async () => {
  rigg = await skapaRumRigg();
  doc = Object.assign(new El(null, "document"), { createElement: (t) => new VarldEl(doc, t), activeElement: null, getElementById: () => null });
  doc.body = new VarldEl(doc, "body");
  globalThis.document = doc;
  data = await import("../src/data.js");
  ({ mountTradgard } = await import("../src/varld-tradgard.js"));
  await rigg.loggaIn("alva");
});

const PLATSER = {
  trad: { x: 20, y: 78 }, "trad#2": { x: 18, y: 62, scen: "gard" }, gunga: { x: 46, y: 64, scen: "gard", flip: true },
  bil: { x: 1, y: 99, scen: "gard" }, buske: { x: 33, y: 70 },
};
const ELEV = { ownedItems: ["trad", "gunga", "bil", "buske", "crop_carrot"], ownedCounts: { trad: 3, crop_carrot: 2 }, garden: { placements: PLATSER } };

/** Framsidan som pages-varld.js bygger den. */
async function oppna(sd = structuredClone(ELEV)) {
  rigg.satt("alva", sd);
  data.clearStudentDataCache();
  rigg.lista.length = 0;
  const ute = doc.createElement("div"), tray = doc.createElement("div"), hint = doc.createElement("p"), stage = doc.createElement("div"), lager = doc.createElement("div");
  ute.setAttribute("data-niva", "hus");
  stage.innerHTML = `<div class="varld-ui"><div class="varld-ui-topp"></div></div>`;
  doc.body.replaceChildren(ute, tray, hint, stage, lager);
  mountTradgard({ uteLager: ute, tray, trayHint: hint, sd, gard: GARD ? { stage, lager } : null });
  return {
    ute, stage, hint,
    lada: () => tray.querySelectorAll("[data-place]").map((b) => b.textContent.trim().replace(/\s+/g, " ")),
    ta: (id) => tray.querySelector(`[data-place="${id}"]`).click(),
    framme: () => ute.querySelectorAll(".garden-item").map((e) => e.dataset.key),
    nyckel: (n) => ute.querySelectorAll(".garden-item").find((e) => e.dataset.key === n),
    sparat: async () => { await new Promise((r) => setTimeout(r, 350)); return rigg.las("alva").garden.placements; },
  };
}

test("lådan på framsidan: sakerna på gården är lediga när den är gömd", async () => {
  const s = await oppna();
  assert.deepEqual(s.framme().sort(), ["buske", "trad"]);
  assert.deepEqual(s.lada(), GARD ? ["Träd"] : ["Träd (2)", "Gungställning", "Bil"]);
  assert.equal(!!s.stage.querySelector("#gard-verktyg-btn"), GARD, "gårdens knapp Verktyg");
  assert.match(s.hint.textContent, /i trädgården\.$/);
});

test("rör eleven inget är garden identisk, och inget skrivs", async () => {
  await (await oppna()).sparat();
  assert.deepEqual(rigg.las("alva"), ELEV);
  assert.deepEqual(rigg.lista, []);
});

test("gömd: det eleven ställer ut flyttar från gården till framsidan, och resten står kvar", { skip: GARD }, async () => {
  const s = await oppna();
  s.ta("trad"); // det lediga trädet först: det på gården står kvar
  let p = await s.sparat();
  assert.deepEqual([p["trad#2"], p["trad#3"]?.scen], [PLATSER["trad#2"], undefined]);
  s.ta("trad");
  s.ta("gunga");
  p = await s.sparat();
  assert.deepEqual(Object.keys(p).sort(), ["bil", "buske", "gunga", "trad", "trad#2", "trad#3"], "inga nya exemplar");
  for (const n of ["trad#2", "trad#3", "gunga"]) assert.deepEqual(Object.keys(p[n]), ["x", "y"], `${n} står på framsidan`);
  assert.deepEqual([p.trad, p.buske, p.bil.scen], [PLATSER.trad, PLATSER.buske, "gard"]);
  assert.deepEqual(s.lada(), ["Bil"]);
  const igen = await oppna(rigg.las("alva"));
  assert.deepEqual(igen.framme().sort(), ["buske", "gunga", "trad", "trad#2", "trad#3"], "efter omladdning");
  igen.nyckel("gunga").querySelector("[data-remove]").click();
  assert.deepEqual(igen.lada(), ["Gungställning", "Bil"], "och den går att plocka upp igen");
});

test("gömd: en sak som dras på framsidan ändrar inte det som står på gården", { skip: GARD }, async () => {
  const s = await oppna(), buske = s.nyckel("buske");
  Object.assign(buske, { setPointerCapture() {}, offsetHeight: 800 });
  buske.parentNode.getBoundingClientRect = () => ({ left: 0, top: 0, width: 8000, height: 8000 });
  for (const [typ, x] of [["pointerdown", 2640], ["pointermove", 4000], ["pointerup", 4000]]) buske.dispatchEvent(new Handelse(typ, { clientX: x, clientY: 5600, pointerId: 1 }));
  const p = await s.sparat();
  assert.equal(p.buske.x, 50);
  assert.deepEqual([p.gunga, p["trad#2"], p.bil], [PLATSER.gunga, PLATSER["trad#2"], PLATSER.bil]);
});
