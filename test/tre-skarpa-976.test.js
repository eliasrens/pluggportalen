// ============================================================================
// Skärpan i 3D-spelen (#976): fler bildpunkter på en dator som orkar, och exakt samma väg
// som före ändringen på en som inte orkar. Vakten och skärpan är de riktiga, datorn är
// påhittad (helpers/skarpa-rig.js). Scenerna: tre-skarpa-scener-976.test.js.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { NYCKEL, dator, glesare, lagret, minne, nyFlik, ojamnDator, omgang, rig, stark, vidVarjeTest } from "./helpers/skarpa-rig.js";
import { skapaVakt as gamlaVakten } from "./fixtures/vakt-fore-976.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { ytfaktor } from "../src/tre/niva.js";
import { skarpast } from "../src/tre/skarpa.js";
import { skapaVakt } from "../src/tre/vakt.js";

vidVarjeTest();

const YTOR = [[1366, 768], [1920, 1080]];

// --- Upp ---------------------------------------------------------------------------------

test("en dator som orkar når faktor 1 i båda storlekarna, på 30, 50, 60, 75, 120 och 144 Hz", () => {
  for (const [w, h] of YTOR) for (const hz of [30, 50, 60, 75, 120, 144]) {
    nyFlik();
    const o = omgang({ yta: [w, h] });
    assert.equal(o.faktor, ytfaktor(1, 1, w, h), "börjar på dagens upplösning");
    o.spela(60, stark(hz));
    assert.equal(o.faktor, 1, `${w}×${h}, ${hz} Hz`);
    assert.deepEqual([o.sankningar, o.handelser, minne().last], [0, [], false]);
    const tid = o.logg.at(-1)[0] / 1000;
    assert.ok(tid < (hz === 30 ? 30 : 17), `${w}×${h}, ${hz} Hz: ${tid} s`);
    o.slut();
  }
});

test("takterna behöver inte vara jämna: tappade bildrutor och klockor som avrundar till hela ms", () => {
  for (const hz of [30, 50, 60, 75, 120, 144, 165, 240]) {
    nyFlik();
    const o = omgang(), slump = rng(4);
    let exakt = 0;
    while (o.nu < 60000) {
      exakt += (1000 / hz) * (slump() < 0.03 ? 2 : 1);
      o.ruta(Math.round(exakt) - o.nu);
    }
    assert.equal(o.faktor, 1, `${hz} Hz`);
    o.slut();
  }
});

test("mot skärmens egen täthet, med ett tak för minnet, och aldrig fler bildpunkter än skärmen har", () => {
  const klart = (yta, dpr) => { nyFlik(); const o = omgang({ yta, dpr }).spela(90, stark(60)); o.slut(); return o.faktor; };
  assert.equal(klart([1366, 768], 1.25), 1.25);
  assert.equal(klart([800, 500], 2), 2);
  assert.equal(klart([800, 500], 3), 2);
  assert.equal(klart([1920, 1080], 1.5), Math.sqrt(4e6 / (1920 * 1080)), "högst fyra miljoner bildpunkter");
  assert.equal(skarpast(2, 3840 * 2160), 1, "men alltid upp till en per CSS-bildpunkt");
  assert.equal(klart([2732, 1536], 0.5), 0.5, "utzoomat: skärmen har inte fler");
});

test("ingen höjning mitt i ett hopp: den väntar på ett lugnt ögonblick", () => {
  const o = omgang();
  o.spela(10, stark(60), false, false);
  assert.equal(o.hojningar, 0);
  o.ruta(1000 / 60);
  assert.equal(o.hojningar, 1);
  o.slut();
});

// --- Tillbaka, och ingen pendling ---------------------------------------------------------

test("sjunker farten: tillbaka till steget innan inom två sekunder, och allt längre till nästa försök", () => {
  // Klarar 60 bilder/s upp till ungefär en miljon bildpunkter.
  const d = dator({ hz: 60, fast: 2, perMiljon: 14.5 });
  const o = omgang().spela(300, d);
  assert.ok(o.sankningar >= 2 && o.sankningar <= 4 && glesare(o.logg, ytfaktor(1, 1, 1920, 1080)), JSON.stringify(o.logg));
  const [klarat, forsok, tillbaka] = o.logg.slice(-3);
  assert.equal(tillbaka[1], klarat[1]);
  assert.ok(forsok[1] > klarat[1]);
  assert.ok(tillbaka[0] - forsok[0] < 2000, `${tillbaka[0] - forsok[0]} ms`);
  assert.deepEqual([o.handelser, minne().last], [[], true]);
  const kvar = o.faktor;

  // Väntan gäller efter ny storlek, helskärm och i en ny omgång. Då börjar bilden på det som är klarat.
  o.nyYta([1366, 768]);
  o.spela(60, d);
  o.nyYta([1920, 1080], "helskarm");
  o.spela(60, d);
  assert.equal(o.faktor, kvar);
  o.slut();
  const igen = omgang();
  assert.equal(igen.faktor, kvar);
  igen.spela(60, stark(60));
  assert.deepEqual([igen.faktor, igen.logg], [kvar, []], "inte ens om datorn blir snabbare");
  igen.spela(1500, stark(60));
  assert.equal(igen.faktor, 1, "men till slut");
  igen.slut();
  nyFlik();
  assert.ok(omgang().faktor < kvar);
});

