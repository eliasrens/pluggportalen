// ============================================================================
// Lärarsidans sökning (#998), fältet i menyn:
//   * eleverna: vad som läses och när (räknat), en annan klass först när man väljer den
//   * fältet: pilar, Enter, Esc, Tab, ny flik, osparat, det som läses upp
// Körs med: node --test
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { installera, klick, lugn } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

const { doc } = await installera();
const { elevkalla } = await import("../src/larare-ram/sok-elever.js");
const { sokfalt } = await import("../src/larare-ram/sok.js");
const motor = await import("../src/larare-ram/sok-traffar.js");

const klass = (id, ...ids) => ({ id, name: id.toUpperCase(), studentIds: ids });
const A = klass("4a", "alva", "bilal"), B = klass("4b", "cleo"), C = klass("5a", "dante", "ebba");

/** Elevkällan med räknade läsningar. finns = eleverna i databasen, projektion = de som står i klassens projektion. */
function rakna({ finns = ["alva", "bilal", "cleo", "dante", "ebba"], projektion = {}, trasig = false } = {}) {
  const logg = [], lagen = { trasig, nu: 1_000_000 };
  const namn = (id) => id[0].toUpperCase() + id.slice(1);
  const kalla = elevkalla({ nu: () => lagen.nu, hamta: {
    projektion: async (id) => {
      logg.push(`klass ${id}`);
      if (lagen.trasig) throw new Error("nätet är borta");
      return Object.fromEntries((projektion[id] || []).map((e) => [e, { namn: namn(e), username: `${id}-${e}` }]));
    },
    elever: async (ids) => {
      logg.push(...ids.map((id) => `elev ${id}`));
      return ids.filter((id) => finns.includes(id)).map((id) => ({ id, namn: namn(id), username: id }));
    },
  } });
  return { kalla, logg, lagen };
}

describe("läsningarna av elever", () => {
  it("en läsning för hela klassen, och ingen andra gången", async () => {
    const { kalla, logg } = rakna({ projektion: { "4a": ["alva", "bilal"] } });
    await Promise.all([kalla.las(A), kalla.las(A)]);
    await kalla.las(A);
    assert.deepEqual(logg, ["klass 4a"]);
    assert.deepEqual(kalla.ur([A]).map((e) => e.namn), ["Alva", "Bilal"]);
  });
  it("elever som saknas i projektionen läses var för sig, en gång", async () => {
    const { kalla, logg } = rakna({ projektion: { "4a": ["alva"] } });
    await kalla.las(A);
    await kalla.las(A);
    assert.deepEqual(logg, ["klass 4a", "elev bilal"]);
  });
  it("elever som sidan redan har läst läses inte", async () => {
    const { kalla, logg } = rakna();
    kalla.lar([{ id: "alva", namn: "Alva" }, { id: "bilal", namn: "Bilal" }]);
    assert.equal(kalla.klar(A), true);
    await kalla.las(A);
    assert.deepEqual(logg, []);
  });
  it("en borttagen elev läses inte om och om igen, men får ett nytt försök efter en minut", async () => {
    const { kalla, logg, lagen } = rakna({ finns: ["alva"], projektion: { "4a": ["alva"] } });
    await kalla.las(A);
    await kalla.las(A);
    assert.equal(logg.length, 2);
    lagen.nu += 60_001;
    await kalla.las(A);
    assert.equal(logg.length, 4);
  });
  it("ur() ger bara klassernas egna elever, även när fler är kända", () => {
    const { kalla } = rakna();
    kalla.lar(["alva", "cleo", "dante"].map((id) => ({ id, namn: id })));
    assert.deepEqual(kalla.ur([B]).map((e) => [e.id, e.klass.id]), [["cleo", "4b"]]);
  });
});

