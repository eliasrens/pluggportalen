// ============================================================================
// Direkt till full skärpa (#980): en stark dator är skarp inom två sekunder och fastnar inte, en svag går
// exakt samma väg som förut. Facit för den svaga är skärpan före ändringen (fixtures/skarpa-fore-980.js).
// Datorn och grafikkortet är påhittade. Samma fall på riktiga kort: docs/qa-skarpa/skript/fall.mjs.
// Själva mätningen och duken: test/tre-kostnad-980.test.js.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { NYCKEL, dator, glesare, lagret, minne, nyFlik, ojamnDator, omgang, stark, vidVarjeTest } from "./helpers/skarpa-rig.js";
import { skapaSkarpa as gamlaSkarpan } from "./fixtures/skarpa-fore-980.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { ytfaktor } from "../src/tre/niva.js";

vidVarjeTest();

const FULLHD = [1656, 953], GRUND = ytfaktor(1, 1, ...FULLHD);
const snabbt = (punkter) => 0.3 + (0.7 * punkter) / 1e6; // ms, ungefär som ett eget grafikkort
const spelat = (o) => ({ faktor: o.faktor, logg: o.logg, handelser: o.handelser });

/** Samma dator i en ny flik med skärpan före ändringen och med den nya. */
function bada(datorn, { s = 120, kort, ...o } = {}) {
  return [{ skarpan: gamlaSkarpan }, { kort }].map((val) => {
    nyFlik();
    const g = omgang({ yta: FULLHD, ...o, ...val }).spela(s, datorn());
    g.slut();
    return g;
  });
}

// --- Den starka datorn ------------------------------------------------------------------------

test("en stark dator når skärmens egen täthet inom två sekunder, i alla storlekar, tätheter och takter", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080]]) for (const dpr of [1, 1.25, 1.5]) for (const hz of [60, 75, 120, 144, 165, 240]) {
    nyFlik();
    const yta = [w / dpr - 264, h / dpr], namn = `${w}×${h}, täthet ${dpr}, ${hz} Hz`;
    const o = omgang({ yta, dpr, kort: snabbt });
    assert.equal(o.faktor, ytfaktor(1, dpr, ...yta), `${namn}: börjar som förut`);
    o.spela(30, stark(hz));
    assert.equal(o.faktor, dpr, namn);
    assert.ok(o.logg[0][0] < 2000, `${namn}: ${o.logg[0][0]} ms`);
    assert.deepEqual([o.logg.length, o.sankningar, minne().last], [1, 0, false], namn);
    o.slut();
  }
});

test("de sex fallen: full skärpa inom några sekunder", () => {
  const d = stark(60), full = (o, namn, ms = 2000) => {
    const [nar] = o.logg.find(([, f]) => f === 1) ?? [Infinity];
    assert.ok(nar - (o.fran ?? 0) < ms, `${namn}: ${nar}`);
    assert.equal(o.faktor, 1, namn);
  };
  const ny = (mer) => { nyFlik(); return omgang({ yta: FULLHD, kort: snabbt, ...mer }); };
  full(ny().spela(10, d), "ny flik");

  let o = ny();
  o.spela(1.5, d);
  o.ruta(8000, true); // fliken göms mitt i försöket
  o.spela(10, d);
  full(o, "dold");

  o = ny().spela(1.5, d);
  o.lamna();
  o = omgang({ yta: FULLHD, kort: snabbt }).spela(10, d);
  full(o, "omladdad mitt i försöket");

  o = ny();
  const slump = rng(5);
  while (o.nu < 10000) o.ruta(1000 / (120 + 45 * slump()));
  full(o, "120–165 Hz");

  o = ny();
  for (let i = 0; i < 8; i++) { o.spela(1.7, d); o.nyYta([FULLHD[0] - 10 * i, FULLHD[1]]); }
  o.logg.length = 0;
  o.fran = o.nu;
  o.spela(10, d);
  assert.equal(o.faktor, 1, "många storlekar");

  o = ny().spela(0.4, d);
  o.ruta(300);
  o.spela(10, d);
  full(o, "ett hack i starten");
});

