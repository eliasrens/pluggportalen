// ============================================================================
// Havshoppet (#970): valet mellan 3D och 2D, och att spelet startar fast en fil aldrig
// svarar (src/hopp/hopp-ladda.js). Kör: node --test test/hopp-ladda.test.js
// ============================================================================

import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { T, mount, rig, spel, starta, svara, text, vidVarjeTest } from "./helpers/hopp-rig.js";
import { bilder, renderare } from "./helpers/tre-rig.js";
import { laddaScener } from "../src/hopp/hopp-ladda.js";
import { skapaTreScen } from "../src/hopp/hopp-scen-tre.js";
import { laddaFigurBilder } from "../src/tre/figur-bild.js";

vidVarjeTest();

const aldrig = () => new Promise(() => {});
const riktig = { skapaTreScen: (o) => skapaTreScen({ ...o, skapaRenderare: () => renderare({}) }) };
const ladda = (o = {}) => laddaScener({}, { webgl: () => true, three: async () => T, treScen: async () => riktig, figurBilder: async () => bilder(), ...o });
/** Starta spelet med det som laddades. @returns "3d" | "2d" */
function typ(scener) {
  starta({ skapaReserv: undefined, ...scener });
  svara(true);
  assert.match(text(".hopp-raknare"), /1 av 10/);
  return mount.querySelector(".hopp-2d") ? "2d" : "3d";
}
const tyst = (t) => t.mock.method(console, "warn", () => {});

test("3D när det går, annars 2D: ?2d=1, ingen WebGL, långsam nyss, eller något som inte går att ladda", async (t) => {
  tyst(t);
  const trasig = async () => { throw new Error("404"); };
  let hamtat = 0;
  const three = async () => { hamtat++; return T; };
  assert.equal(typ(await ladda({ three })), "3d");
  assert.equal(hamtat, 1);
  assert.equal(typ(await ladda({ three, webgl: () => false })), "2d");
  for (const plats of [{ search: "?2d=1", hash: "" }, { search: "", hash: "#/laxa?2d=1" }]) {
    rig.fonster.location = plats;
    assert.equal(typ(await ladda({ three })), "2d");
  }
  rig.fonster.location = { hash: "" };
  rig.fonster.sessionStorage = { getItem: (k) => (k === "pp:havshoppet:langsam" ? "1" : null), setItem() {} };
  assert.equal(typ(await ladda({ three })), "2d");
  rig.fonster.sessionStorage = { getItem: (k) => (k === "pp:aventyr:langsam" ? "1" : null), setItem() {} };
  assert.equal(typ(await ladda({ three })), "3d", "Gruvans minne gäller inte här");
  assert.equal(hamtat, 2, "three hämtas inte när det ändå blir 2D");
  assert.equal(typ(await ladda({ three: trasig })), "2d");
  assert.equal(typ(await ladda({ treScen: trasig })), "2d");
  assert.equal(typ(await ladda({ treScen: async () => ({ skapaTreScen() { throw new Error("ingen kontext"); } }) })), "2d");
});

test("en fil som aldrig svarar: spelet startar ändå inom 5 s", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const efter = async (lofte, ms) => {
      let klart = null;
      lofte.then((v) => { klart = v; });
      for (let gatt = 0; gatt < ms && !klart; gatt += 100) {
        mock.timers.tick(100);
        await new Promise((r) => setImmediate(r));
      }
      assert.ok(klart, `inte klart efter ${ms} ms`);
      return klart;
    };
    assert.equal(typ(await efter(ladda({ three: aldrig }), 5000)), "2d");
    assert.equal(typ(await efter(ladda({ treScen: aldrig }), 5000)), "2d");
    // Avatarens baksida kommer aldrig: de riktiga figurbilderna får då samma canvas fram och bak.
    let figur;
    const figurBilder = async (o) => (figur = await laddaFigurBilder({ ...o, laddaBak: aldrig, figurkonst: aldrig, samlingskonst: aldrig }));
    const scener = await efter(ladda({ figurBilder }), 5000);
    assert.ok(figur.fram === figur.bak);
    assert.equal(typ(scener), "3d");
    spel.stada();
    assert.equal(typ({ skapaScen: scener.skapaReserv }), "2d");
  } finally {
    mock.timers.reset();
  }
});
