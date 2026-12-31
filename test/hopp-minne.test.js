// ============================================================================
// Havshoppet (#970): inget växer medan man spelar, varken i 3D eller 2D, och inget blir
// kvar efteråt. Kör: node --test test/hopp-minne.test.js
//
// Jämför bara ANTAL och NAMN här. Skiljer sig två listor med three-objekt åt beskriver
// assert dem rad för rad, och det äter flera GB minne innan testet hinner bli rött.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { renderare } from "./helpers/tre-rig.js";
import { T, mount, rig, ritat, spel, starta, svara, till, vidVarjeTest } from "./helpers/hopp-rig.js";

vidVarjeTest();

test("inget nytt byggs under spelet, och stada släpper allt, också biomen som inte syns", () => {
  // Jämför bara antal och namn: skiljer sig listor med three-objekt åt äter assert flera GB på att beskriva dem (#970).
  const sedda = new Set(); // allt som någon gång har ritats
  const rit = renderare(ritat);
  const raknande = {
    ...rit,
    render(scen, kamera) {
      scen.traverse((o) => { if (o.isMesh) for (const r of [o.geometry, o.material, o.material.map]) if (r) sedda.add(r); });
      rit.render(scen, kamera);
    },
  };
  /** three numrerar allt som skapas: hur många av varje sort finns det hittills? */
  const skapade = () => [new T.BufferGeometry().id, new T.Material().id, new T.Texture().id];
  starta({ skapaRenderare: () => raknande });
  till("val");
  const antal = sedda.size, fore = skapade();
  for (let i = 0; i < 32; i++) svara(true);
  svara(false);
  till("val");
  assert.equal(spel.spel.klarade, 3, "ett helt varv, alla biom har synts");
  assert.equal(sedda.size, antal);
  assert.equal(skapade().map((n, i) => n - fore[i]).join(), "1,1,1", "bara mätningens egna");
  const kvar = new Set(sedda);
  for (const r of sedda) r.addEventListener("dispose", () => kvar.delete(r));
  spel.stada();
  assert.equal([...kvar].map((r) => r.type ?? r.constructor.name).join(), "");
  assert.equal(ritat.slappt, 1);
  assert.equal(rig.vantandeRutor(), 0);
  assert.equal(rig.lyssnare(rig.fonster) + rig.lyssnare(rig.doc), 0);
  assert.equal(mount.children.length, 0);
});

setFlagsFromString("--expose-gc");
const stadaMinnet = runInNewContext("gc");

/** Allt i sidan, och allt på det använda minnet efter en städning. */
function matt() {
  let noder = 0;
  const ga = (n) => { noder++; n.childNodes.forEach(ga); };
  ga(mount);
  stadaMinnet();
  return {
    noder, lyssnare: rig.lyssnare(rig.fonster) + rig.lyssnare(rig.doc), kb: Math.round(process.memoryUsage().heapUsed / 1024),
    three: [new T.BufferGeometry().id, new T.Material().id, new T.Texture().id, new T.Object3D().id],
  };
}

for (const platt of [false, true]) {
  test(`240 frågor över sju varv i ${platt ? "2D" : "3D"}: sidan, three-objekten och minnet står still`, (t) => {
    // Samma 24 frågor om och om igen, så att det är samma svar på skärmen vid varje mätning.
    const fragor = Array.from({ length: 24 }, (_, i) => ({ text: `${i} × 1`, alternativ: [0, 1, 2, 3].map((d) => ({ text: String(i + d), ratt: d === i % 4 })) }));
    let n = 0;
    starta({ platt, kalla: { next: () => fragor[n++ % 24], missad() {} } });
    const ett = (i) => svara(i % 12 !== 3); // vart tolfte är fel
    const matningar = [];
    for (let i = 0; i < 264; i++) {
      ett(i);
      if (i % 24 === 23) { till("val"); matningar.push({ fraga: i + 1, biom: spel.spel.klarade, ...matt() }); }
    }
    for (const m of matningar) t.diagnostic(JSON.stringify(m));
    const forst = matningar[0], sist = matningar.at(-1);
    assert.equal(sist.fraga - forst.fraga, 240);
    assert.ok(sist.biom - forst.biom >= 9, `${sist.biom - forst.biom} biom`);
    for (const m of matningar) {
      assert.equal(m.noder, matningar.find((f) => f.biom % 3 === m.biom % 3).noder, "lika många varje gång man är i samma biom");
      assert.equal(m.lyssnare, forst.lyssnare);
    }
    // Varje mätning skapar själv ett objekt av varje sort.
    assert.equal(sist.three.map((id, i) => id - forst.three[i]).join(), "10,10,10,10");
    const varvEtt = matningar[2]; // då är allt laddat och igång
    assert.ok(sist.kb - varvEtt.kb < 1024, `${varvEtt.kb} → ${sist.kb} kB`);
  });
}

test("en yta utan mått hänger inte spelet: svaren får minsta storleken", () => {
  starta();
  mount.querySelector(".hopp").clientHeight = NaN;
  mount.querySelector(".hopp-topp").offsetHeight = NaN;
  svara(true);
  till("val");
  assert.equal(mount.querySelector(".hopp-svar-lager").style.fontSize, "28px");
});
