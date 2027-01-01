// Mätaren för 3D-rummet (#1013), utan webbläsare: den får aldrig säga att ett mål är nått när det inte är mätt.
// Kör: node --test test/rum3d-matare.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { ritanrop } from "./helpers/rum3d-scen.js";
import { skapaInneRigg } from "./helpers/rum3d-inne.js";
import { GANGEN, KLADER, husetsRum, lager, matRum, paketId } from "../admin/qa-rum3d/matrum.mjs";
import { ALLA, GANG, rapport } from "../admin/qa-rum3d/rapport.mjs";
import { rutt } from "../admin/qa-rum3d/rutt.mjs";
import { getItem } from "../src/shop-items.js";
import { intill } from "../src/rum3d/rum-intill.js";
import { lasSaker } from "../src/rum3d/rum-nara.js";
import "../admin/qa-rum3d/guide.js";
import "../admin/qa-rum3d/rakna.js";

installeraFirebaseStubbe();
let rigg;
before(async () => { rigg = await skapaInneRigg(); });
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const RUTA = 1000 / 60;
/** `sek` sekunder i 60 bildrutor. ritar(ms) = ritade rummet i den bildrutan? */
const film = (sek, ritar) => Array.from({ length: sek * 60 + 1 }, (_, i) => ({ t: 500 + i * RUTA, bilder: ritar(i * RUTA) ? [[70, 20]] : [], arbete: 2 }));

test("bara bilder som rummet ritar räknas, inte webbläsarens bildrutor", () => {
  const jamt = globalThis.__rakna(film(10, () => true));
  assert.ok(Math.abs(jamt.medel - 60) < 0.01 && jamt.samst === 60 && jamt.langst < 17 && jamt.over40 === 0, JSON.stringify(jamt));
  assert.deepEqual([jamt.anrop, jamt.totalt], [70, 90]);

  const inget = globalThis.__rakna(film(10, () => false));
  assert.deepEqual([inget.medel, inget.samst, Math.round(inget.langst), Math.round(inget.webblasaren)], [0, 0, 10000, 60]);

  const slutar = globalThis.__rakna(film(10, (ms) => ms < 5000)); // ritar i fem sekunder och slutar sedan
  assert.ok(slutar.medel < 31 && slutar.samst === 0 && slutar.langst > 4900, JSON.stringify(slutar));

  const stopp = globalThis.__rakna(film(10, (ms) => ms < 3000 || ms > 3500)); // ett stopp på en halv sekund
  assert.ok(stopp.samst >= 28 && stopp.samst <= 31 && stopp.over40 === 1 && stopp.langst > 480, JSON.stringify(stopp));
});

const last = (nyckel, o = {}) => ({ nyckel, upptaget: 2, under: 3, karnor: 12, mest: [], minuter: 1, klar: true, ...o });
const bra = (nyckel) => ({ nyckel, fall: nyckel, moment: "snurrar", mal: true, medel: 60, samst: 59, langst: 17, totalt: 90 });

test("KLARAT och kod 0 kräver att alla fall är mätta klart vid låg last", () => {
  const helt = rapport({ laster: ALLA.map((f) => last(f)), rader: ALLA.map(bra), minne: [], brister: [] });
  assert.equal(helt.kod, 0);
  assert.equal(helt.text.match(/KLARAT/g).length, 3);
  assert.doesNotMatch(helt.text, /OFULLSTÄNDIG/);

  for (const [vad, laster] of [
    ["bara ett fall", [last("40")]],
    ["något annat tog datorn före", ALLA.map((f) => last(f, f === "hog" ? { upptaget: 70 } : {}))],
    ["något annat tog datorn under tiden", ALLA.map((f) => last(f, f === "hog" ? { under: 70 } : {}))],
    ["ett fall avbröts", ALLA.map((f) => last(f, f === "hog" ? { klar: false } : {}))],
  ]) {
    const { text, kod } = rapport({ laster, rader: laster.map((l) => bra(l.nyckel)), minne: [], brister: [] });
    assert.equal(kod, 3, vad);
    assert.match(text, /OFULLSTÄNDIG: \d+ av 12/, vad);
    assert.doesNotMatch(text, /KLARAT/, vad);
  }
});

