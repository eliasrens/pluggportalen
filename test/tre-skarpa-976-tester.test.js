// ============================================================================
// Testarens egna prov av skärpan (#976): andra bildtider än i tre-skarpa-976.test.js. Ojämna
// tider, enstaka långa bilder, fart nära gränsen, fart som beror på antalet bildpunkter,
// pauser och byten mitt i ett försök, och omladdning.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { minne, nyFlik, omgang, rig, vidVarjeTest } from "./helpers/skarpa-rig.js";
import { skapaVakt as gamlaVakten } from "./fixtures/vakt-fore-976.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { ytfaktor } from "../src/tre/niva.js";
import { skapaVakt } from "../src/tre/vakt.js";

vidVarjeTest();

const GRUND = ytfaktor(1, 1, 1920, 1080);
const START = 1920 * 1080 * GRUND ** 2;
/** Tidsåtgång med brus av två slag och en skärm som ibland (synk) bara visar hela bilder. */
const maskin = ({ hz, ms, fast, synk, brus, hack = 0, fro }) => {
  const slump = rng(fro), takt = 1000 / hz;
  let skuld = 0;
  return (p) => {
    let kostar = ms * (fast + ((1 - fast) * p) / START) * (1 + brus * (slump() + slump() - 1));
    if (slump() < hack) kostar += 60 + 200 * slump();
    if (kostar <= takt) return takt;
    if (synk) return Math.ceil(kostar / takt - 1e-9) * takt;
    const rutor = Math.floor((kostar + skuld) / takt);
    skuld = kostar + skuld - rutor * takt;
    return Math.max(1, rutor) * takt;
  };
};
const efterForstaSankning = (logg, start) => {
  let forra = start, sankt = false;
  for (const [, f] of logg) {
    if (f > forra && sankt) return false;
    if (f < forra) sankt = true;
    forra = f;
  }
  return true;
};

test("600 slumpade datorer i fem minuter: aldrig upp efter en sänkning, och aldrig lägre nivå än förut", () => {
  const slump = rng(1), HZ = [30, 50, 60, 75, 120];
  let hojda = 0, orkade = 0;
  for (let i = 0; i < 600; i++) {
    const hz = HZ[i % 5];
    const m = { hz, ms: 1000 / (12 + 100 * slump()), fast: slump(), synk: slump() < 0.5, brus: 0.4 * slump(), hack: slump() < 0.3 ? 0.01 * slump() : 0, fro: i + 2 };
    const [fore, efter] = [gamlaVakten, skapaVakt].map((vakten) => {
      nyFlik();
      const o = omgang({ vakten }).spela(300, maskin(m));
      o.slut();
      return o;
    });
    const namn = `${JSON.stringify(m)} ${JSON.stringify(efter.logg)} före ${JSON.stringify(fore.handelser)} efter ${JSON.stringify(efter.handelser)}`;
    assert.ok(efterForstaSankning(efter.logg, GRUND), namn);
    assert.ok(efter.faktor <= 1 && (efter.handelser.length || efter.faktor >= GRUND - 1e-9), namn);
    if (!fore.handelser.length) assert.deepEqual(efter.handelser, [], namn);
    if (efter.hojningar) hojda++;
    if (efter.faktor === 1) orkade++;
  }
  assert.ok(hojda > 100 && orkade > 20, `${hojda} höjda, ${orkade} till 1: proven når båda sidor`);
});

test("exakt samma bildtider: en dator som aldrig höjs får samma händelser vid samma millisekund", () => {
  const slump = rng(77);
  let sankta = 0;
  for (let i = 0; i < 200; i++) {
    const bas = 6 + 21 * slump(), ryck = slump();
    const tider = [];
    for (let t = 0; t < 180000;) { const ms = (1000 / bas) * (1 + ryck * (slump() - 0.5)) + (slump() < 0.01 ? 400 * slump() : 0); tider.push(ms); t += ms; }
    const [fore, efter] = [gamlaVakten, skapaVakt].map((vakten) => {
      nyFlik();
      const o = omgang({ vakten });
      tider.forEach((ms, n) => {
        if (o.reserv) return;
        if (n === 200) rig.doc.dispatchEvent(new Handelse("visibilitychange"));
        if (n === 500) o.nyYta([1366, 768]);
        o.ruta(ms, n > 300 && n < 340);
      });
      o.slut();
      return o;
    });
    if (efter.hojningar) continue;
    if (fore.handelser.length) sankta++;
    assert.deepEqual(efter.handelser, fore.handelser, `bas ${bas}`);
    assert.equal(efter.faktor, fore.faktor);
  }
  assert.ok(sankta > 50, String(sankta));
});

