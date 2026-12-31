// ============================================================================
// Rummet i 3D (#1016, #1019): årstiden, julens ljusslinga och molnen i fönstret.
// Kör: node --test test/rum3d-fonster.test.js
// ============================================================================
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { flimmer, raknare } from "./helpers/rum3d-form.js";
import { ritanrop, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { exempelRum } from "../preview/rum-3d-exempel.js";
import { SEASONS } from "../src/season-config.js";

let rigg, T, forra, fonsterDelar, RUMMET;
const lyssnar = new Set();
/** <html> i testet: satt() skriver attributen som season-world.js och berättar det för den som lyssnar på dem. */
const rot = { dataset: {} };
function satt(dataset) {
  rot.dataset = dataset;
  for (const o of lyssnar) o.svar();
}
before(async () => {
  rigg = await skapaRumRigg();
  T = rigg.T;
  ({ fonsterDelar } = await import("../src/rum3d/recept/fonster-sasong.js"));
  ({ RUMMET } = await import("../src/rum3d/recept/rummet.js"));
  rigg.rig.doc.documentElement = rot;
  forra = globalThis.MutationObserver;
  globalThis.MutationObserver = class {
    constructor(svar) { this.svar = svar; }
    observe(el, { attributeFilter }) {
      assert.equal(el === rot && attributeFilter.join(), "data-sasong,data-jul");
      lyssnar.add(this);
    }
    disconnect() { lyssnar.delete(this); }
  };
});
afterEach(() => { rigg.stangAlla(); satt({}); });
after(() => { globalThis.MutationObserver = forra; rigg.stada(); });

const LAGEN = [{}, { sasong: "host" }, { sasong: "vinter" }, { jul: "1" }, { sasong: "host", jul: "1" }, { sasong: "vinter", jul: "1" }];
const fonstret = (scen) => scen.tre.fast.fonster;
const blinkar = (scen) => fonstret(scen).grupp.children.filter((o) => o !== fonstret(scen).kropp && o.name !== "moln" && o.visible);
const molnen = (scen) => fonstret(scen).grupp.children.find((o) => o.name === "moln");
/** Vänster, höger, nederkant och överkant för vart och ett av de två molnen. */
const molnRam = (scen) => {
  const { array, count } = molnen(scen).geometry.attributes.position;
  return [0, 1].map((nr) => {
    const x = [], y = [];
    for (let i = (nr * count) / 2; i < ((nr + 1) * count) / 2; i++) x.push(array[i * 3]), y.push(array[i * 3 + 1]);
    return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
  });
};
const anrop = (scen) => ritanrop(T, scen.tre.scen, scen.tre.kamera);
/** Formen som siffror: samma tal = samma bild. */
const bild = (scen) => ["position", "color"].map((n) => fonstret(scen).kropp.geometry.attributes[n].array).map((a) => `${a.length}:${a.reduce((s, v, i) => s + v * ((i % 97) + 1), 0).toFixed(3)}`).join();
const jamforbar = (delar) => JSON.stringify(delar);

test("utan säsong är fönstret som förut, och Halloween ändrar det inte", () => {
  for (const kvall of [false, true]) assert.equal(jamforbar(fonsterDelar({ sasong: "", kvall, jul: false })), jamforbar(RUMMET[kvall ? "fonster-kvall" : "fonster"].delar));
  const { scen } = rigg.starta({ antal: 0 }), sommar = bild(scen);
  satt({ halloween: "1" });
  assert.equal(bild(scen), sommar);
  satt({ sasong: "okänd" });
  assert.equal(bild(scen), sommar);
  assert.equal(blinkar(scen).length, 0);
});

test("varje årstid, dag och kväll, har sin egen utsikt med årstidens färger", () => {
  const sett = new Set();
  for (const lage of LAGEN) for (const kvall of [false, true]) {
    satt(lage);
    const { scen } = rigg.starta({ antal: 0, kvall });
    sett.add(bild(scen));
    assert.equal(blinkar(scen).length, lage.jul ? 1 : 0);
  }
  assert.equal(sett.size, LAGEN.length * 2);
  for (const sasong of ["host", "vinter"]) {
    const farger = fonsterDelar({ sasong, kvall: false, jul: false }).map((d) => d.farg);
    assert.ok(farger.includes(SEASONS[sasong].palette.hill.toLowerCase()), sasong);
    assert.equal(farger.includes("#eef3f8"), sasong === "vinter", "drivorna ligger där bara på vintern");
  }
});

test("två färger ligger aldrig i samma plan i fönstret, och inget sticker ut ur karmen", () => {
  for (const { sasong = "", jul } of LAGEN) for (const kvall of [false, true]) {
    const delar = fonsterDelar({ sasong, kvall, jul: !!jul });
    assert.equal(flimmer(T, delar), "", `${sasong} ${kvall} ${jul}`);
    for (const d of delar) assert.match(d.farg, /^#[0-9a-f]{6}$/);
  }
});

test("kullen, krukan och molnen från 2D-fönstret finns i alla årstider, och molnen täcker inte månen", () => {
  const mane = { x: 0.3, y: 0.28, r: 0.15 };
  for (const lage of LAGEN) for (const kvall of [false, true]) {
    const delar = fonsterDelar({ sasong: lage.sasong ?? "", kvall, jul: !!lage.jul });
    assert.equal(delar.filter((d) => d.farg === "#f890b7").length, 1, "krukan");
    satt(lage);
    const { scen } = rigg.starta({ antal: 0, kvall });
    for (let nu = 0; nu < 60000; nu += 100) {
      scen.vakna(200, nu);
      scen.ruta(0.1, nu);
      if (nu % 1000) continue;
      for (const [v, h, ner, upp] of molnRam(scen)) {
        assert.ok(v >= -0.61 && h <= 0.61 && ner > -0.4 && upp < 0.585, `inom rutan och ovanför kullen: ${[v, h, ner, upp]}`);
        if (kvall) assert.ok(upp < mane.y - mane.r, `under månen: ${upp}`);
      }
    }
  }
});

test("molnen glider medan rummet ritas, står stilla när det vilar och fortsätter utan hopp. Med lugnt står de alltid", () => {
  for (const lugnt of [false, true]) {
    const { scen, ritat } = rigg.starta({ antal: 0, lugnt }), vanster = () => molnRam(scen)[1][0], start = vanster();
    let nu = 0, storst = 0;
    const kor = (ms, vaken) => {
      for (const slut = nu + ms; nu < slut;) {
        const fore = vanster();
        if (vaken) scen.vakna(100, nu);
        scen.ruta(1 / 60, (nu += 17));
        storst = Math.max(storst, vanster() - fore);
      }
    };
    kor(1000, true);
    assert.equal(vanster() > start, !lugnt, "åt höger");
    kor(20000, false); // tills scenen vilar
    const { bilder } = ritat, lage = vanster();
    kor(5000, false);
    assert.ok(ritat.bilder > bilder && ritat.bilder - bilder <= 11, `${ritat.bilder - bilder} bilder på fem sekunder`);
    assert.equal(vanster(), lage, "stilla i vila");
    kor(500, true);
    assert.equal(vanster() > lage, !lugnt, "vidare därifrån");
    assert.ok(storst < 0.002, `aldrig mer än två millimeter i taget: ${storst}`);
  }
});

test("säsongen kommer efter att rummet öppnats, och går bort igen medan det är öppet", () => {
  const { scen, ritat } = rigg.starta({ antal: 0 }), sommar = bild(scen), tomt = anrop(scen);
  for (let i = 1; i < 1200; i++) scen.ruta(1 / 60, i * 17); // tills scenen vilar
  scen.ruta(0, 20500);
  const fore = ritat.bilder;
  satt({ sasong: "vinter", jul: "1" });
  scen.ruta(0, 20510);
  assert.equal(ritat.bilder, fore + 1, "ritas direkt");
  assert.notEqual(bild(scen), sommar);
  assert.equal(anrop(scen) - tomt, 1, "ett ritanrop till");
  scen.visaRum({ ...exempelRum({ antal: 0, litet: true }), index: 1 });
  assert.equal(blinkar(scen).length, 1, "i nästa rum också");
  satt({});
  assert.equal(bild(scen), sommar);
  assert.equal(anrop(scen), tomt);
});

test("lamporna blinkar i tre lägen, och lyser alla stilla med lugnt", () => {
  satt({ jul: "1" });
  for (const lugnt of [false, true]) {
    const { scen } = rigg.starta({ antal: 0, lugnt }), sett = [];
    for (let nu = 0; nu < 9600; nu += 100) {
      scen.ruta(0.1, nu);
      const { r } = blinkar(scen)[0].material.color;
      if (r !== sett.at(-1)) sett.push(r);
    }
    assert.equal(sett.join(), lugnt ? "1" : "1,0.35,0.75,1,0.35,0.75");
  }
});

test("fönstret väljs, flyttas och släpps med säsongen kvar, och får sin gula kontur", () => {
  satt({ sasong: "vinter", jul: "1" });
  const { scen } = rigg.starta({ antal: 0 }), { kropp, grupp } = fonstret(scen), fore = bild(scen), vanlig = kropp.material.id, lampa = blinkar(scen)[0].material.id;
  assert.equal(scen.markera("fonster", "#ffcc33"), true);
  assert.notEqual(kropp.material.id, vanlig);
  const vald = kropp.material.id, x = grupp.position.x;
  scen.visaFonster({ vagg: 0, u: 1, y: 1.6 });
  scen.satKvall(true);
  scen.satKvall(false);
  satt({ sasong: "host", jul: "1" });
  assert.equal(kropp.material.id, vald, "den gula konturen är kvar när utsikten byts");
  satt({ sasong: "vinter", jul: "1" });
  scen.ruta(0.1, 100);
  assert.notEqual(grupp.position.x, x);
  assert.equal(`${bild(scen) === fore} ${blinkar(scen).length} ${blinkar(scen)[0].material.id === lampa}`, "true 1 true");
  scen.markera(null);
  assert.equal(`${kropp.material.id === vanlig} ${bild(scen) === fore} ${blinkar(scen).length}`, "true true 1");
  scen.visaFonster(null);
  assert.equal(grupp.visible && !!fonstret(scen).plats, false, "inget fönster, ingen slinga");
});

test("tio öppningar med säsongen på lämnar inget kvar: former, material, bilder eller lyssnare", () => {
  const kvar = new Set();
  let bilder = 0;
  for (let i = 0; i < 10; i++) {
    satt(LAGEN[i % LAGEN.length]);
    const { scen } = rigg.starta({ antal: 0, kvall: i % 2 === 0 });
    raknare(scen, kvar);
    satt(LAGEN[(i + 2) % LAGEN.length]);
    raknare(scen, kvar);
    bilder = Math.max(bilder, [...kvar].filter((r) => r.isTexture).length);
    assert.equal(lyssnar.size, 1);
    rigg.stang(scen);
    assert.equal(`${kvar.size} ${lyssnar.size}`, "0 0", `öppning ${i}`);
  }
  const { scen } = rigg.starta({ antal: 0 });
  raknare(scen, kvar);
  assert.equal(bilder, [...kvar].filter((r) => r.isTexture).length, "inga fler bilder på grafikkortet än utan säsong");
});