test("en brist ger kod 1. Vid hög last räknas den inte, men den visas", () => {
  const brister = [{ nyckel: "hog", text: "för långsamt" }], rader = ALLA.map(bra);
  const lugnt = rapport({ laster: ALLA.map((f) => last(f)), rader, minne: [], brister });
  assert.equal(lugnt.kod, 1);
  assert.match(lugnt.text, /BRISTER:\n- för långsamt/);
  const stort = rapport({ laster: ALLA.map((f) => last(f, f === "hog" ? { under: 80 } : {})), rader, minne: [], brister });
  assert.equal(stort.kod, 3);
  assert.match(stort.text, /räknas inte:\n- för långsamt/);
  assert.equal(rapport({ laster: ALLA.map((f) => last(f, f === "hog" ? { under: 80, klar: false } : {})), rader, minne: [], brister }).kod, 1, "ett avbrutet fall är en brist");
});

/** Går som sida.js gör: guiden läser kamerans håll och håller ner pilarna. */
function folj(g, guide, rutor, medan = () => true) {
  const hall = new rigg.T.Vector3(), nere = new Set(), { kamera, scen } = g.scen.tre;
  let mest = 0;
  const satt = (key, pa) => { if (nere.has(key) !== pa) { nere[pa ? "add" : "delete"](key); g[pa ? "ner" : "upp"](key); } };
  for (let i = 0; i < rutor && medan(); i++) {
    kamera.updateMatrixWorld();
    kamera.getWorldDirection(hall);
    const { upp, sida } = guide.steg(g.inne.plats, Math.atan2(hall.z, hall.x), i ? 1 / 60 : 0);
    satt("ArrowUp", upp);
    satt("ArrowRight", sida > 0);
    satt("ArrowLeft", sida < 0);
    g.steg(1, 1 / 60);
    if (i % 15 === 0) mest = Math.max(mest, ritanrop(rigg.T, scen, kamera));
  }
  for (const key of [...nere]) satt(key, false);
  g.steg(1, 1 / 60);
  return mest;
}

/** Flest ritanrop i möbleringen, ett varv runt rummet. */
function iMobleringen(rum) {
  const { scen } = rigg.starta({ rum, lugnt: true });
  let mest = 0;
  for (let i = 0; i < 32; i++) {
    scen.ruta(0, 0);
    mest = Math.max(mest, ritanrop(rigg.T, scen.tre.scen, scen.tre.kamera));
    scen.snurra(Math.PI / 16);
  }
  return mest;
}

test("gången i mätningen klarar sina egna gränser: sträckan, och hur mycket av rummet som syns", () => {
  for (const [o, start, fart] of [[{ rum: 2 }, 0, GANG.vanlig], [{ antal: 60 }, 0, GANG.vanlig], [{ litet: true }, 1, GANG.litet]]) {
    const vag = rutt(husetsRum(o).rummen[start]), g = rigg.gaIn({ sd: lager(o)["studentData/elev1"], start }), vad = JSON.stringify(o);
    assert.deepEqual(vag, rutt(g.m.rum), `${vad}: samma rum i mätningen och i appen`);
    const guide = globalThis.__guide(vag), hela = iMobleringen(g.ritas());
    for (let varv = 0; varv < 4; varv++) { // tolv sekunder i taget, från fyra olika ställen på rutten
      guide.borja();
      const mest = folj(g, guide, 720);
      assert.ok(guide.meter >= fart * 12 && guide.fast === 0, `${vad}: ${guide.meter} m, fastnade ${guide.fast}`);
      assert.ok(mest >= GANG.syns * hela, `${vad}: ${mest} av ${hela} ritanrop`);
    }
    assert.deepEqual(g.logg.byten, [], `${vad}: gick aldrig ut genom en dörr`);
    g.stang();
  }
});

