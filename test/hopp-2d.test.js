// ============================================================================
// Havshoppet (#970): 2D-reserven och bytet till den mitt i spelet, hela spelet i Node.
// Kör: node --test test/hopp-2d.test.js
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { knappar, mount, rattI, rig, ritat, spel, starta, svara, svarade, text, till, vidVarjeTest } from "./helpers/hopp-rig.js";
import { HOPP } from "../src/hopp/hopp-tider.js";

vidVarjeTest();

const i2d = () => !!mount.querySelector(".hopp-2d") && !mount.querySelector("canvas.hopp-duk");
const tappa = () => mount.querySelector("canvas.hopp-duk").dispatchEvent(new Handelse("webglcontextlost"));
const lagra = (namn) => {
  const m = new Map();
  rig.fonster[namn] = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  return m;
};
/** Det eleven ser av läget. */
const syns = () => ({
  fraga: text(".hopp-fraga"), svar: knappar().map((k) => k.textContent).join(), raknare: text(".hopp-raknare"), rekord: text(".hopp-rekord"),
  biom: text(".hopp-varv"), flagga: !!spel.scen.bana.flagga, markerat: knappar().findIndex((k) => k.classList.contains("vald")), lage: spel.lage(),
  rutor: spel.scen.rutor().map((r) => [r.x, r.y, r.w].map(Math.round).join("/")).join(" "),
});

for (const platt of [false, true]) {
  test(`från start till varv 2 i ${platt ? "2D" : "3D"}, med plask före och efter 5 i varje biom`, () => {
    starta({ platt });
    const biom = [];
    for (let b = 0; b < 3; b++) {
      till("val");
      biom.push(text(".hopp-varv"));
      svara(true);
      svara(false);
      assert.match(text(".hopp-besked"), /Plask!.*om från 0 av 10/);
      for (let i = 0; i < 6; i++) svara(true);
      svara(false);
      assert.match(text(".hopp-besked"), /Plask!.*säkra flaket: 5 av 10/);
      till("val");
      assert.ok(spel.scen.bana.flagga, "flaggan står på startplattformen");
      for (let i = 0; i < 5; i++) svara(true);
    }
    till("val");
    assert.deepEqual([...biom, text(".hopp-varv")], ["Ishavet", "Sköldpaddslagunen", "Näckrosdammen", "Ishavet, varv 2"]);
    assert.equal(spel.spel.rekord, 30);
    assert.equal(i2d(), platt);
  });
}

test("tappad WebGL mitt i en fråga: frågan, svaren, markeringen, räknaren, säkra flaket, biomet och rekordet är kvar", () => {
  lagra("sessionStorage");
  starta();
  for (let i = 0; i < 16; i++) svara(true);
  svara(false); // rekord 16, tillbaka till det säkra flaket i biom 2
  till("val");
  rig.tangent("ArrowRight");
  rig.ruta(20);
  const fore = syns();
  assert.match(`${fore.biom} ${fore.raknare} ${fore.rekord}`, /Sköldpaddslagunen 5 av 10 Rekord 16/);
  assert.equal(fore.flagga, true);
  tappa();
  assert.ok(i2d());
  assert.deepEqual(syns(), fore);
  assert.equal(ritat.slappt, 1, "3D-scenen är släppt");
  assert.equal(rig.fonster.sessionStorage.getItem("pp:havshoppet:langsam"), null, "en tappad kontext säger inte att datorn är långsam");
  rig.tangent(" ");
  assert.equal(spel.lage(), "hopp");
  till("val");
  svara(false);
  assert.match(text(".hopp-besked"), /5 av 10|från 0/);
  till("val");
  for (let i = 0; i < 10; i++) svara(true);
  till("val");
  assert.equal(text(".hopp-varv"), "Näckrosdammen");
});

test("bytet mitt i ett hopp: hoppet fortsätter och räknas en gång", () => {
  starta();
  till("val");
  knappar()[rattI()].click();
  rig.ruta(Math.round((HOPP * 1000) / rig.steg / 2));
  const { x, z } = spel.scen.bana.fot;
  assert.ok(spel.scen.bana.lyft > 0.5 && Math.abs(z) > 1);
  tappa();
  assert.deepEqual([spel.scen.bana.fot.x, spel.scen.bana.fot.z, spel.lage()], [x, z, "hopp"]);
  till("val");
  assert.deepEqual(svarade, [true]);
});

