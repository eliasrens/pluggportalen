// ============================================================================
// Klassen → Elever (#999): Escape och Avbryt stänger frågan eller formuläret under raden, och
// fokus går tillbaka till det som öppnade det. Escape avbryter aldrig medan något sparas, och
// stänger inte elevens detaljer samtidigt. Ritas på riktigt i mini-DOM:en; sparningarna hålls.
// Körs med: node --test
// ============================================================================

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installeraHtml } from "./helpers/larare-html-dom.js";
import { klick, lugn, paSidan, tryck } from "./helpers/larare-ui-dom.js";

const js = (kod) => `data:text/javascript,${encodeURIComponent(kod)}`;
const { ui, doc } = await installeraHtml();
/** Varje sparning väntar tills testet släpper den. */
const sparat = globalThis.__sparat = [];
const DATA = js(`const spara = (vad) => (...a) => new Promise((klar, fel) => globalThis.__sparat.push({ vad, a, klar, fel }));
export const addCoins = spara("mynt"), upsertStudent = spara("namn"), setClassStudents = spara("klass"), deleteStudent = spara("bort");
export const getCoins = async () => 25, getStudentCredentials = async () => [];`);
register(js(`export async function resolve(spec, ctx, next) {
  if (spec === "./data.js" && /\\/src\\/teacher-[\\w-]+\\.js$/.test(ctx.parentURL)) return { shortCircuit: true, url: ${JSON.stringify(DATA)} };
  return next(spec, ctx);
}`));
globalThis.CSS = { escape: (s) => s };
const { renderElevTabell } = await import("../src/teacher-elever-tabell.js");

const VAL = ["Ge mynt", "Ändra namn och avatar", "Ta ur klassen", "Ta bort konto"];
let host, tabell;
const ett = (sel, rot = host) => rot.querySelector(sel);
const panel = () => ett('.et-elev[data-id="alva"]').querySelector(".et-panel");
const mer = () => ett('.et-elev[data-id="alva"]').querySelector(".et-meny-knapp");
function valj(text) {
  klick(mer());
  const val = ett('.et-elev[data-id="alva"]').querySelectorAll("[data-val]").find((b) => b.textContent.startsWith(text));
  assert.ok(val, `${text} saknas i menyn`);
  klick(val);
  assert.equal(panel().hidden, false, `${text} öppnades inte`);
  assert.ok(panel().contains(doc.activeElement), `${text}: fokus ska stå i rutan`);
}
/** Inte assert.equal: ett fel skulle skriva ut hela trädet. */
const fokusPa = (e, text = "fokus står fel") => assert.ok(doc.activeElement === e, text);
beforeEach(() => {
  sparat.length = 0;
  host = paSidan(ui.h("div", {}));
  tabell = renderElevTabell({}, {
    cls: { id: "4a", name: "4A", studentIds: ["alva", "bo"] }, admin: true, host,
    state: { students: [{ id: "alva", namn: "Alva", username: "alva" }, { id: "bo", namn: "Bo", username: "bo" }], classes: [] },
  });
});

