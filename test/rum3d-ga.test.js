// In i 3D-rummet och ut igen (#1012): knapparna, figurens bilder, pilarna på skärmen och ljuset som eleven valt.
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { elevMed, skapaInneRigg } from "./helpers/rum3d-inne.js";
import { bilder } from "./helpers/tre-rig.js";

installeraFirebaseStubbe();
let rigg, skapaGang, skapaMoblering, plattRiktning, lasLjusval, oppen = null;
before(async () => {
  rigg = await skapaInneRigg();
  ({ skapaGang } = await import("../src/rum3d/rum-ga.js"));
  ({ skapaMoblering } = await import("../src/rum3d/rum-mobler.js"));
  ({ plattRiktning } = await import("../src/rum3d/rum-ga-hud.js"));
  ({ lasLjusval } = await import("../src/rum3d/rum-ljusval.js"));
});
const forra = {};
beforeEach(() => {
  forra.matchMedia = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => {
  oppen?.stada();
  oppen = null;
  globalThis.matchMedia = forra.matchMedia;
  rigg.efterVarje();
});
after(() => rigg.stada());

function skapaSida(o = {}) {
  const spar = { sd: elevMed(o), pokaler: null, sparade: 0, nu() { this.sparade++; } };
  const m = skapaMoblering({ spar }), slackta = new Set();
  const { scen } = rigg.starta({ rum: { ...m.rum, ...m.syns() }, slackta });
  const rot = document.createElement("div"), yta = document.createElement("div");
  rot.append(yta);
  document.body.append(rot);
  const logg = { sagt: [], in: 0, ut: 0, ritade: 0, klader: ["keps"] };
  const gang = skapaGang({
    rot, yta, lugnt: true, ljus: { slackta, spara() {} }, avatar: () => ({ avatarId: "rav", avatarItems: logg.klader }),
    rummet: () => ({ scen, m, spar, hud: { sag: (t) => logg.sagt.push(t) } }),
    vid: { in() { logg.in++; }, ut() { logg.ut++; }, bytRum() {}, visa() {} },
    async laddaFigur() {
      logg.ritade++;
      if (o.trasig) throw new Error("ingen bild");
      return { ...bilder(), verktyg: null, handsak: null };
    },
  });
  oppen = { stada() { gang.stada(); rot.remove(); } };
  return { gang, logg, m, spar, rot, yta, scen };
}

test("ett dubbelklick på Gå in går in en gång, och det osparade skickas", async () => {
  const { gang, logg, spar, rot } = skapaSida();
  await Promise.all([gang.gaIn(), gang.gaIn()]);
  await gang.gaIn();
  assert.deepEqual([logg.in, logg.ritade, spar.sparade], [1, 1, 1]);
  assert.ok(gang.inne && rot.classList.contains("rum3d-inne"));
});

test("Escape och Möblera går ut, och eleven kommer tillbaka till samma plats", async () => {
  const { gang, logg, rot, scen } = skapaSida();
  await gang.gaIn();
  gang.inne.styr.knapp({ x: 0, y: -1 });
  for (let i = 1; i < 12; i++) scen.ruta(0.04, 100 + i * 40);
  const plats = gang.inne.plats;
  rigg.fonster.dispatchEvent({ type: "keydown", key: "Escape", preventDefault() {} });
  assert.deepEqual([gang.inne, logg.ut, rot.children.length, rot.classList.contains("rum3d-inne")], [null, 1, 1, false]);
  await gang.gaIn();
  assert.ok(plats.x > -3.2);
  assert.equal(JSON.stringify(gang.inne.plats), JSON.stringify(plats));
  assert.equal(logg.ritade, 1); // samma kläder: bilderna finns kvar
});

test("går figuren inte att rita, eller håller eleven en möbel, stannar hen i möbleringen", async () => {
  const trasig = skapaSida({ trasig: true }), { warn } = console;
  console.warn = () => {};
  await trasig.gang.gaIn();
  console.warn = warn;
  assert.deepEqual([trasig.gang.inne, trasig.logg.in, trasig.logg.sagt.length], [null, 0, 1]);
  oppen.stada();
  const { gang, logg, m } = skapaSida({ rum: [{ soffa: { x: 0, z: 0, r: 0 } }] });
  const vantar = gang.gaIn();
  m.lyft("soffa");
  await vantar;
  assert.deepEqual([gang.inne, logg.in], [null, 0]);
});

test("nya kläder syns direkt på den som går, och ritas annars först när eleven går in", async () => {
  const { gang, logg } = skapaSida();
  await gang.nyaKlader();
  assert.equal(logg.ritade, 0);
  await gang.gaIn();
  const { figur } = gang.inne;
  logg.klader = ["halsduk"];
  await gang.nyaKlader();
  assert.equal(logg.ritade, 2);
  assert.ok(gang.inne.figur !== figur);
  assert.equal(figur.grupp.parent, null);
});

test("pilarna på skärmen: mitt på händer inget, och ett hörn är snett", () => {
  const r = { left: 100, top: 200, width: 150, height: 150 }, at = (u, v) => Object.values(plattRiktning(100 + u * 150, 200 + v * 150, r)).join();
  assert.deepEqual([at(0.5, 0.5), at(0.5, 0.05), at(0.5, 0.95), at(0.05, 0.5), at(0.95, 0.5), at(0.9, 0.1)], ["0,0", "0,-1", "0,1", "-1,0", "1,0", "1,-1"]);
});

test("dag, kväll och släckta lampor: per elev, i fliken, och ett trasigt värde blir dag", () => {
  const forr = Object.getOwnPropertyDescriptor(window, "sessionStorage"), minne = new Map();
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: { getItem: (k) => minne.get(k) ?? null, setItem: (k, v) => minne.set(k, v) } });
  try {
    const ljus = lasLjusval("a");
    assert.deepEqual([ljus.kvall, ljus.slackta.size], [false, 0]);
    ljus.kvall = true;
    ljus.slackta.add("lampa#2");
    ljus.spara();
    assert.deepEqual([lasLjusval("a").kvall, [...lasLjusval("a").slackta], lasLjusval("b").kvall], [true, ["lampa#2"], false]);
    for (const trasigt of ["{", "null", '{"slackta":5}']) {
      for (const k of minne.keys()) minne.set(k, trasigt);
      assert.deepEqual([lasLjusval("a").kvall, lasLjusval("a").slackta.size], [false, 0]);
    }
  } finally {
    if (forr) Object.defineProperty(window, "sessionStorage", forr);
    else delete window.sessionStorage;
  }
});
