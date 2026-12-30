// ============================================================================
// Finare än skärmen (#980): en dator med gott om marginal ritar fler bildpunkter än skärmen har, så att
// kanterna blir jämna. Går det inte är det tillbaka till full skärpa, aldrig till den suddiga starten.
// Datorn och grafikkortet är påhittade. Före den här delen gäller test/tre-direkt-980.test.js.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { dator, lagret, minne, nyFlik, omgang, stark, vidVarjeTest, NYCKEL } from "./helpers/skarpa-rig.js";
import { finast, skarpast } from "../src/tre/skarpa-tak.js";

vidVarjeTest();

const FULLHD = [1656, 953], FINT = finast(1, 1656 * 953);
const snabbt = (punkter) => 0.3 + (0.7 * punkter) / 1e6;
const lagom = (punkter) => 0.5 + (3 * punkter) / 1e6; // full skärpa går bra, mer blir för dyrt

test("taket: högst dubbelt så tätt som skärmen, högst fyra miljoner bildpunkter, och aldrig en liten skillnad", () => {
  assert.equal(finast(1, 1102 * 768), 2);
  assert.equal(FINT, Math.sqrt(4e6 / (1656 * 953)));
  assert.ok(finast(1, 1656 * 1080) > 1.49);
  assert.equal(finast(1, 1920 * 1080), 1, "1,39 är för lite för att synas");
  assert.equal(finast(1, 2560 * 1440), 1, "för stor yta: skärmens egen");
  assert.equal(finast(1.25, 1272 * 762), 2);
  assert.equal(finast(2, 390 * 844), 2, "skärmen är redan tät");
  assert.equal(finast(3, 390 * 844), 2);
  for (const dpr of [0.5, 1, 1.25, 1.5, 2, 3]) for (const area of [3e5, 1e6, 2e6, 4e6, 9e6]) {
    assert.ok(finast(dpr, area) >= skarpast(dpr, area) && finast(dpr, area) <= 2);
  }
});

test("en stark dator: först full skärpa, sedan finare, och nästa omgång börjar där", () => {
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(20, stark(60));
  assert.deepEqual(o.logg.map(([, f]) => f), [1, Number(FINT.toFixed(3))]);
  assert.ok(o.logg[0][0] < 2000 && o.logg[1][0] < 6000, JSON.stringify(o.logg));
  o.slut();
  assert.equal(omgang({ yta: FULLHD, kort: snabbt }).faktor, FINT);
});

test("räcker marginalen bara till full skärpa ritas aldrig mer, och bildtakten rörs inte", () => {
  const o = omgang({ yta: FULLHD, kort: lagom }).spela(300, stark(60));
  assert.deepEqual([o.faktor, o.logg.length, o.sankningar], [1, 1, 0]);
  assert.ok(o.matningar.length <= 14, String(o.matningar));
  o.slut();
});

test("ett inbyggt grafikkort som når full skärpa: den finare bilden ritas aldrig ens på prov", () => {
  const ritade = [];
  const inbyggt = (p) => { ritade.push(p); return 1.6 + (1.9 * p) / 1e6; }; // Intel ADL GT2: 4,6 ms i full skärpa
  const o = omgang({ yta: FULLHD, kort: inbyggt }).spela(300, stark(60));
  assert.equal(o.faktor, 1);
  assert.ok(Math.max(...ritade) < 1.6e6, String(ritade));
  o.slut();
});

test("stegen leder aldrig förbi skärmens täthet", () => {
  const o = omgang({ yta: FULLHD }).spela(120, stark(60));
  assert.equal(o.faktor, 1);
  o.nyYta([800, 500]);
  o.spela(30, stark(60));
  assert.equal(o.faktor, 1, "inte heller när ytan krymper");
});

test("för tungt trots mätningen: tillbaka till full skärpa inom två sekunder, aldrig lägre, få försök", () => {
  const d = (p) => (p > 2e6 ? 1000 / 40 : 1000 / 60);
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(3600, d);
  const [, ...efter] = o.logg;
  assert.ok(efter.every(([, f]) => f >= 1), JSON.stringify(o.logg));
  for (let i = 0; i + 1 < efter.length; i += 2) assert.ok(efter[i][1] > 1 && efter[i + 1][1] === 1 && efter[i + 1][0] - efter[i][0] < 2400, JSON.stringify(efter));
  assert.ok(o.sankningar >= 1 && o.sankningar <= 6, String(o.sankningar));
  assert.deepEqual([o.faktor, minne().last, o.handelser], [1, false, []]);
  o.slut();
  const igen = omgang({ yta: FULLHD, kort: snabbt });
  assert.equal(igen.faktor, 1, "nästa omgång börjar på det som håller");
});

test("blir den finare bilden för tung senare: till full skärpa, inte till starten", () => {
  let varm = false;
  const d = (p) => (varm && p > 2e6 ? 1000 / 20 : 1000 / 60);
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(30, d);
  assert.equal(o.faktor, FINT);
  varm = true;
  o.logg.length = 0;
  o.spela(30, d);
  assert.ok(o.logg.every(([, f]) => f >= 1) && o.logg[0][1] === 1, JSON.stringify(o.logg));
  assert.equal(minne().last, false);
});

test("kraschar fliken i det finare försöket: full skärpa är kvar, men inget mer provas", () => {
  const o = omgang({ yta: FULLHD, kort: snabbt });
  for (let i = 0; i < 2000 && o.faktor <= 1; i++) o.ruta(1000 / 60);
  assert.equal(minne().krasch, true);
  const igen = omgang({ yta: FULLHD, kort: snabbt }).spela(60, stark(60));
  assert.deepEqual([igen.faktor, igen.hojningar], [1, 0]);
});

test("WebGL tappas i den finare bilden: nästa omgång har full skärpa kvar", () => {
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(20, stark(60));
  assert.equal(o.faktor, FINT);
  o.tappa();
  o.slut();
  const igen = omgang({ yta: FULLHD, kort: snabbt }).spela(60, stark(60));
  assert.deepEqual([igen.faktor, igen.hojningar], [1, 0]);
});

test("nivån Låg och en dator som är långsam på grunden får aldrig mer", () => {
  assert.equal(omgang({ yta: FULLHD, niva: 0, kort: snabbt }).spela(60, stark(60)).hojningar, 0);
  nyFlik();
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(60, dator({ hz: 60, fast: 20 }));
  assert.equal(o.matningar.length, 0);
  assert.ok(o.faktor <= 1, "stegen, men aldrig förbi skärmens täthet");
  lagret.delete(NYCKEL);
});
