// ============================================================================
// Lärarsidan (#999): en lärare loggar ut och nästa loggar in i samma flik, utan omladdning.
// Klassen, klasslistan, rutorna och det som modulerna minns ska vara borta.
// Ren Node: node --test test/larare-kontobyte.test.js
// ============================================================================

import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bytKonto, installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

installeraFirebaseStubbe();
const lager = new Map();
globalThis.localStorage = { getItem: (k) => lager.get(k) ?? null, setItem: (k, v) => void lager.set(k, String(v)), removeItem: (k) => void lager.delete(k) };
const rutor = [];
globalThis.document = { querySelectorAll: (v) => (rutor.vad = v, rutor.map((r) => ({ remove: () => rutor.splice(rutor.indexOf(r), 1) }))) };
installeraWebbStubbe();
const { signOutCurrent } = await import("../src/auth.js");
const { OVERLAMNING, gallandeKlass, readSavedClass, saveClass, valjKonto } = await import("../src/teacher-classes-store.js");
await import("../src/teacher-role.js"); // säger vilket konto som gäller
await import("../src/larare-ram/kontobyte.js");
const { attRattaCache } = await import("../src/prov/prov-raknare.js");

const ANNA = { uid: "anna" }, BO = { uid: "bo", role: "arskurs" };
const KLASSER = [{ id: "4a", name: "4A", order: 1 }, { id: "4b", name: "4B", order: 2 }];
const loggaIn = bytKonto;
await bytKonto(null); // uppstarten är inget byte

describe("nästa lärare i samma flik", () => {
  beforeEach(async () => { signOutCurrent(); lager.clear(); await loggaIn(ANNA); });

  it("börjar inte i den förras klass, och den förra får tillbaka sin", async () => {
    saveClass("4b");
    signOutCurrent();
    assert.equal(readSavedClass(), null);
    await loggaIn(BO);
    assert.equal(readSavedClass(), null);
    assert.equal(gallandeKlass(KLASSER).id, "4a", "den första, inte 4B");
    saveClass("4a");
    signOutCurrent();
    await loggaIn(ANNA);
    assert.equal(readSavedClass(), "4b");
  });
  it("byter kontot utan utloggning (en annan flik) gäller samma sak", async () => {
    saveClass("4b");
    await bytKonto(BO);
    assert.equal(readSavedClass(), null);
  });
  it("lösenord och besked som var på väg till nästa sida försvinner", async () => {
    OVERLAMNING.creds.set("4b", [{ username: "4b01", password: "x" }]);
    OVERLAMNING.flashes.set("4b", "Klassen är skapad");
    valjKonto("anna"); // samma konto: de ligger kvar
    assert.equal(OVERLAMNING.creds.size, 1);
    signOutCurrent();
    assert.deepEqual([OVERLAMNING.creds.size, OVERLAMNING.flashes.size], [0, 0]);
  });
  it("rutor ovanpå sidan stängs, och det som är läst om proven glöms", async () => {
    rutor.push("Byt lösenord för Alva", "Inloggningskort");
    attRattaCache.lofte = Promise.resolve([]);
    signOutCurrent();
    assert.equal(rutor.length, 0);
    for (const v of ["body > [role=dialog]", "body > .uv-ruta", "body > .cx-modal-overlay"]) assert.ok(rutor.vad.includes(v));
    assert.equal(attRattaCache.lofte, null);
  });
});

it("moduler som minns något om elever, klasser eller formulär glömmer det vid ett kontobyte", () => {
  const MINNS = {
    "teacher-accounts.js": "nyss", "teacher-plugga.js": "lastArea", "hitta-ratt/larare/lhr-redigera.js": "flash",
    "prov/larare/provl-redigera.js": "flash", "fraga/larare/page-larare-fraga.js": "nastaMeddelande",
    "matchdagen/larare/md-anpassningar-panel.js": "nyssSparat", "schack/larare/schack-larare.js": "datorCache",
    "brakresan/larare/matris.js": "filter", "brakresan/larare/klass.js": "period", "live/teacher-live-aktiva.js": "finishTried",
  };
  for (const [fil, namn] of Object.entries(MINNS)) {
    const kod = readFileSync(new URL(`../src/${fil}`, import.meta.url), "utf8");
    assert.match(kod, new RegExp(`^onAuthChange\\(\\(\\) => .*\\b${namn}\\b`, "m"), fil);
  }
});