describe("fältet", () => {
  /** Fältet på en sida, med räknade läsningar och en logg över vart det gick. */
  function bygg({ admin = true, klasser = [A, B, C], vald = "4a", far = true, elever, ladda = async () => motor, ...o } = {}) {
    const r = rakna({ projektion: { "4a": ["alva", "bilal"], "4b": ["cleo"], "5a": ["dante", "ebba"] }, ...o });
    const gatt = [], fonster = [];
    const mitt = { admin, klasser, vald, elever };
    const sok = sokfalt({ kalla: r.kalla, ladda, lage: () => mitt, ga: (t) => { gatt.push(t.hash); return far; } });
    doc.body.replaceChildren(sok.el);
    window.open = (...a) => fonster.push(a);
    const falt = sok.el.querySelector(".lm-sokfalt"), panel = sok.el.querySelector(".lm-sokpanel");
    const handelse = (typ, x = {}, mal = falt) => { const e = new Handelse(typ, x); mal.dispatchEvent(e); return e; };
    return {
      ...r, mitt, sok, falt, panel, gatt, fonster,
      skriv: async (text) => { falt.value = text; handelse("input"); await lugn(); await lugn(); },
      tangent: (key, x) => handelse("keydown", { key, ...x }),
      handelse,
      val: () => panel.querySelectorAll(".lm-traff"),
      vald: () => panel.querySelector('[aria-selected="true"]'),
      text: () => panel.querySelectorAll(".lm-traff").map((e) => e.textContent),
      status: () => sok.el.querySelector('[role="status"]').textContent,
    };
  }

  it("inget läses när menyn visas eller fältet får fokus", async () => {
    const f = bygg();
    f.sok.fokus();
    f.handelse("focus");
    await lugn();
    assert.deepEqual(f.logg, []);
    assert.equal(f.panel.hidden, true);
  });
  it("när läraren skriver läses bara den valda klassen, en gång", async () => {
    const f = bygg();
    for (const t of ["b", "bi", "bil"]) await f.skriv(t);
    assert.deepEqual(f.logg, ["klass 4a"]);
    assert.equal(f.val()[0].getAttribute("href"), "#/larare/klassen/elever?klass=4a&elev=bilal");
    await f.skriv("cleo");
    await f.skriv("dante");
    assert.deepEqual(f.logg, ["klass 4a"], "elever i andra klasser hittas inte av sig själva");
    assert.ok(!f.text().some((t) => /Dante/.test(t)));
  });
  it("sidan har redan läst eleverna: ingen läsning alls", async () => {
    const f = bygg({ elever: [{ id: "alva", namn: "Alva" }, { id: "bilal", namn: "Bilal" }] });
    await f.skriv("alva");
    assert.deepEqual(f.logg, []);
    assert.match(f.text()[0], /Alva/);
  });
  it("en annan klass läses först när läraren väljer den, och bara den", async () => {
    const f = bygg();
    await f.skriv("dante");
    const annan = f.val().find((e) => /annan klass/.test(e.textContent));
    klick(annan);
    assert.deepEqual(f.text(), ["4B", "5A"]);
    assert.deepEqual(f.logg, ["klass 4a"], "att se klasserna läser inget");
    klick(f.val()[1]);
    await lugn(); await lugn();
    assert.deepEqual(f.logg, ["klass 4a", "klass 5a"]);
    assert.equal(f.vald().getAttribute("href"), "#/larare/klassen/elever?klass=5a&elev=dante");
  });
  it("en enda annan klass erbjuds direkt, och utan andra klasser finns inget att välja", async () => {
    const f = bygg({ klasser: [A, B], admin: false });
    await f.skriv("cleo");
    klick(f.val().find((e) => /eleverna i 4B/.test(e.textContent)));
    await lugn(); await lugn();
    assert.match(f.vald().textContent, /Cleo/);
    assert.deepEqual(f.logg, ["klass 4a", "klass 4b"]);
    const ensam = bygg({ klasser: [A], admin: false });
    await ensam.skriv("cleo");
    assert.ok(!ensam.text().some((t) => /klass…|eleverna i/.test(t)));
  });
  it("de sökta klasserna är alltid lärarens egna, även när klasslistan byts under en sökning", async () => {
    const f = bygg({ klasser: [A, B], admin: false });
    await f.skriv("cleo");
    klick(f.val().find((e) => /eleverna i 4B/.test(e.textContent)));
    await lugn(); await lugn();
    assert.match(f.text()[0], /^Cleo/);
    Object.assign(f.mitt, { klasser: [C], vald: "5a" });
    for (const t of ["cleo", "cle"]) {
      await f.skriv(t);
      assert.ok(!f.text().some((x) => /Cleo|4A|4B/.test(x)), f.text().join(" | "));
    }
  });
  it("sökningen går inte att ladda: beskedet ligger kvar när eleverna har lästs", async (t) => {
    t.mock.method(console, "error", () => {});
    let trasig = true;
    const f = bygg({ ladda: async () => { if (trasig) throw new Error("nätet är borta"); return motor; } });
    const las = f.kalla.las;
    f.kalla.las = async (k) => { await new Promise((r) => setTimeout(r, 20)); return las(k); };
    await f.skriv("schack");
    await new Promise((r) => setTimeout(r, 40));
    assert.deepEqual(f.logg, ["klass 4a"], "eleverna är lästa");
    assert.match(f.panel.querySelector(".lm-sokbesked").textContent, /kunde inte laddas/);
    assert.match(f.status(), /kunde inte laddas/);
    trasig = false;
    await f.skriv("schack ");
    assert.match(f.text()[0], /^Schack för klassen/, "nästa försök lyckas");
  });
  it("en läsning som går fel säger det och går att göra om, och funktionerna hittas ändå", async () => {
    const f = bygg({ trasig: true });
    const varna = console.warn;
    console.warn = () => {};
    try { await f.skriv("schack"); } finally { console.warn = varna; }
    assert.match(f.text()[0], /^Schack för klassen/);
    f.lagen.trasig = false;
    klick(f.val().find((e) => /Försök igen/.test(e.textContent)));
    await lugn(); await lugn();
    assert.ok(!f.text().some((t) => /Försök igen/.test(t)));
    assert.deepEqual(f.logg, ["klass 4a", "klass 4a"]);
  });

  it("pilarna flyttar, Enter går till träffen och tömmer fältet", async () => {
    const f = bygg();
    await f.skriv("schack");
    const forsta = f.vald();
    assert.equal(f.falt.getAttribute("aria-activedescendant"), forsta.getAttribute("id"));
    f.tangent("ArrowDown");
    assert.notEqual(f.vald(), forsta);
    assert.equal(f.falt.getAttribute("aria-activedescendant"), f.vald().getAttribute("id"));
    f.tangent("ArrowUp"); f.tangent("ArrowUp");
    assert.equal(f.vald(), f.val().at(-1), "runt till den sista");
    f.tangent("ArrowDown");
    const till = f.vald().getAttribute("href");
    f.tangent("Enter");
    assert.deepEqual(f.gatt, [till]);
    assert.equal(f.falt.value, "");
    assert.equal(f.falt.getAttribute("aria-expanded"), "false");
  });
  it("osparat på sidan: det skrivna ligger kvar", async () => {
    const f = bygg({ far: false });
    await f.skriv("schack");
    f.tangent("Enter");
    assert.equal(f.gatt.length, 1);
    assert.equal(f.falt.value, "schack");
    assert.equal(f.panel.hidden, true);
  });
  it("Enter innan träffarna har kommit väljer den första när den kommer", async () => {
    const f = bygg();
    f.falt.value = "alva";
    f.handelse("input");
    f.tangent("Enter");
    assert.deepEqual(f.gatt, []);
    await lugn(); await lugn();
    assert.deepEqual(f.gatt, ["#/larare/klassen/elever?klass=4a&elev=alva"]);
  });
  it("inget hittades: Enter läser ingen annan klass, först när läraren har valt den med pilarna", async () => {
    const f = bygg({ klasser: [A, B] });
    await f.skriv("cleo");
    assert.equal(f.vald(), null);
    f.tangent("Enter");
    await lugn();
    assert.deepEqual([f.logg, f.gatt], [["klass 4a"], []]);
    f.tangent("ArrowUp");
    f.tangent("Enter");
    await lugn(); await lugn();
    assert.deepEqual(f.logg, ["klass 4a", "klass 4b"]);
    assert.match(f.vald().textContent, /Cleo/);
  });
  it("Esc stänger listan, och först nästa Esc når mobilens låda", async () => {
    const f = bygg();
    let utanfor = 0;
    doc.body.addEventListener("keydown", (e) => { if (e.key === "Escape") utanfor++; });
    await f.skriv("schack");
    f.tangent("Escape");
    assert.deepEqual([f.panel.hidden, f.falt.value, utanfor], [true, "schack", 0]);
    f.tangent("Escape");
    assert.equal(utanfor, 1);
  });
  it("Esc i klasslistan går tillbaka till träffarna", async () => {
    const f = bygg();
    await f.skriv("schack");
    klick(f.val().find((e) => /annan klass/.test(e.textContent)));
    f.tangent("Escape");
    assert.equal(f.panel.hidden, false);
    assert.match(f.text()[0], /Schack/);
  });
  it("Tab lämnar fältet: listan stängs, och träffarna är inga egna tabbstopp", async () => {
    const f = bygg();
    await f.skriv("schack");
    assert.ok(f.val().every((e) => e.getAttribute("tabindex") === "-1"));
    assert.equal(f.tangent("Tab").defaultPrevented, false);
    f.handelse("focusout", { relatedTarget: doc.body });
    assert.equal(f.panel.hidden, true);
  });
  it("träffarna är länkar: Ctrl+klick och Ctrl+Enter öppnar en ny flik och låter sidan vara", async () => {
    const f = bygg();
    await f.skriv("schack");
    const e = f.vald();
    assert.equal(e.tagName, "A");
    for (const x of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) assert.equal(f.handelse("click", x, e).defaultPrevented, false);
    f.tangent("Enter", { ctrlKey: true });
    assert.deepEqual(f.fonster[0].slice(0, 2), [e.getAttribute("href"), "_blank"]);
    assert.deepEqual(f.gatt, []);
    assert.equal(f.handelse("click", {}, e).defaultPrevented, true);
    assert.equal(f.gatt.length, 1);
  });
  it("skärmläsaren får veta vad fältet är, hur många träffar det finns och när det inte finns någon", async () => {
    const f = bygg();
    assert.equal(f.falt.getAttribute("role"), "combobox");
    assert.equal(f.falt.getAttribute("aria-controls"), f.panel.querySelector('[role="listbox"]').getAttribute("id"));
    await f.skriv("fokusläge");
    assert.equal(f.falt.getAttribute("aria-expanded"), "true");
    assert.match(f.status(), /^\d+ träff(ar)?$/);
    assert.ok(f.val().every((e) => e.getAttribute("role") === "option" && e.getAttribute("id")));
    await f.skriv("xyzzy");
    assert.match(f.status(), /Inget hittades för "xyzzy"/);
  });
  it("det skrivna läggs in som text", async () => {
    const f = bygg();
    await f.skriv("<img src=x>");
    assert.equal(f.panel.querySelectorAll("img").length, 0);
  });
});