test("två hack i ett försök låser inte: snart full skärpa igen", () => {
  const d = stark(60), o = omgang({ yta: FULLHD, kort: snabbt }).spela(1.2, d);
  assert.equal(o.faktor, 1);
  o.spela(2, 10);
  assert.equal(o.faktor, GRUND, "tillbaka");
  o.spela(8, d);
  assert.deepEqual([o.faktor, minne().last], [1, false]);
  o.slut();
});

test("en flik som är låst sedan förut låses upp när mätningen visar god marginal", () => {
  lagret.set(NYCKEL, JSON.stringify({ punkter: 0, takt: 60, last: true }));
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(10, stark(60));
  assert.deepEqual([o.faktor, minne().last], [1, false]);
  assert.ok(o.logg[0][0] < 2000);
  o.slut();
});

test("ett okänt kort i en låst flik: loss i vanliga steg, aldrig direkt", () => {
  const fall = {
    "låst sedan förut": () => {
      lagret.set(NYCKEL, JSON.stringify({ punkter: 0, takt: 60, last: true }));
      return omgang({ yta: FULLHD });
    },
    "två hack i en höjning": () => {
      const o = omgang({ yta: FULLHD }).spela(4.6, stark(60));
      assert.equal(o.hojningar, 1);
      o.spela(2, 10);
      assert.deepEqual([o.faktor, minne().last], [GRUND, true]);
      return o;
    },
    "låst på det första steget": () => {
      lagret.set(NYCKEL, JSON.stringify({ punkter: 0.7e6, takt: 60, last: true, missar: 1 }));
      return omgang({ yta: FULLHD });
    },
  };
  for (const [namn, borja] of Object.entries(fall)) {
    nyFlik();
    const o = borja().spela(25, stark(60));
    assert.deepEqual([o.faktor, minne().last], [1, false], namn);
    const upp = o.logg.filter(([, f], i) => i && f > o.logg[i - 1][1]);
    assert.ok(upp.length >= 2, `${namn}, steg för steg: ${JSON.stringify(o.logg)}`);
    o.slut();
  }
});

test("ett okänt kort som inte orkar mer: få och allt glesare försök, och samma skärpa kvar", () => {
  const o = omgang({ yta: FULLHD }).spela(3600, dator({ hz: 60, fast: 2, perMiljon: 28 }));
  assert.ok(o.hojningar >= 3 && o.hojningar <= 7 && glesare(o.logg, GRUND), JSON.stringify(o.logg));
  assert.deepEqual([o.faktor, o.handelser], [GRUND, []]);
  for (let i = 0; i < o.logg.length; i += 2) assert.ok(o.logg[i + 1][0] - o.logg[i][0] < 2600);
  o.slut();
  const igen = omgang({ yta: FULLHD }).spela(60, stark(60));
  assert.equal(igen.hojningar, 0, "väntan gäller nästa omgång i fliken också");
  igen.slut();
});

test("en låst dator som bara räcker till några steg kommer också loss, och pendlar inte", () => {
  const kort = (p) => 4 + (2.6 * p) / 1e6; // full skärpa 8,1 ms: för dyrt för att gå direkt
  const d = (p) => (p > 1.45e6 ? 25 : 1000 / 60);
  lagret.set(NYCKEL, JSON.stringify({ punkter: 0, takt: 60, last: true }));
  const o = omgang({ yta: FULLHD, kort }).spela(1800, d);
  assert.ok(o.faktor > 0.9 && o.faktor < 1, String(o.faktor));
  assert.ok(o.logg.length <= 12, JSON.stringify(o.logg));
  o.slut();
});

test("ett svagare kort på gränsen i en låst flik kommer loss efter första mätningen", () => {
  const kort = (p) => 4 + (4 * p) / 1e6; // 6,0 ms på grunden, 6,8 ett steg upp, 10 i full skärpa
  lagret.set(NYCKEL, JSON.stringify({ punkter: 0, takt: 60, last: true }));
  const o = omgang({ yta: FULLHD, kort }).spela(20, stark(60));
  assert.deepEqual([o.faktor, o.sankningar, minne().last], [1, 0, false]);
  o.slut();
});

test("mätningar som sa nej före två hack gör inte väntan längre", () => {
  const kort = (p) => 4 + (4 * p) / 1e6, o = omgang({ yta: FULLHD, kort }).spela(4.6, stark(60)); // två nej, och ett steg
  assert.ok(o.matningar.length >= 2 && o.hojningar === 1, JSON.stringify([o.matningar, o.logg]));
  o.spela(2, 10);
  assert.deepEqual([o.faktor, minne().last], [GRUND, true]);
  o.spela(20, stark(60));
  assert.deepEqual([o.faktor, minne().last], [1, false]);
  o.slut();
});