describe("valen i menyn ⋯ på elevens rad", () => {
  for (const text of VAL) {
    it(`${text}: Escape stänger och fokus går till ⋯`, () => {
      valj(text);
      assert.equal(tryck("Escape").defaultPrevented, true);
      assert.equal(panel().hidden, true);
      fokusPa(mer());
    });
    it(`${text}: ${text.startsWith("Ta") ? "Avbryt" : "krysset"} stänger och fokus går till ⋯`, () => {
      valj(text);
      klick(panel().querySelector(text.startsWith("Ta") ? ".et-avbryt" : ".et-stang"));
      assert.equal(panel().hidden, true);
      fokusPa(mer());
    });
  }
  for (const [text, knapp] of [["Ta ur klassen", ".et-ja"], ["Ta bort konto", ".et-ja"], ["Ge mynt", ".gc-give"], ["Ändra namn och avatar", ".mm-save"]]) {
    it(`${text}: Escape gör inget medan det sparas`, async () => {
      valj(text);
      klick(panel().querySelector(knapp));
      klick(panel().querySelector(knapp)); // ett klick till sparar inte en gång till
      await lugn();
      assert.equal(sparat.length, 1);
      assert.ok(panel().contains(doc.activeElement), "fokus står kvar i rutan");
      assert.equal(tryck("Escape").defaultPrevented, true, "annars stängs elevens detaljer");
      assert.equal(panel().hidden, false);
      sparat[0].fel(new Error("Nätet är nere"));
      await lugn();
      assert.match(panel().textContent, /Nätet är nere/);
      if (knapp === ".et-ja") fokusPa(panel().querySelector(".et-avbryt"), "Enter igen ska inte försöka på nytt");
      tryck("Escape");
      assert.equal(panel().hidden, true, "efter felet går det att stänga");
    });
  }
  it("Avbryt avbryter inte heller medan det sparas", async () => {
    valj("Ta ur klassen");
    klick(panel().querySelector(".et-ja"));
    await lugn();
    klick(panel().querySelector(".et-avbryt"));
    assert.equal(panel().hidden, false);
  });
});

describe("Ge hela klassen mynt", () => {
  const knapp = () => ett('[data-klass="mynt"]'), ruta = () => ett(".et-klasspanel");
  it("Escape stänger frågan först och rutan sedan, och fokus går till knappen som öppnade", () => {
    klick(knapp());
    klick(ruta().querySelector(".gc-give"));
    assert.ok(ruta().querySelector(".et-bekrafta"));
    tryck("Escape");
    assert.ok(!ruta().querySelector(".et-bekrafta"));
    assert.equal(ruta().hidden, false, "bara frågan stängs");
    fokusPa(ruta().querySelector(".gc-give"));
    tryck("Escape");
    assert.equal(ruta().hidden, true);
    fokusPa(knapp());
    assert.equal(knapp().getAttribute("aria-expanded"), "false");
  });
  it("Avbryt: fokus går till Ge", () => {
    klick(knapp());
    klick(ruta().querySelector(".gc-give"));
    klick(ruta().querySelector(".et-avbryt"));
    fokusPa(ruta().querySelector(".gc-give"));
  });
  it("Escape gör inget medan mynten delas ut", async () => {
    klick(knapp());
    klick(ruta().querySelector(".gc-give"));
    klick(ruta().querySelector(".et-ja"));
    await lugn();
    tryck("Escape");
    assert.equal(ruta().hidden, false);
    assert.ok(ruta().querySelector(".et-bekrafta"));
    for (let i = 0; i < 2; i++) { sparat[i].klar(10); await lugn(); }
    assert.match(ruta().querySelector(".gc-flash").textContent, /2 elever fick 10/);
    fokusPa(ruta().querySelector(".gc-give"));
  });
});

describe("i elevens detaljer", () => {
  it("Escape stänger frågan men inte detaljerna; nästa Escape stänger dem", () => {
    const plats = ui.h("div", { hidden: true }), oppnade = ui.h("button", { type: "button" }, "⋯");
    const yta = ui.detaljyta({
      lista: ui.h("button", { type: "button", "data-lu-valj": "alva" }, "Alva"), sidnamn: "Elever",
      visa: () => ({ rubrik: "Alva", innehall: [oppnade, plats] }),
    });
    host.append(yta.el);
    yta.oppna("alva");
    const stang = () => { plats.replaceChildren(); plats.hidden = true; oppnade.focus(); };
    for (const val of ["ur", "bort", "mynt", "namn"]) {
      tabell.gorVal(tabell.elev("alva"), val, plats, stang);
      tryck("Escape");
      assert.equal(plats.hidden, true, val);
      assert.equal(yta.vald, "alva", `${val}: detaljerna står kvar`);
      fokusPa(oppnade);
    }
    tryck("Escape");
    assert.equal(yta.vald, null);
  });
});