test("varje rum som mäts går att möblera och ge en rutt. Bara det fulla lilla rummet får sakna golv att gå på", () => {
  for (const litet of [false, true]) for (const antal of [40, 60]) for (const rum of litet ? [1] : [1, 2]) {
    const o = { antal, litet, rum }, vad = JSON.stringify(o), rummet = husetsRum(o).rummen[litet ? 1 : 0];
    assert.equal(Object.keys(rummet.saker).length, antal, vad);
    assert.ok(lager(o)["studentData/elev1"].room.tre, vad);
    const vag = rutt(rummet);
    // Det fulla lilla rummet mäts utan att gå in. Om där finns golv kvar beror på sakernas mått.
    assert.ok((vag.length >= 2 || (litet && antal === 60 && !vag.length)) && vag.every(({ x, z }) => Number.isFinite(x) && Number.isFinite(z)), vad);
  }
});

test("ett rum utan golv kvar ger en tom rutt", () => {
  const rum = matRum({ antal: 0, litet: true, djur: 0 }), { b, d } = rum.matt;
  for (let x = 0.25; x < b; x += 0.5) for (let z = 0.25; z < d; z += 0.5) rum.saker[`${paketId(0)}#${x}-${z}`] = { x: x - b / 2, z: z - d / 2, r: 0 };
  assert.deepEqual(rutt(rum), []);
});

test("20 rumsbyten i rad utan att figuren står stilla", () => {
  const g = rigg.gaIn({ sd: lager({ rum: 2 })["studentData/elev1"], start: 1 });
  for (let i = 0; i < 20; i++) {
    const fran = g.m.rum.index, dorr = g.scen.tre.scen.children.find((o) => o.userData.nyckel === (fran ? "dorr" : "dorr-nasta")).position;
    folj(g, globalThis.__guide([{ x: dorr.x, z: dorr.z }]), 600, () => g.m.rum.index === fran);
    assert.notEqual(g.m.rum.index, fran, `byte ${i + 1}`);
  }
  assert.equal(g.logg.byten.length, 20);
});

test("figuren i mätningen har ett plagg på var och en av de fem platserna", () => {
  const jag = lager()["studentData/elev1"];
  assert.deepEqual(jag.avatarItems.map((id) => getItem(id).slot), ["hatt", "ansikte", "hals", "hand", "rygg"]);
  assert.ok(KLADER.every((id) => jag.ownedItems.includes(id)));
});

test("längs möblerna: 40 saker, och armen dras in på vägen förbi raden", () => {
  const g = rigg.gaIn({ sd: lager({ rad: true })["studentData/elev1"], start: 0 }), { lador } = lasSaker(g.m.rum, []);
  assert.equal(Object.keys(g.m.rum.saker).length, 40);
  const guide = globalThis.__guide(GANGEN), arm = [];
  folj(g, guide, 600, () => guide.framme < 2); // från dörren till gångens ena ände och till den andra
  guide.borja();
  folj(g, guide, 1200, () => { arm.push(intill(g.inne.plats, g.inne.plats.riktning, lador).sida); return true; });
  assert.ok(guide.meter >= GANG.rad * 20 && guide.fast === 0, `${guide.meter} m, fastnade ${guide.fast}`);
  assert.ok(arm.filter((v) => v > 0.4).length > arm.length / 4, "armen är inne en stor del av vägen");
  assert.ok(Math.min(...arm) === 0 && Math.max(...arm) === 1, "och helt ute på vägen tillbaka, när möblerna är på andra sidan");
  g.stang();
});

test("besök i mätningen: kamraten har rummen och djuren, Alva har kläderna", async () => {
  const { lasRum3d } = await import("../src/rum3d/rum-data.js");
  const db = lager({ rum: 2, besok: true }), rum = lasRum3d(db["studentData/elev4"]).rum;
  assert.deepEqual([Object.keys(rum[0].saker).length, Object.keys(rum[0].djur).length], [40, 5]);
  assert.deepEqual(db["studentData/elev1"].avatarItems, KLADER);
});