test("28–35 bilder/s på en skärm på 60 Hz, med och utan brus: högst ett försök, kvar på dagens upplösning och nivå", () => {
  let langst = 0;
  for (let fps = 28; fps <= 35; fps += 0.25) for (const brus of [0, 0.1, 0.3]) for (const synk of [true, false]) for (const fast of [0.1, 0.4]) {
    nyFlik();
    const o = omgang().spela(300, maskin({ hz: 60, ms: 1000 / fps, fast, synk, brus, fro: 5 }));
    const namn = `${fps} brus ${brus} synk ${synk} fast ${fast}: ${JSON.stringify([o.logg, o.handelser])}`;
    assert.ok(o.hojningar <= 1, namn);
    if (o.hojningar && o.faktor <= GRUND) langst = Math.max(langst, o.logg[1][0] - o.logg[0][0]);
    // synk kan ge 20 bilder/s redan på dagens upplösning: då gäller vägen från förut.
    nyFlik();
    const fore = omgang({ vakten: gamlaVakten }).spela(300, maskin({ hz: 60, ms: 1000 / fps, fast, synk, brus, fro: 5 }));
    if (!fore.handelser.length) assert.deepEqual(o.handelser, [], namn);
  }
  assert.ok(langst < 2600, `${langst} ms`);
});

test("ett misslyckat försök, sedan mycket långsamt: inga sekunder från försöket räknas", () => {
  for (const hz of [30, 50, 60, 75, 120]) for (const fps of [3, 10, 20]) {
    nyFlik();
    const o = omgang();
    while (!o.hojningar) o.ruta(1000 / hz);
    const upp = o.nu;
    while (!o.sankningar) { o.ruta(1000 / fps); assert.ok(o.nu - upp < 3500, "går tillbaka"); }
    const ner = o.nu;
    assert.deepEqual([o.handelser, o.faktor, minne().last], [[], GRUND, true]);
    while (!o.handelser.length) { o.ruta(1000 / fps); assert.ok(o.nu - ner < 9000); }
    assert.ok(o.nu - ner >= 3900, `${hz} Hz, ${fps}: ${o.nu - ner}`);
    o.spela(60, 60);
    assert.equal(o.hojningar, 1);
    o.slut();
  }
});

// Går skärmen under 54 Hz efter en klarad höjning (60 → 50, eller webbläsarens energispar på 30) höjs inget mer:
// bilden stannar där den är eller går till grunden. Bara det trygga i det fallet provas här.
test("skärmen byter takt mitt i spelet, åt båda håll: ingen nivå sänks, och 60 Hz eller mer når 1 om den inte är låst", () => {
  const HZ = [30, 50, 60, 75, 120];
  for (const a of HZ) for (const b of HZ) for (const nar of [2, 4.5, 6, 40]) {
    if (a === b) continue;
    nyFlik();
    const o = omgang().spela(nar, a).spela(90, b);
    const namn = `${a} → ${b} Hz efter ${nar} s: ${JSON.stringify(o.logg)}`;
    assert.deepEqual(o.handelser, [], namn);
    if (b >= 60) assert.ok(o.faktor === 1 || minne().last, namn);
    assert.ok(efterForstaSankning(o.logg, GRUND), namn);
    o.slut();
  }
});

test("fråga öppen eller dold flik mitt i försöket: pausen döms inte, och försöket avgörs efteråt", () => {
  for (const satt of ["fråga", "dold"]) {
    nyFlik();
    const o = omgang();
    while (!o.hojningar) o.ruta(1000 / 60);
    o.spela(0.8, 60);
    if (satt === "fråga") o.spela(30, 4, true);
    else {
      rig.doc.dispatchEvent(new Handelse("visibilitychange"));
      o.nu += 600000;
      rig.doc.dispatchEvent(new Handelse("visibilitychange"));
    }
    o.spela(60, 60);
    assert.deepEqual([o.faktor, o.sankningar, o.handelser, minne().last], [1, 0, [], false], satt);
    o.slut();
  }
});