test("den första bilden i en ny storlek är långsam: ett starkt kort går direkt ändå, och bara en gång", () => {
  const o = omgang({ yta: FULLHD, kort: snabbt, byte: 94 }).spela(60, stark(60));
  assert.deepEqual([o.faktor, o.logg.length], [1, 1], JSON.stringify(o.logg));
  assert.ok(o.logg[0][0] < 2000);
  o.slut();
});

test("full skärpa blir dyrare än mätningen lovade: tillbaka direkt, ett enda hopp på en minut, och stegen tar över", () => {
  const kort = (p) => (p > 1.55e6 ? 18 : 1.5);
  const o = omgang({ yta: FULLHD, kort, byte: 94 }).spela(9, stark(60));
  const [[ut, full], [hem, grund], ...steg] = o.logg;
  assert.deepEqual([full, grund], [1, Number(GRUND.toFixed(3))]);
  assert.ok(hem - ut < 250, `${hem - ut} ms`);
  assert.ok(steg.length && steg.every(([, f]) => f < 1), JSON.stringify(steg));
  o.spela(50, stark(60));
  assert.deepEqual([o.faktor, o.sankningar, minne().last], [1, 1, false], "stegen når dit på sitt sätt");
  o.slut();
});

test("ett kort som säger nej flera gånger: aldrig ett hopp, utan samma steg vid samma tid som förut", () => {
  const kort = (p) => 3.5 + (6 * p) / 1e6; // 6,5 ms på grunden, 13 i full skärpa
  for (const s of [120, 600]) {
    const [fore, efter] = bada(() => stark(60), { s, kort });
    assert.deepEqual(spelat(efter), spelat(fore));
    assert.ok(efter.matningar.length >= 3 && efter.matningar.length <= 6, String(efter.matningar));
  }
  // Snabbt på en liten bild, men 14 ms i full skärpa: led 2 säger nej.
  const [fore, efter] = bada(() => stark(60), { s: 120, kort: (p) => (p > 1.5e6 ? 14 : 2.7) });
  assert.deepEqual(spelat(efter), spelat(fore), "ingen skarp glimt och tillbaka");
  nyFlik();
  const o = omgang({ yta: FULLHD, kort }).spela(3, stark(60));
  assert.ok(o.matningar.length >= 2 && o.dyrast < 0.51e6, "inget dyrare än starten ritas för mätningens skull");
  o.slut();
});

test("omladdning och krasch är olika saker: efter en krasch mitt i ett försök höjs inget mer i fliken", () => {
  for (const kort of [snabbt, null]) {
    nyFlik();
    let o = omgang({ yta: FULLHD, kort });
    while (!o.hojningar) o.ruta(1000 / 60);
    assert.equal(minne().krasch, true, "så länge försöket pågår");
    // Kraschen: inget pagehide, inget stada().
    o = omgang({ yta: FULLHD, kort }).spela(120, stark(60));
    assert.deepEqual([o.faktor, o.hojningar, o.matningar.length], [GRUND, 0, 0]);
    o.slut();

    nyFlik();
    o = omgang({ yta: FULLHD, kort });
    while (!o.hojningar) o.ruta(1000 / 60);
    o.lamna();
    assert.equal(minne().krasch, undefined);
    assert.equal(omgang({ yta: FULLHD, kort }).spela(30, stark(60)).faktor, 1, "omladdad");
  }
});

test("tappad WebGL på en höjd bild: inget höjs mer i fliken, inte ens direkt", () => {
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(10, stark(60));
  o.tappa();
  o.slut();
  const igen = omgang({ yta: FULLHD, kort: snabbt }).spela(60, stark(60));
  assert.deepEqual([igen.faktor, igen.matningar.length], [GRUND, 0]);
});

test("en skärm mellan 120 och 165 Hz når full skärpa också med bara stegen", () => {
  const slump = rng(5), o = omgang({ yta: FULLHD });
  while (o.nu < 30000) o.ruta(1000 / (120 + 45 * slump()));
  assert.deepEqual([o.faktor, o.sankningar], [1, 0]);
});

