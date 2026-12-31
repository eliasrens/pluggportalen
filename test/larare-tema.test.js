// ============================================================================
// Mörkt eller ljust i profilmenyn (#999), i mini-DOM:en med Firebase som stubbe:
// valet syns direkt på allt som är lärarsidans, sparas, och rör inte det som ligger
// utanför. Kontrasten i båda lägena: larare-ui-tokens.test.js.
// Ren Node: node --test test/larare-tema.test.js
// ============================================================================

import { it } from "node:test";
import assert from "node:assert/strict";
import { installera, klick, lage, tryck } from "./helpers/larare-ui-dom.js";

const { ui, doc } = await installera();
const { profil } = await import("../src/larare-ram/profil.js");
const { h } = ui;

it("Ljust byter läge på allt som visas, bocken flyttar, menyn står kvar och valet sparas", () => {
  let loggadeUt = 0;
  const p = profil({ hjalp: { hash: "#/larare/hjalp", label: "Hjälp och guide" }, tema: ui.lasTema(), bytTema: ui.bytTema, loggaUt: () => loggadeUt++ });
  const ram = h("div", { class: "larare-ui" }, p.el), sida = h("div", { class: "teacher-page larare-ui uv-sida" }), projektor = h("div", { class: "teacher-dark larare-projektor" });
  doc.body.replaceChildren(ram, sida, projektor);
  doc.querySelectorAll ||= (v) => doc.body.querySelectorAll(v);
  const knapp = p.el.querySelector(".lm-profilknapp"), lista = p.el.querySelector(".lm-profilmeny");
  const lagen = [...p.el.querySelectorAll(".lm-lage")], bockar = () => lagen.map((l) => l.getAttribute("aria-checked"));

  klick(knapp);
  assert.equal(lista.hidden, false);
  assert.deepEqual(lagen.map((l) => l.textContent.trim()), ["Mörkt", "Ljust"]);
  assert.deepEqual(bockar(), ["true", "false"], "mörkt är standard");
  assert.equal(lage.doc.activeElement, lagen[0]);
  tryck("ArrowDown");
  assert.equal(lage.doc.activeElement, lagen[1]);

  klick(lagen[1]);
  assert.deepEqual(bockar(), ["false", "true"]);
  assert.equal(lista.hidden, false, "menyn står kvar");
  assert.equal(ui.lasTema(), "ljus");
  assert.deepEqual([ram, sida, projektor].map((e) => e.getAttribute("data-tema")), ["ljus", "ljus", null]);

  klick(lagen[0]);
  assert.equal(ui.lasTema(), "mork");
  assert.deepEqual([ram, sida, projektor].map((e) => e.getAttribute("data-tema")), ["mork", "mork", null]);
  tryck("Escape");
  assert.equal(lista.hidden, true);
  assert.equal(loggadeUt, 0);
});

it("fel från servern står på svenska när nätet är borta", async () => {
  const { errText } = await import("../src/teacher-shared.js");
  assert.match(errText({ code: "unavailable", message: "Failed to get document because the client is offline." }), /^Servern gick inte att nå\./);
  assert.equal(errText(new Error("Det finns redan en klass.")), "Det finns redan en klass.");
});