test("helskärm av och på 40 gånger under försöken: aldrig fler bildpunkter än klarat, och ingen sänkt nivå", () => {
  const o = omgang();
  for (let i = 0; i < 40; i++) {
    o.spela(3.6, 60);
    const klarat = minne()?.punkter ?? 0, yta = i % 2 ? [1366, 768] : [1920, 1080];
    o.nyYta(yta, i % 3 ? "helskarm" : "resize");
    const grund = yta[0] * yta[1] * ytfaktor(1, 1, ...yta) ** 2;
    assert.ok(o.punkter() <= Math.max(klarat, grund) + 1, `${i}: ${o.punkter()} mot ${klarat}`);
    o.spela(1.4, 5);
  }
  assert.deepEqual(o.handelser, []);
  o.slut();
});

test("omladdad flik: börjar på det klarade, och ett försök som pågick provas inte igen", () => {
  const o = omgang();
  while (o.hojningar < 2) o.ruta(1000 / 60);
  const klarat = minne().punkter;
  assert.ok(klarat > 0 && o.punkter() > klarat);
  // Omladdning: ingen stada().
  const igen = omgang();
  assert.ok(Math.abs(igen.punkter() - klarat) < 1);
  igen.spela(60, 60);
  assert.equal(igen.hojningar, 0);
});

test("sessionStorage som kastar: spelet går, och låset gäller ändå i omgången", () => {
  const kasta = () => { throw new Error("spärrat"); };
  rig.fonster.sessionStorage = { getItem: kasta, setItem: kasta, removeItem: kasta };
  const o = omgang();
  assert.equal(o.faktor, GRUND);
  while (!o.hojningar) o.ruta(1000 / 60);
  o.spela(3, 10);
  o.spela(120, 60);
  assert.deepEqual([o.hojningar, o.faktor], [1, GRUND]);
  o.slut();
});

test("tappad WebGL på en höjd bild: 2D-reserven en gång, och nästa omgång börjar på dagens upplösning", () => {
  const o = omgang().spela(40, 60);
  assert.equal(o.faktor, 1);
  o.tappa();
  assert.deepEqual(o.handelser.map(([h]) => h), ["2D"]);
  o.slut();
  const igen = omgang().spela(60, 60);
  assert.deepEqual([igen.faktor, igen.hojningar], [GRUND, 0]);
  igen.slut();
});

// --- En bildruta som fastnar: provet görs om en gång (75a3e512) ---------------------------------

test("28–35 bilder/s med slumpade frysningar: högst ett försök, låst efteråt, och inget av försöket räknas mot Låg", () => {
  let forsok = 0;
  for (let fps = 28; fps <= 35; fps += 0.5) for (const synk of [true, false]) for (const var_ of [1, 3, 10, 30]) for (let fro = 1; fro <= 6; fro++) {
    nyFlik();
    const m = maskin({ hz: 60, ms: 1000 / fps, fast: 0.2, synk, brus: 0.1, fro }), slump = rng(fro + 50);
    const o = omgang().spela(300, (p) => { const t = m(p); return slump() < t / 1000 / var_ ? 300 : t; });
    o.slut();
    const namn = `${fps} ${synk} var ${var_} s, frö ${fro}: ${JSON.stringify([o.logg, o.handelser])}`;
    assert.ok(o.hojningar <= 1, namn);
    if (o.hojningar) {
      forsok++;
      assert.equal(o.logg.length, 2, namn);
      assert.ok(o.logg[1][0] - o.logg[0][0] < 4500, namn);
      assert.equal(o.faktor <= GRUND, true, namn);
      const lag = o.handelser[0];
      if (lag && lag[1] > o.logg[1][0]) assert.ok(lag[1] - o.logg[1][0] >= 3900, namn);
    }
  }
  assert.ok(forsok > 20, String(forsok));
});

test("långsamhet som kommer som en lång bildruta i sekunden på det höjda steget: klaras aldrig", () => {
  for (const hz of [30, 50, 60, 75, 120]) for (const lang of [200, 260, 300, 500, 800]) for (let fas = 0; fas < 1; fas += 0.1) {
    nyFlik();
    const o = omgang();
    let nasta = null;
    o.spela(120, (p) => {
      if (p < START + 1) return 1000 / hz;
      nasta ??= o.nu + fas * 1000;
      if (o.nu < nasta) return 1000 / hz;
      nasta += 1000;
      return lang;
    });
    const namn = `${hz} Hz, ${lang} ms, fas ${fas.toFixed(1)}: ${JSON.stringify(o.logg)}`;
    assert.deepEqual([o.hojningar, o.faktor, minne().last, o.handelser], [1, GRUND, true, []], namn);
    assert.ok(o.logg[1][0] - o.logg[0][0] < 5000, namn);
    o.slut();
  }
});