test("en för långsam dator: 3D sänks till Låg och byts sedan mot 2D, och fliken minns det", () => {
  const m = lagra("sessionStorage");
  starta();
  till("val");
  const fore = text(".hopp-fraga");
  rig.steg = 100; // 10 bilder/s
  for (let i = 0; i < 200 && !i2d(); i++) rig.ruta();
  assert.ok(i2d());
  assert.equal(text(".hopp-fraga"), fore);
  assert.deepEqual([m.get("pp:havshoppet:niva"), m.get("pp:havshoppet:langsam")], ["0", "1"]);
  svara(true);
  assert.match(text(".hopp-raknare"), /1 av 10/);
});

test("prefers-reduced-motion i 2D: blocken och vattnet ligger still, lågt hopp, och biomet byts utan att figuren flyttas dit", () => {
  rig.fonster.matchMedia = () => ({ matches: true });
  for (const platt of [true, false]) {
    starta({ platt });
    till("val");
    const { bana } = spel.scen;
    const stilla = () => JSON.stringify([spel.scen.rutor().map((r) => [r.x, r.y].map(Math.round)), bana.hav, bana.plask]);
    const fore = stilla();
    rig.ruta(40);
    assert.equal(stilla(), fore);
    knappar()[rattI()].click();
    let topp = 0;
    while (spel.lage() === "hopp") { rig.ruta(); topp = Math.max(topp, bana.lyft); }
    assert.ok(topp > 0.3 && topp < 0.5, `${topp}`);
    for (let i = 0; i < 9; i++) svara(true);
    assert.match(text(".hopp-besked"), /Tio rätt!/);
    const plats = JSON.stringify(bana.fot);
    let sekunder = 0;
    while (spel.lage() !== "byt") { rig.ruta(); sekunder += rig.steg / 1000; assert.equal(bana.lyft, 0); assert.equal(JSON.stringify(bana.fot), plats); }
    assert.ok(sekunder > 1 && sekunder < 2);
    till("val");
    assert.equal(text(".hopp-varv"), "Sköldpaddslagunen");
    spel.stada();
  }
});

test("efter ett plask på mobilen: ✗ följer med kameran och täcker aldrig det rätta svaret", () => {
  for (const platt of [false, true]) for (const [r, v] of [[0, 1], [1, 0], [1, 2], [2, 1], [2, 3], [3, 2]]) {
    const fraga = { text: "7 × 5", alternativ: ["42", "30", "35", "28"].map((t, i) => ({ text: t, ratt: i === r })) };
    starta({ platt, kalla: { next: () => fraga, missad() {} } });
    mount.querySelector(".hopp").clientWidth = 358;
    svara(true);
    till("val");
    assert.ok(spel.scen.bana.kam.smal);
    knappar()[v].click();
    till("fel");
    const plats = (i) => knappar()[i].style.transform.match(/-?[\d.]+/g).map(Number);
    while (spel.lage() === "fel") {
      const [ax, ay] = plats(r), [bx, by] = plats(v);
      assert.ok(Math.abs(ax - bx) > 60 || Math.abs(ay - by) > 40, `${ax - bx}, ${ay - by}`);
      rig.ruta();
    }
    spel.stada();
  }
});

test("övergången till nästa biom tar ungefär 2 s", () => {
  starta({ platt: true });
  for (let i = 0; i < 10; i++) svara(true);
  const s = till("in");
  assert.ok(s > 1.5 && s < 2.2, `${s}`);
});

test("i 2D: tio block återanvänds, det som sjunkit göms, och Sluta städar", () => {
  starta({ platt: true });
  const saker = () => mount.querySelectorAll(".hopp-2d-sak");
  const antal = saker().length;
  for (let i = 0; i < 12; i++) svara(true);
  till("val");
  assert.equal(saker().length, antal);
  // fyra block, plattformen och figuren (ön har sjunkit)
  assert.equal(saker().filter((e) => e.style.display !== "none").length, 6);
  assert.equal(mount.querySelectorAll("svg").every((e) => e.getAttribute("aria-hidden") === "true"), true);
  mount.querySelector(".hopp-sluta").click();
  assert.equal(mount.children.length, 0);
  assert.equal(rig.lyssnare(rig.fonster) + rig.lyssnare(rig.doc) + rig.vantandeRutor(), 0);
});