test("fem minuter med fart nära gränsen: allt längre mellan försöken, aldrig Låg eller 2D", () => {
  for (const hz of [30, 50, 60, 75, 120]) for (let perMiljon = 2; perMiljon < 40; perMiljon += 1.5) for (const brus of [0, 0.15]) {
    nyFlik();
    const d = dator({ hz, fast: 1, perMiljon, brus });
    const gammal = omgang({ vakten: gamlaVakten }).spela(300, d);
    nyFlik();
    const o = omgang().spela(300, d);
    const namn = `${hz} Hz, ${perMiljon} ms per miljon, brus ${brus}: ${JSON.stringify(o.logg)}`;
    assert.ok(glesare(o.logg, ytfaktor(1, 1, 1920, 1080)), namn);
    if (!gammal.handelser.length) assert.deepEqual(o.handelser, [], namn);
    gammal.slut();
    o.slut();
  }
});

test("liten marginal, 28–35 bilder/s: högst ett kort försök, och aldrig Låg eller 2D för den sakens skull", () => {
  const start = 1920 * 1080 * ytfaktor(1, 1, 1920, 1080) ** 2;
  for (let fps = 28; fps <= 35; fps += 0.5) for (const jamn of [true, false]) {
    nyFlik();
    const ms = (p) => (1000 / fps) * (0.2 + (0.8 * p) / start); // så många bilder/s på dagens upplösning
    const d = jamn ? ms : ojamnDator(60, ms);
    const o = omgang().spela(300, d);
    assert.ok(o.hojningar <= 1 && o.faktor === ytfaktor(1, 1, 1920, 1080), `${fps}: ${JSON.stringify(o.logg)}`);
    if (o.hojningar) assert.ok(o.logg[1][0] - o.logg[0][0] < 2600, `${fps}: ${JSON.stringify(o.logg)}`);
    assert.deepEqual(o.handelser, [], String(fps));
    o.slut();
  }
});

test("ett klarat steg som blir för tungt senare: neråt steg för steg, och ingen pendling", () => {
  const o = omgang().spela(40, stark(60));
  assert.equal(o.faktor, 1);
  o.logg.length = 0;
  o.spela(120, dator({ hz: 60, fast: 2, perMiljon: 14.5 }));
  assert.ok(o.logg[0][1] < 1 && o.logg.length <= 9 && glesare(o.logg, 1), JSON.stringify(o.logg));
  assert.ok(o.faktor > ytfaktor(1, 1, 1920, 1080));
  assert.deepEqual([o.handelser, minne().last], [[], true]);
  o.slut();
});

test("skärmen går ner från 120 till 60 Hz mitt i spelet: skärpan är kvar, och det går att höja vidare", () => {
  const o = omgang({ yta: [1000, 600] }).spela(40, stark(120)).spela(60, stark(60));
  assert.deepEqual([o.faktor, o.sankningar], [1, 0]);
  o.nyYta([1920, 1080], "helskarm");
  assert.ok(o.faktor < 1);
  o.spela(30, stark(60));
  assert.deepEqual([o.faktor, o.sankningar], [1, 0]);
  o.slut();
});

test("ett fönster som ändras om och om igen: höjningen ger upp för den omgången", () => {
  const o = omgang();
  for (let i = 0; i < 60; i++) {
    o.spela(5, 60);
    o.nyYta([1920, 1080]);
  }
  assert.ok(o.hojningar <= 3, String(o.hojningar));
  assert.equal(minne().last, false);
  o.slut();
});

// --- Den långsamma datorn: samma väg som före ändringen ---------------------------------------

test("samma bildtider genom den gamla och den nya vakten: samma nivå och 2D vid samma tid", () => {
  const slump = rng(975);
  const serier = {
    "Mellan i helskärm, uppmätt i #975": () => 16 + 2 * slump(),
    "Mellan på 1366×768, uppmätt i #975": () => 21 + 3 * slump(),
    "strax över gränsen": () => 24.5 + 2.5 * slump(),
    "långsam och sedan ännu långsammare": (s) => (s < 20 ? 20 : 8),
    "sjunker sakta": (s) => 27 - s / 4,
    "ojämn": () => 12 + 40 * slump() * slump(),
    "10 bilder/s": () => 10,
  };
  for (const [namn, fps] of Object.entries(serier)) {
    const tider = [];
    for (let t = 0; t < 120;) { const ms = 1000 / Math.max(2, fps(t)); tider.push(ms); t += ms / 1000; }
    for (const niva of [0, 1]) {
      const [fore, efter] = [gamlaVakten, skapaVakt].map((vakten) => {
        nyFlik();
        const o = omgang({ vakten, niva });
        for (const ms of tider) if (!o.reserv) o.ruta(ms);
        o.slut();
        return o;
      });
      assert.deepEqual(efter.handelser, fore.handelser, `${namn}, nivå ${niva}`);
      assert.deepEqual([efter.faktor, efter.hojningar], [fore.faktor, 0], `${namn}, nivå ${niva}`);
    }
  }
});

