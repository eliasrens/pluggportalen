// ============================================================================
// Elevens figur i 3D-rummet (#1029): i 3D när allt finns, annars platt, och aldrig ett tomt rum. Klädbyten åt båda hållen,
// och att allt släpps. Vilka figurer och plagg som finns i 3D ändras: testerna frågar saknasI3d.
// Kör: node --test test/rum3d-figur.test.js
// ============================================================================
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { raknande } from "./helpers/figur3d-rigg.js";
import { elevMed, skapaInneRigg } from "./helpers/rum3d-inne.js";
import { bilder } from "./helpers/tre-rig.js";

installeraFirebaseStubbe();
let rigg, T, laddaUtseende, byggRumsfigur, saknasI3d, skapaGang, skapaMoblering, figurer, plagg;
const UTAN_3D = "plagg-utan-3d"; // finns i ingen katalog, och alltså aldrig i 3D
const platt = async () => ({ ...bilder(), verktyg: null, handsak: null });
const { warn } = console;
before(async () => {
  rigg = await skapaInneRigg();
  ({ T } = rigg);
  ({ laddaUtseende, byggRumsfigur } = await import("../src/rum3d/rum-figur.js"));
  ({ saknasI3d } = await import("../src/figur3d/register.js"));
  ({ skapaGang } = await import("../src/rum3d/rum-ga.js"));
  ({ skapaMoblering } = await import("../src/rum3d/rum-mobler.js"));
  const { AVATARS } = await import("../src/avatars.js"), { KOP_AVATARER, SHOP_ITEMS } = await import("../src/shop-items.js");
  const { HW_KOSTYMER_KATALOG } = await import("../src/halloween/hw-kostymer.js"), { JUL_KOSTYMER_KATALOG } = await import("../src/jul/jul-kostymer.js");
  figurer = [...Object.keys(AVATARS), ...KOP_AVATARER.map((it) => it.id)];
  plagg = [...new Set([...SHOP_ITEMS, ...HW_KOSTYMER_KATALOG, ...JUL_KOSTYMER_KATALOG].filter((it) => it.category === "klader").map((it) => it.id))];
});
const forr = {};
beforeEach(() => {
  forr.matchMedia = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => {
  console.warn = warn;
  globalThis.matchMedia = forr.matchMedia;
  rigg.efterVarje();
});
after(() => rigg.stada());

const synliga = (grupp) => {
  let antal = 0;
  grupp.traverseVisible((o) => { if (o.isMesh && o.geometry.attributes.position.count) antal++; });
  return antal;
};
const steg = (o = {}) => ({ p: { x: 1, z: -1 }, riktning: 0, kam: { x: -2, y: 2, z: -1 }, dt: 0.04, gar: false, fart: 0, vila: null, ...o });

test("varje figur och varje plagg i katalogen syns i rummet, i 3D när allt finns och annars platt", async (t) => {
  assert.ok(figurer.length >= 42 && plagg.length >= 70, "katalogerna är lästa");
  let i3d = 0;
  for (const [avatarId, avatarItems] of [...figurer.map((id) => [id, []]), ...plagg.map((id) => [null, [id]]), ["finns-inte", []]]) {
    const vad = `${avatarId} ${avatarItems}`;
    const utseende = await laddaUtseende({ T, avatarId, avatarItems, platt }), figur = byggRumsfigur(T, utseende, { lugnt: false });
    assert.equal(!!utseende.figur3d, !saknasI3d(avatarId, avatarItems).length, vad);
    assert.ok(!utseende.reserv, vad);
    figur.stega(steg());
    assert.ok(synliga(figur.grupp) >= 2, `${vad}: figuren och skuggan`);
    i3d += utseende.figur3d ? 1 : 0;
    figur.slapp();
  }
  t.diagnostic(`${i3d} av ${figurer.length + plagg.length} i 3D`);
  assert.ok(i3d > 0);
});

test("går något fel i 3D visas den platta bilden, och det som hann byggas släpps", async () => {
  console.warn = () => {};
  const modul = () => import("../src/figur3d/figur3d.js"), aldrig = () => new Promise(() => {});
  const fel = async () => { throw new Error("nätet"); };
  let slappta = 0;
  const fejk = (klar) => async () => ({ GANGFART: 1, skapaFigur: () => ({ klar, slapp() { slappta++; } }) });
  for (const [vad, o, slapps] of [
    ["registret går inte att ladda", { register: fel }, 0], ["koden går inte att ladda", { modul: fel }, 0],
    ["receptet går inte att ladda", { modul: fejk(Promise.resolve({ visas: false, saknas: ["fox"] })) }, 1],
    ["receptet går sönder", { modul: async () => ({ skapaFigur: () => { throw new Error("trasigt"); } }) }, 0],
    ["det tar för lång tid", { modul: fejk(aldrig()), gransMs: 30 }, 1], ["koden kommer aldrig", { modul: aldrig, gransMs: 30 }, 0],
  ]) {
    slappta = 0;
    const u = await laddaUtseende({ T, avatarId: "fox", platt, modul, ...o });
    assert.deepEqual([!!u.fram, u.reserv, !!u.figur3d, slappta], [true, true, false, slapps], vad);
  }
});

test("koden till figuren i 3D laddas inte för den som har något som saknar 3D", async () => {
  let laddat = 0;
  const u = await laddaUtseende({ T, avatarId: "fox", avatarItems: [UTAN_3D], platt, modul: async () => { laddat++; } });
  assert.deepEqual([laddat, !!u.fram, u.reserv], [0, true, false]);
});

function skapaSida({ tre = T, ladda = {}, rum } = {}) {
  const spar = { sd: elevMed({ rum }), pokaler: null, nu() {} }, m = skapaMoblering({ spar }), slackta = new Set();
  const { scen } = rigg.starta({ T: tre, rum: { ...m.rum, ...m.syns() }, slackta });
  const [rot, yta, titel] = ["div", "div", "div"].map((t) => document.createElement(t));
  rot.append(yta);
  document.body.append(rot, titel);
  const s = { m, scen, avatar: { avatarId: "fox", avatarItems: [] }, gjorda: [] };
  s.gang = skapaGang({
    rot, yta, titel, lugnt: false, stangOverst: () => false, ljus: { slackta, spara() {} }, avatar: () => s.avatar,
    rummet: () => ({ scen, m, spar, hud: { sag() {} } }), vid: { in() {}, ut() {}, bytRum() {}, visa() {} },
    async laddaFigur(o) {
      const u = await laddaUtseende({ ...o, platt, ...ladda });
      s.gjorda.push(u);
      return u;
    },
  });
  let nu = 100;
  s.steg = (antal = 1) => { for (let i = 0; i < antal; i++) scen.ruta(0.04, (nu += 40)); };
  s.pa = (...avatarItems) => { s.avatar = { ...s.avatar, avatarItems }; return s.gang.nyaKlader(); };
  s.stang = () => { s.gang.stada(); rot.remove(); titel.remove(); };
  s.sort = () => (s.gang.inne.figur.rorelse ? "3d" : "platt");
  return s;
}

test("ett plagg som saknar 3D gör figuren platt direkt, och den blir 3D igen när plagget tas av", async () => {
  const s = skapaSida();
  await s.gang.gaIn();
  s.steg();
  assert.equal(s.sort(), "3d");
  const { plats } = s.gang.inne;
  for (const [klader, sort] of [[[UTAN_3D], "platt"], [[], "3d"], [["keps"], saknasI3d("fox", ["keps"]).length ? "platt" : "3d"], [["keps", UTAN_3D], "platt"], [[], "3d"]]) {
    const vantar = s.pa(...klader);
    s.steg();
    assert.ok(synliga(s.gang.inne.figur.grupp) >= 2, "den gamla syns tills den nya är klar");
    await vantar;
    s.steg();
    assert.equal(s.sort(), sort, klader.join());
    assert.ok(synliga(s.gang.inne.figur.grupp) >= 2);
    assert.equal(s.scen.varld.children.length, 1, "bara en figur i rummet");
    assert.deepEqual(s.gang.inne.plats, plats);
  }
  s.stang();
});

test("en ny figur (avatar) syns också direkt", async () => {
  const s = skapaSida();
  await s.gang.gaIn();
  s.avatar = { avatarId: "penguin", avatarItems: [] };
  await s.gang.nyaKlader();
  assert.equal(s.gang.inne.figur.grupp.name, "figur:penguin");
  s.stang();
});

test("en figur som inte gick att ladda försöker igen nästa gång eleven går in", async () => {
  console.warn = () => {};
  const ladda = { modul: async () => { throw new Error("nätet"); } }, s = skapaSida({ ladda });
  await s.gang.gaIn();
  s.steg();
  assert.equal(s.sort(), "platt");
  s.gang.gaUt();
  delete ladda.modul;
  await s.gang.gaIn();
  s.steg();
  assert.equal(s.sort(), "3d");
  s.stang();
});

test("tio byten av kläder och rum, ut och in, läcker inget, och en figur som aldrig visades släpps också", async () => {
  const { T: tre, kvar } = raknande(T);
  const s = skapaSida({ tre, rum: [{ sang: { x: 0, z: 0, r: 0 } }, {}] }), tomt = kvar();
  await s.gang.gaIn();
  s.steg();
  const antal = [];
  for (let i = 0; i < 10; i++) {
    await s.pa(...(i % 2 ? [] : ["keps"]));
    await s.pa(UTAN_3D);
    await s.pa();
    s.m.bytRum(1 - s.m.rum.index);
    s.gang.nyttRum(s.m.rum, 1 - s.m.rum.index);
    s.scen.visaRum({ ...s.m.rum, ...s.m.syns() });
    s.steg(3);
    if (i % 2) {
      s.gang.gaUt();
      await s.gang.gaIn();
      s.steg();
      antal.push(kvar());
    }
  }
  assert.equal(new Set(antal.slice(1)).size, 1, antal.join());
  // Snabba byten: bara det sista visas, och de andra släpps fast de aldrig hann synas.
  const vantar = [s.pa("keps"), s.pa(), s.pa("parlhalsband"), s.pa()];
  await Promise.all(vantar);
  s.steg();
  assert.equal(s.sort(), "3d");
  assert.equal(kvar(), antal.at(-1));
  // Rummet stängs medan nya kläder laddas.
  const sent = s.pa("keps");
  s.stang();
  await sent;
  await new Promise((klar) => { setTimeout(klar, 20); });
  assert.equal(kvar(), tomt);
});

test("gången följer farten, baklänges går benen baklänges, och figuren vänder sig dit den går", async () => {
  const anrop = [], rorelser = { rorelse: "sta" };
  const figur3d = {
    grupp: new T.Group(), get rorelse() { return rorelser.rorelse; }, satAndas() {}, stega: () => false, slapp() {}, satEgenljus() {}, satIntill() {},
    satRorelse(namn, o) { rorelser.rorelse = namn; anrop.push([namn, o?.tempo]); },
  };
  const g = rigg.gaIn({ rum: [{}], utseende: { figur3d, gangfart: 0.5 }, plats: { rum: 0, x: 0, z: 0, riktning: 0 } });
  g.ner("w");
  g.steg(3);
  assert.deepEqual(anrop.at(-1), ["ga", 5]); // 2,5 m/s
  assert.ok(Math.abs(figur3d.grupp.rotation.y - Math.PI / 2) < 1e-9, "framåt är +z i figuren och +x i rummet");
  assert.ok(Math.abs(figur3d.grupp.position.x - g.inne.plats.x) < 1e-9);
  g.upp("w");
  g.ner("s");
  g.steg(3);
  assert.equal(anrop.at(-1)[0], "ga");
  assert.ok(Math.abs(anrop.at(-1)[1] + 5 * 0.65) < 1e-9, `${anrop.at(-1)}`);
  g.upp("s");
  g.steg();
  assert.equal(anrop.at(-1)[0], "sta");
});

test("på en matta står figuren på mattan, inte i den", async () => {
  const utseende = await laddaUtseende({ T, avatarId: "fox", platt });
  const g = rigg.gaIn({ rum: [{ matta: { x: 0.25, z: 0, r: 0 } }], utseende, plats: { rum: 0, x: 0, z: 0, riktning: 0 } });
  assert.ok(g.inne.figur.grupp.position.y > 0.03 && g.inne.figur.grupp.position.y < 0.08);
  g.ner("w");
  g.steg(30);
  g.upp("w");
  g.steg(5);
  assert.equal(g.inne.figur.grupp.position.y, 0);
});

test("mellanslag: figuren i 3D hoppar i 0,7 sekunder, och landar", async () => {
  const g = rigg.gaIn({ rum: [{}], utseende: await laddaUtseende({ T, avatarId: "cat", platt }) });
  g.tryck(" ");
  assert.equal(g.inne.figur.rorelse, "hoppa");
  g.steg(10);
  assert.equal(g.inne.figur.rorelse, "hoppa");
  g.steg(10);
  assert.equal(g.inne.figur.rorelse, "sta");
});
