// ============================================================================
// Skärpan (#976): en enda bildruta som fastnar mitt i ett försök får inte låsa en stark dator
// på en suddig bild, och en långsam dator går tillbaka lika fort som förut även om den
// också har långa bildrutor. Datorn är påhittad (helpers/skarpa-rig.js).
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { dator, glesare, minne, nyFlik, ojamnDator, omgang, stark, vidVarjeTest } from "./helpers/skarpa-rig.js";
import { ytfaktor } from "../src/tre/niva.js";

vidVarjeTest();

const GRUND = ytfaktor(1, 1, 1920, 1080);

/** Kör fram till den första höjningen. */
function tillHojning(d) {
  nyFlik();
  const o = omgang();
  while (!o.hojningar && o.nu < 60000) o.ruta(d(o.punkter()));
  assert.equal(o.hojningar, 1);
  return o;
}

test("en bildruta fastnar någonstans i försöket: datorn når ändå full skärpa", () => {
  for (const hz of [30, 50, 60, 75, 120]) for (const frysning of [150, 260, 300, 400, 700]) {
    for (let efter = 0; efter <= 2.2; efter += 0.05) {
      const d = stark(hz), o = tillHojning(d);
      o.spela(efter, d);
      o.ruta(frysning);
      o.spela(60, d);
      assert.deepEqual([o.faktor, o.sankningar, minne().last], [1, 0, false], `${hz} Hz, ${frysning} ms efter ${efter.toFixed(2)} s`);
      assert.deepEqual(o.handelser, []);
      o.slut();
    }
  }
});

test("bara en gång per försök: fastnar bilden igen går det tillbaka, och ett nytt försök kommer efter 5 s", () => {
  const d = stark(60), o = tillHojning(d);
  o.spela(0.6, d);
  o.ruta(300);
  o.spela(1.1, d);
  assert.equal(o.sankningar, 0);
  o.ruta(400);
  o.spela(4, d);
  assert.deepEqual([o.faktor, o.sankningar, minne().last, o.handelser], [GRUND, 1, true, []]);
  o.spela(20, d);
  assert.deepEqual([o.faktor, o.sankningar, minne().last, o.handelser], [1, 1, false, []]);
  o.slut();
});

test("en långsam dator med långa bildrutor: tillbaka lika fort som utan, låst, och aldrig Låg eller 2D", () => {
  // Klarar 60 bilder/s på dagens upplösning men inte på nästa steg.
  const lagom = { hz: 60, fast: 2, perMiljon: 28 };
  for (const frysning of [0, 150, 300, 700]) for (let efter = 0; efter <= 1; efter += 0.05) {
    const d = dator(lagom), o = tillHojning(d);
    o.spela(efter, d);
    if (frysning && !o.sankningar) o.ruta(frysning);
    o.spela(120, d);
    const namn = `${frysning} ms efter ${efter.toFixed(2)} s: ${JSON.stringify(o.logg)}`;
    assert.deepEqual([o.faktor, o.hojningar, o.sankningar, minne().last], [GRUND, 4, 4, true], namn); // efter 5, 20 och 80 s
    assert.ok(glesare(o.logg, GRUND), namn);
    assert.ok(o.logg[1][0] - o.logg[0][0] < 1400 + frysning, namn);
    assert.deepEqual(o.handelser, [], namn);
    o.slut();
  }
});

test("28–35 bilder/s och en bildruta som fastnar var nionde sekund: högst ett försök, på 2,6 s plus frysningen", () => {
  const start = 1920 * 1080 * GRUND ** 2;
  let forsok = 0, langst = 0;
  for (let fps = 28; fps <= 35; fps += 0.5) for (const jamn of [true, false]) for (let fas = 0; fas < 9; fas += 0.25) {
    nyFlik();
    const ms = (p) => (1000 / fps) * (0.2 + (0.8 * p) / start);
    const d = jamn ? ms : ojamnDator(60, ms);
    const o = omgang();
    let nasta = fas * 1000;
    // I olika faser, så att den hamnar på alla ställen i försöket. Det börjar tidigast efter sju sekunder.
    o.spela(300, (p) => {
      if (o.nu < nasta) return d(p);
      nasta += 9000;
      return 300;
    });
    const namn = `${fps}, ${jamn}, ${fas}: ${JSON.stringify(o.logg)}`;
    assert.ok(o.hojningar <= 1 && o.faktor === GRUND, namn);
    if (o.hojningar) {
      forsok++;
      langst = Math.max(langst, o.logg[1][0] - o.logg[0][0]);
    }
    assert.deepEqual(o.handelser, [], namn);
    o.slut();
  }
  assert.ok(forsok > 50, `${forsok} försök provade`);
  assert.ok(langst <= 2600 + 300, `${langst} ms`);
});
