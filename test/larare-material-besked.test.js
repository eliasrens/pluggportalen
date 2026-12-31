// ============================================================================
// Material och Admin (#997): beskeden och fokus efter att något har sparats.
//   * Hitta rätt!: är kartan sparad men går inte att läsa om sägs båda sakerna, var för sig.
//   * Knappen man tryckte på försvinner ofta när vyn ritas om. Då står fokus på beskedet
//     eller på samma knapp i den nya raden, aldrig på body.
//   * Filrutorna går att nå med Tab.
// Ren Node: node --test test/larare-material-besked.test.js
// ============================================================================

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { readFileSync } from "node:fs";
import { installeraHtml } from "./helpers/larare-html-dom.js";
import { klick, lugn, paSidan } from "./helpers/larare-ui-dom.js";
import { Handelse } from "./helpers/prov-mini-dom.js";

// Kartans data och kartan själv byts ut: globalThis.__lhr svarar i stället för servern.
const NAMN = ["hamtaKatalog", "hamtaOfficielltPack", "hamtaPack", "hamtaPackIndex", "laddaOmraden", "raderaPack", "sattTopplista", "sparaBild", "sparaPack"];
const DATA = NAMN.map((n) => `export const ${n} = (...a) => globalThis.__lhr.${n}(...a);`).join("\n");
const KARTVAL = "export const skapaKartval = () => ({ synka() {}, valjFraga() {}, destroy() {} });";
register(`data:text/javascript,${encodeURIComponent(`
const BYT = ${JSON.stringify({ "lhr-data.js": DATA, "lhr-kartval.js": KARTVAL })};
export async function load(url, ctx, next) {
  const kod = BYT[url.split("/").pop()];
  return kod ? { shortCircuit: true, format: "module", source: kod } : next(url, ctx);
}`)}`);

const { ui, doc } = await installeraHtml();
const { auth } = await import("../src/firebase-config.js");
const { renderRedigera } = await import("../src/hitta-ratt/larare/lhr-redigera.js");
const { ritaFragor } = await import("../src/hitta-ratt/larare/lhr-fragor.js");
const { renderCreateClass } = await import("../src/teacher-classes-create.js");

const skicka = (el, typ) => el.dispatchEvent(new Handelse(typ));
const ID = "e-k3f9q0z1m2xa";
const pack = () => ({
  id: ID, title: "Gästrikland runt", description: "", ikon: "🗺️", geo: "sverige-lan", type: "point", startvy: "auto", classIds: [], ownerUid: auth.currentUser.uid, version: 1,
  items: [{ id: "gavle", name: "Gävle", prompt: "", lat: 60.6749, lon: 17.1413 }],
});

describe("Hitta rätt!: Spara", () => {
  let lasningar, sparade;
  /** `las` svarar på varje läsning efter den första. */
  async function sparaKartan(las) {
    lasningar = 0;
    sparade = [];
    globalThis.__lhr = {
      hamtaPack: async () => (lasningar++ ? las() : pack()),
      sparaPack: async (ind) => { sparade.push(ind); return { id: ID }; },
    };
    const host = paSidan(ui.h("div", {}));
    await renderRedigera({ go() {} }, host, { id: ID });
    host.querySelector('[data-act="spara"]').focus();
    skicka(host.querySelector("form"), "submit");
    await lugn();
    await lugn();
    return host;
  }
  it("går kartan inte att läsa om står det att den är sparad, och felet för sig", async () => {
    const host = await sparaKartan(() => { throw Object.assign(new Error("unavailable"), { code: "unavailable" }); });
    assert.equal(sparade.length, 1);
    assert.equal(lasningar, 2);
    assert.match(host.querySelector(".lhr-msg").textContent, /Sparat! Ingen klass ser området ännu\./);
    assert.match(host.querySelector(".lu-fel").textContent, /^Kartan är sparad, men den gick inte att läsa om just nu\. Kontrollera nätet/);
    assert.doesNotMatch(host.textContent, /unavailable/, "felkoden visas inte");
    assert.equal(doc.activeElement, host.querySelector(".lhr-msg"));
  });
  it("nästa läsfel säger inget om att kartan är sparad", async () => {
    await sparaKartan(() => { throw Object.assign(new Error("unavailable"), { code: "unavailable" }); });
    const host = paSidan(ui.h("div", {}));
    await renderRedigera({ go() {} }, host, { id: ID });
    assert.equal(host.querySelector(".lhr-msg"), null);
    assert.match(host.querySelector(".lu-fel").textContent, /^Kartan gick inte att läsa just nu\. Kontrollera nätet/);
  });
  it("går allt bra står fokus på beskedet i det nya formuläret", async () => {
    const host = await sparaKartan(pack);
    assert.match(host.querySelector(".lhr-msg").textContent, /Sparat!/);
    assert.equal(host.querySelector(".lu-fel"), null);
    assert.equal(doc.activeElement, host.querySelector(".lhr-msg"));
  });
});

describe("fokus när knappen man tryckte på har ritats om", () => {
  beforeEach(() => { globalThis.__lhr = {}; });
  it("bilden till en fråga: samma frågas bildknapp", () => {
    const bild = { fil: "gavle.webp", kalla: "commons" };
    const st = { f: { id: ID, type: "point", items: [{ name: "Gävle", bild: { ...bild } }, { name: "Falun", bild: { ...bild } }] } };
    const host = paSidan(ui.h("div", {}));
    ritaFragor(host, st);
    const bort = host.querySelectorAll('[data-act="bild-bort"]')[1];
    bort.focus();
    klick(bort);
    assert.equal(st.f.items[1].bild, undefined);
    assert.equal(doc.activeElement.getAttribute("data-act"), "bild-sok");
    assert.equal(doc.activeElement.closest(".lhr-fraga").getAttribute("data-i"), "1");
  });
  it("Skapa klass: beskedet ovanför tabellen med elevkonton", async () => {
    const host = paSidan(ui.h("div", {}));
    const store = { classes: [], state: { students: [] }, flashes: new Map(), creds: new Map(), addClass() {}, select() {}, notify() {} };
    renderCreateClass({ go() {} }, store, host);
    host.querySelector("#new-name").value = "6A";
    host.querySelector("#new-count").value = "2";
    host.querySelector('button[type="submit"]').focus();
    skicka(host.querySelector("form"), "submit");
    await lugn();
    assert.match(doc.activeElement.textContent, /Klassen "6A" är skapad/);
  });
});

describe("filrutorna går att nå med Tab", () => {
  it("ingen filruta på sidorna är dold med hidden", () => {
    for (const f of ["teacher-wizard-steg3.js", "teacher-content-merge.js", "hitta-ratt/larare/lhr-bilder.js"]) {
      const rutor = readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").match(/<input type="file"[^>]*>/g);
      assert.ok(rutor?.length, f);
      for (const r of rutor) assert.doesNotMatch(r, /\bhidden\b/, f);
    }
  });
});
