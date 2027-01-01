// In i 3D-rummet och ut igen (#1012): knapparna, figurens bilder, pilarna på skärmen och ljuset som eleven valt.
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { elevMed, skapaInneRigg } from "./helpers/rum3d-inne.js";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { bilder } from "./helpers/tre-rig.js";

installeraFirebaseStubbe();
let rigg, skapaHud, skapaGang, skapaMoblering, plattRiktning, lasLjusval, oppen = null;
before(async () => {
  rigg = await skapaInneRigg();
  ({ skapaGang } = await import("../src/rum3d/rum-ga.js"));
  ({ skapaHud } = await import("../src/rum3d/rum-hud.js"));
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
  const [rot, yta, titel] = ["div", "div", "div"].map((t) => document.createElement(t));
  rot.append(yta);
  document.body.append(rot, titel);
  const logg = { sagt: [], in: 0, ut: 0, ritade: 0, klader: ["keps"], ovanpa: [] };
  const gang = skapaGang({
    rot, yta, titel, lugnt: true, stangOverst: () => !!logg.ovanpa.pop(), ljus: { slackta, spara() {} }, avatar: () => ({ avatarId: "rav", avatarItems: logg.klader }),
    rummet: () => ({ scen, m, spar, hud: { sag: (t) => logg.sagt.push(t) } }),
    vid: { in() { logg.in++; }, ut() { logg.ut++; }, bytRum() {}, visa() {} },
    async laddaFigur({ avatarItems }) {
      logg.ritade++;
      await o.vanta?.(avatarItems.join());
      if (o.trasig) throw new Error("ingen bild");
      return { ...bilder(), verktyg: null, handsak: null, klader: avatarItems.join() };
    },
  });
  oppen = { stada() { gang.stada(); rot.remove(); titel.remove(); } };
  return { gang, logg, m, spar, rot, yta, titel, scen };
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
  assert.deepEqual([!!gang.inne, logg.ut, rot.children.length, rot.classList.contains("rum3d-inne")], [false, 1, 1, false]);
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
  assert.deepEqual([!!trasig.gang.inne, trasig.logg.in, trasig.logg.sagt.length], [false, 0, 1]);
  oppen.stada();
  const { gang, logg, m } = skapaSida({ rum: [{ soffa: { x: 0, z: 0, r: 0 } }] });
  const vantar = gang.gaIn();
  m.lyft("soffa");
  await vantar;
  assert.deepEqual([!!gang.inne, logg.in], [false, 0]);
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

/** Figurer som blir klara när testet säger till. */
function sega() {
  const klara = {};
  return { klara, vanta: (klader) => new Promise((klar) => { klara[klader] = klar; }) };
}
const ladda = () => new Promise((klar) => { setImmediate(klar); });

test("två snabba klädbyten: det sista gäller, också när det första blir klart sist", async () => {
  const { klara, vanta } = sega(), { gang, logg } = skapaSida({ vanta });
  const inne = gang.gaIn();
  klara.keps();
  await inne;
  const byten = [], { byt } = gang.inne;
  gang.inne.byt = (b) => { byten.push(b.klader); byt(b); };
  logg.klader = ["b"];
  const forsta = gang.nyaKlader();
  logg.klader = ["c"];
  const andra = gang.nyaKlader();
  klara.c();
  await ladda();
  klara.b();
  await Promise.all([forsta, andra]);
  assert.deepEqual(byten, ["c"]);
  assert.equal(logg.ritade, 3); // varje klädsel ritas en gång
});

test("byter eleven kläder medan figuren laddas har hen de nya på sig i rummet", async () => {
  const { klara, vanta } = sega(), { gang, logg } = skapaSida({ vanta });
  const inne = gang.gaIn();
  logg.klader = ["halsduk"];
  await gang.nyaKlader();
  klara.keps();
  await ladda();
  assert.ok(!gang.inne); // den gamla klädseln visas aldrig
  klara.halsduk();
  await inne;
  assert.ok(gang.inne);
  assert.equal(logg.ritade, 2);
});

test("mellanslag hoppar efter ett musklick på Rum 2, men tangentbordet behåller knappen", async () => {
  const { gang, m, titel, yta, scen } = skapaSida({ rum: [{}, {}] });
  const hud = skapaHud({ titel, helskarm: null, namn: (n) => n, vid: { bytRum(i) { if (m.bytRum(i)) hud.visa({ m, tips: "" }); } } });
  hud.visa({ m, tips: "" });
  await gang.gaIn();
  const klicka = (i, detail) => {
    titel.children[i].focus();
    titel.children[i].dispatchEvent(new Handelse("click", { detail }));
  };
  klicka(1, 1); // detail 1 = mus eller finger
  assert.ok(document.activeElement === yta);
  rigg.fonster.dispatchEvent(new Handelse("keydown", { key: " ", target: document.activeElement }));
  for (let i = 1; i < 6; i++) scen.ruta(0.04, 100 + i * 40);
  assert.ok(gang.inne.figur.kropp.position.y > 0.15);
  klicka(0, 0); // Enter på knappen
  assert.ok(document.activeElement === titel.children[0]);
  hud.stada();
  gang.gaUt();
  const b = document.createElement("button");
  titel.append(b);
  b.focus();
  b.dispatchEvent(new Handelse("click", { detail: 1 }));
  assert.ok(document.activeElement === b); // i möbleringen rörs inte fokus
});

test("Escape stänger det som ligger ovanpå rummet först, och går ut först nästa gång", async () => {
  const { gang, logg } = skapaSida(), escape = (o) => rigg.fonster.dispatchEvent(new Handelse("keydown", { key: "Escape", ...o }));
  await gang.gaIn();
  logg.ovanpa = ["menyn", "panelen"];
  for (const kvar of [["menyn"], []]) {
    escape();
    assert.deepEqual([logg.ovanpa, !!gang.inne], [kvar, true]);
  }
  escape({ defaultPrevented: true }); // husvärlden stängde menyn själv
  assert.ok(gang.inne);
  escape();
  assert.ok(!gang.inne);
});

test("husvärlden stänger menyn före panelen, och säger till att Escape är använd", () => {
  const kod = readFileSync(new URL("../src/pages-varld.js", import.meta.url), "utf8");
  const [, fn] = /function stangOverst\(\) \{\n([\s\S]*?)\n  \}\n/.exec(kod);
  const kor = (meny, panel, niva = "rum") => {
    const gjort = [], verktygMeny = { hidden: !meny };
    const svar = new Function("verktygMeny", "verktygTrigger", "view", "stage", "rumLager", "stangMeny", "stangPaneler", fn)(
      verktygMeny, { focus() {} }, { querySelectorAll: () => [{ hidden: true }, { hidden: !panel }] }, { dataset: { niva } }, { querySelector: () => null },
      () => gjort.push("meny"), () => gjort.push("panel"));
    return [svar, gjort.join()];
  };
  assert.deepEqual([kor(true, true), kor(false, true), kor(false, false)], [[true, "meny"], [true, "panel"], [false, ""]]);
  assert.deepEqual(kor(false, true, "hus"), [false, ""]); // de andra nivåerna är som förut
  assert.match(kod, /e\.key === "Escape" && !e\.defaultPrevented && stangOverst\(\)\) e\.preventDefault\(\)/);
  assert.match(kod, /oppnaRumSida\(\{[^\n]*stangOverst/);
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