test("snabb först och långsam sedan: först dagens upplösning, sedan samma nivå och 2D som förut", () => {
  for (const [fps, slut] of [[20, ["nivå 0"]], [10, ["nivå 0", "2D"]]]) {
    const [fore, efter] = [gamlaVakten, skapaVakt].map((vakten) => {
      nyFlik();
      const o = omgang({ vakten }).spela(40, 60).spela(60, fps);
      o.slut();
      return o;
    });
    assert.deepEqual(fore.handelser.map(([h]) => h), slut);
    assert.deepEqual(efter.handelser.map(([h]) => h), slut);
    assert.equal(efter.faktor, fore.faktor);
    // Tre sekunder till dagens upplösning, och sedan en egen mätning från början.
    const senare = efter.handelser[0][1] - fore.handelser[0][1];
    assert.ok(senare > 3000 && senare < 6000, `${fps}: ${senare} ms senare`);
  }
});

test("långsamma sekunder efter en höjning räknas aldrig mot Låg eller 2D", () => {
  for (const fps of [20, 5]) {
    nyFlik();
    const o = omgang().spela(4.1, 60);
    assert.equal(o.hojningar, 1);
    while (!o.sankningar) o.ruta(1000 / fps);
    assert.deepEqual(o.handelser, []);
    // Tillbaka på dagens upplösning: en lugn sekund och sedan tre hela att gå på, som från början.
    const fran = o.nu;
    while (!o.handelser.length) o.ruta(1000 / fps);
    assert.ok(o.nu - fran > 3900, `${fps}: ${o.nu - fran} ms`);
    o.slut();
  }
});

// --- Pauser, storlekar och det fliken minns -----------------------------------------------------

test("en fråga eller ett byte av storlek mitt i försöket: inget döms på de sekunderna", () => {
  const d = stark(60);
  const o = omgang().spela(4.1, d);
  assert.equal(o.hojningar, 1);
  o.spela(20, 5, true);
  assert.deepEqual([o.sankningar, o.handelser], [0, []]);
  o.nyYta([1366, 768]);
  assert.equal(o.faktor, ytfaktor(1, 1, 1366, 768), "försöket avbröts direkt, inget är klarat");
  o.spela(1.4, 5);
  o.spela(30, d);
  assert.deepEqual([o.faktor, minne().last, o.handelser], [1, false, []]);
  o.slut();
});

test("ny storlek: aldrig fler bildpunkter än fliken har klarat, och samma skärpa tillbaka", () => {
  const o = omgang({ yta: [1000, 600] }).spela(30, stark(60));
  assert.equal(o.faktor, 1);
  for (const handelse of ["resize", "helskarm", null]) { // null: ytan växer utan att fönstret gör det
    o.nyYta([1920, 1080], handelse);
    assert.ok(o.punkter() <= 600000 + 1, String(o.punkter()));
    o.nyYta([1000, 600], handelse);
    assert.equal(o.faktor, 1);
  }
  o.nyYta([1920, 1080], "helskarm");
  o.spela(30, stark(60));
  assert.equal(o.faktor, 1);
  o.slut();
  assert.equal(omgang().faktor, 1, "nästa omgång börjar där");

  // Ytan krymper mitt i ett försök: det som redan är klarat glöms inte.
  nyFlik();
  const p = omgang().spela(7.5, 60);
  const klarat = minne().punkter;
  assert.ok(klarat > 0 && p.punkter() > klarat);
  p.nyYta([700, 500], null);
  p.spela(5, 60);
  assert.equal(minne().punkter, klarat);
  p.slut();
});

test("ett försök som aldrig dömdes: stängt spel får försöka igen, en krasch eller tappad WebGL inte", () => {
  let o = omgang().spela(4.1, 60);
  assert.deepEqual(minne(), { punkter: 0, takt: minne().takt, last: true, krasch: true }, "så länge försöket pågår");
  o.slut();
  assert.equal(minne().last, false);

  o = omgang().spela(4.1, 60);
  o.tappa();
  assert.equal(o.reserv, true);
  o.slut();
  assert.deepEqual([minne().punkter, minne().last], [0, true]);

  nyFlik();
  o = omgang();
  o.tappa();
  assert.equal(minne(), null, "på dagens upplösning säger en tappad kontext inget om skärpan");
});

test("trasigt eller spärrat minne: dagens upplösning, och spelet går", () => {
  for (const skrap of ["", "null", "{", "7", '{"punkter":-1,"takt":60}', '{"punkter":"x","takt":1}', "[]"]) {
    lagret.set(NYCKEL, skrap);
    assert.equal(omgang().faktor, ytfaktor(1, 1, 1920, 1080), skrap);
  }
  rig.fonster.sessionStorage = null;
  assert.equal(omgang().spela(30, stark(60)).faktor, 1);
});