// --- Den svaga datorn --------------------------------------------------------------------------

test("12, 20, 27, 30 och 45 bilder/s vid dagens start: samma väg som förut på millisekunden, och inget mäts", () => {
  for (const yta of [FULLHD, [1102, 768]]) for (const fps of [12, 20, 27, 30, 45]) for (const jamn of [true, false]) for (const del of [0.2, 0.9]) {
    const start = yta[0] * yta[1] * ytfaktor(1, 1, ...yta) ** 2;
    const ms = (p) => (1000 / fps) * (1 - del + (del * p) / start); // del = så mycket av tiden beror på bildpunkterna
    // Kortet svarar till och med "snabbt": det får inte spela någon roll.
    const [fore, efter] = bada(() => (jamn ? ms : ojamnDator(60, ms)), { yta, kort: snabbt });
    const namn = `${yta}, ${fps} bilder/s, jämn ${jamn}, del ${del}`;
    assert.deepEqual(spelat(efter), spelat(fore), namn);
    assert.equal(efter.matningar.length, 0, namn);
  }
});

test("60 bilder/s på grunden men inte mer: samma nivå som förut, minst samma skärpa, och få försök", () => {
  for (const hz of [60, 120]) for (let perMiljon = 8; perMiljon < 40; perMiljon += 2) {
    const kostar = (p) => 1 + (perMiljon * p) / 1e6;
    const [fore, efter] = bada(() => dator({ hz, fast: 1, perMiljon }), { s: 300, kort: kostar });
    const namn = `${hz} Hz, ${perMiljon} ms per miljon`;
    assert.deepEqual(efter.handelser, fore.handelser, namn);
    assert.ok(efter.faktor >= fore.faktor && glesare(efter.logg, GRUND), `${namn}: ${JSON.stringify(efter.logg)}`);
    assert.ok(efter.matningar.length <= 9, `${namn}: ${efter.matningar}`);
  }
});

test("mätningen saknas, är för grov eller orimlig: bara stegen, som förut", () => {
  for (const svar of [NaN, undefined, Infinity]) {
    const [fore, efter] = bada(() => stark(60), { kort: () => svar });
    assert.deepEqual(spelat(efter), spelat(fore), String(svar));
  }
});

// --- Kortet är snabbt i mätningen men inte i spelet -----------------------------------------------

test("för tungt trots mätningen: tillbaka inom två sekunder, och högst några försök på en timme", () => {
  // 60 bilder/s på grunden, 20 på full skärpa. Kortet säger att det går bra.
  const d = (p) => (p > 1.2e6 ? 50 : 1000 / 60);
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(3600, d);
  const forsok = o.logg.filter(([, f]) => f === 1);
  assert.ok(forsok.length >= 1 && forsok.length <= 6, JSON.stringify(o.logg));
  for (const [t, f] of o.logg) if (f === 1) {
    const ner = o.logg.find(([u]) => u > t);
    assert.ok(ner[0] - t < 2000, `${ner[0] - t} ms`);
  }
  assert.ok(o.faktor > GRUND && o.faktor < 1, "stegen hittar en skärpa som håller");
  assert.deepEqual(o.handelser, []);
  o.slut();
  // Nästa omgång i fliken börjar inte om från början med försöken.
  const igen = omgang({ yta: FULLHD, kort: snabbt }).spela(300, d);
  assert.ok(igen.hojningar <= 1, JSON.stringify(igen.logg));
});

test("datorn blir varm eller går över på batteri: ner till något som håller, och ingen pendling", () => {
  let varm = false;
  const d = (p) => (varm && p > 1.2e6 ? 1000 / 30 : 1000 / 60);
  const o = omgang({ yta: FULLHD, kort: snabbt }).spela(60, d);
  assert.equal(o.faktor, 1);
  varm = true;
  o.logg.length = 0;
  o.spela(1800, d);
  assert.ok(o.logg[0][0] - 60000 < 4500 && o.logg[0][1] < 1, JSON.stringify(o.logg[0]));
  assert.ok(o.logg.length <= 12, JSON.stringify(o.logg));
  assert.deepEqual(o.handelser, []);
  // Sval igen: full skärpa kommer tillbaka.
  varm = false;
  o.spela(6000, d);
  assert.equal(o.faktor, 1);
});
