// ============================================================================
// Rummet i 3D (#1009): ändringarna (rum-andra.js) – 2D-rummet är orört, taken håller,
// en flytt är en skrivning och en maträtt äts upp enligt reglerna.
// Kör: node --test test/rum3d-andra.test.js
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { djurFalt, iLadan, slump, slumpadElev, utan3d } from "./helpers/rum3d-elev.js";

installeraFirebaseStubbe();
installeraWebbStubbe();
await (await import("../src/art-items.js")).loadCollectionArt();
const { ladan } = await import("../src/rum3d/rum-lada.js");
const { lasRum3d, platsIRum } = await import("../src/rum3d/rum-data.js");
const { BORT, aterstall, djurILada, djurUt, flytta, laggILada, medPatch, stallFonster, stallUt, tugga, valjGolv } = await import("../src/rum3d/rum-andra.js");

const G = (x, z, r = 0) => ({ x, z, r });
const rum = (sd) => lasRum3d(sd).rum;
/** Gör ändringen och kräv att den gick. */
const gor = (sd, fn, vad) => {
  const svar = fn(sd, vad);
  assert.equal(svar.ok, true, `${fn.name}: ${svar.skal}`);
  return svar;
};
const elev = (extra = {}) => ({
  ownedItems: ["soffa", "skrivbord", "lampa", "dator", "tavla", "rum-2", "rum-litet-1"], ownedCounts: { soffa: 2 },
  room: { placements: { soffa: { x: 20, y: 80 } }, paletteId: "mynta" }, extraRooms: { 0: { placements: { lampa: { x: 1, y: 2 } } } }, ...extra,
});

test("ur lådan och tillbaka: nyckel, antal kvar och exakt vad som skrivs", () => {
  const ett = gor(elev(), stallUt, { id: "soffa", rum: 0, plats: G(1.004, -2, 1) });
  assert.equal(ett.nyckel, "soffa");
  assert.deepEqual(ett.patch, { "room.tre.saker.soffa": G(1, -2, 1), "room.tre.v": 1 });
  const tva = gor(ett.sd, stallUt, { id: "soffa", rum: 1, plats: G(0, 0) });
  assert.deepEqual(tva.patch, { "extraRooms.0.tre.saker.soffa#2": G(0, 0), "extraRooms.0.tre.v": 1 });
  assert.equal(iLadan(ladan(tva.sd)).soffa, undefined);
  assert.deepEqual(stallUt(tva.sd, { id: "soffa", rum: 0, plats: G(0, 0) }), { ok: false, skal: "slut", text: "Du har inga fler av den i lådan." });
  const bak = gor(tva.sd, laggILada, { nyckel: "soffa" });
  assert.deepEqual(bak.patch, { "room.tre.saker.soffa": BORT });
  assert.equal(iLadan(ladan(bak.sd)).soffa, 1);
});

test("det går inte att ställa ut något fel: okänt rum, utanför golvet, på något som inte är en möbel", () => {
  const sd = gor(elev(), stallUt, { id: "tavla", rum: 0, plats: { vagg: 0, u: 1, y: 1.5 } }).sd;
  const skal = (vad) => stallUt(sd, vad).skal;
  assert.equal(skal({ id: "lampa", rum: 3, plats: G(0, 0) }), "inget-rum");
  assert.equal(skal({ id: "lampa", rum: 0, plats: G(4.5, 0) }), "far-inte-plats");
  assert.equal(skal({ id: "lampa", rum: 2, plats: G(2.5, 0) }), "far-inte-plats", "litet rum har halva bredden");
  assert.equal(skal({ id: "lampa", rum: 0, plats: { pa: "tavla", x: 0, z: 0, r: 0 } }), "far-inte-plats");
  assert.equal(skal({ id: "lampa", rum: 0, plats: { pa: "constructor", x: 0, z: 0, r: 0 } }), "far-inte-plats");
  assert.equal(skal({ id: "keps", rum: 0, plats: G(0, 0) }), "slut");
});

test("småsaker följer möbeln: när den vrids, byter rum och läggs i lådan", () => {
  let sd = gor(elev(), stallUt, { id: "skrivbord", rum: 0, plats: G(2, 1) }).sd;
  sd = gor(sd, stallUt, { id: "dator", rum: 0, plats: { pa: "skrivbord", x: 0.25, z: 0, r: 0 } }).sd;
  const flytt = gor(sd, flytta, { nyckel: "skrivbord", rum: 2, plats: G(-1, 0, 1) });
  assert.deepEqual(Object.keys(flytt.patch).sort(), ["extraRooms.1.tre.saker.dator", "extraRooms.1.tre.saker.skrivbord", "extraRooms.1.tre.v", "room.tre.saker.dator", "room.tre.saker.skrivbord"]);
  assert.deepEqual(platsIRum(rum(flytt.sd)[2].saker, "dator"), G(-1, -0.25, 1));
  assert.equal(flytta(sd, { nyckel: "skrivbord", rum: 0, plats: { vagg: 0, u: 0, y: 1 } }).skal, "far-inte-plats");
  const bort = gor(flytt.sd, laggILada, { nyckel: "skrivbord" });
  assert.deepEqual(rum(bort.sd)[2].saker, {});
  assert.equal(iLadan(ladan(bort.sd)).dator, 1);
});

test("ångra: en flytt mellan två rum tillbaka på en gång, och lådan stämmer", () => {
  const fore = gor(elev(), stallUt, { id: "lampa", rum: 0, plats: G(1, 1) }).sd;
  const efter = gor(gor(fore, flytta, { nyckel: "lampa", rum: 1, plats: G(0, 0) }).sd, valjGolv, { rum: 1, golv: "rutigt" }).sd;
  const bak = gor(efter, aterstall, rum(fore));
  assert.deepEqual(rum(bak.sd), rum(fore));
  // Saken hann säljas eller försvinna: ångra ställer inte ut mer än eleven äger.
  const fattig = { ...efter, ownedItems: efter.ownedItems.filter((id) => id !== "lampa") };
  assert.deepEqual(rum(gor(fattig, aterstall, rum(fore)).sd)[0].saker, {});
});

test("djur: 0, 5, 6 och 30 – det sjätte nekas med en rad till eleven, i nästa rum går det", () => {
  for (const n of [0, 5, 6, 30]) {
    let sd = elev(djurFalt(slump(n + 1), n));
    const fore = utan3d(sd);
    const alla = ladan(sd).djur.map((d) => d.id);
    assert.equal(alla.length, n);
    alla.forEach((id, i) => {
      const svar = djurUt(sd, { id, rum: 0, plats: { x: 0, z: 0 } });
      assert.equal(svar.ok, i < 5);
      if (!svar.ok) assert.equal(svar.text, "Det får plats 5 djur. Lägg tillbaka ett först.");
      else sd = svar.sd;
    });
    assert.equal(ladan(sd).djur.length, Math.max(0, n - 5));
    if (n > 5) {
      sd = gor(sd, djurUt, { id: alla[5], rum: 1, plats: { x: 1, z: 1 } }).sd;
      assert.equal(djurUt(sd, { id: alla[5], rum: 0, plats: { x: 0, z: 0 } }).skal, "fullt-djur");
      sd = gor(sd, djurILada, { id: alla[0] }).sd;
      const byte = gor(sd, djurUt, { id: alla[5], rum: 0, plats: { x: 0, z: 0 } });
      assert.deepEqual(Object.values(byte.patch), [{ x: 0, z: 0 }, BORT], "ut ur ett rum och in i ett annat i samma skrivning");
      sd = byte.sd;
    }
    assert.deepEqual(utan3d(sd), fore, "djurens 2D-uppgifter");
  }
});

test("Bråkdraken räknas som ett av de fem djuren, och dess egna fält rörs inte", () => {
  let sd = elev({ ...djurFalt(slump(9), 5), brakdrake: { id: "d1", level: 4, name: "Gnista", stowed: true, room: 1 } });
  const [drake, ...resten] = ladan(sd).djur;
  assert.deepEqual(drake, { id: "brakdraken", sort: "drake", art: "brakdrake", namn: "Gnista" });
  for (const d of resten) sd = gor(sd, djurUt, { id: d.id, rum: 0, plats: { x: 0, z: 0 } }).sd;
  assert.equal(djurUt(sd, { id: drake.id, rum: 0, plats: { x: 0, z: 0 } }).skal, "fullt-djur");
  const ute = gor(sd, djurUt, { id: drake.id, rum: 1, plats: { x: 0, z: 0 } });
  assert.deepEqual(ute.sd.brakdrake, sd.brakdrake);
});

test("högst 60 saker i ett rum", () => {
  let sd = elev({ ownedItems: ["pall", "skrivbord", "rum-2"], ownedCounts: { pall: 70 } });
  for (let i = 0; i < 60; i++) sd = gor(sd, stallUt, { id: "pall", rum: 0, plats: G(0, 0) }).sd;
  const nej = stallUt(sd, { id: "pall", rum: 0, plats: G(0, 0) });
  assert.equal(nej.text, "Det får plats 60 saker i rummet. Lägg tillbaka en först.");
  sd = gor(sd, stallUt, { id: "skrivbord", rum: 1, plats: G(0, 0) }).sd;
  assert.equal(flytta(sd, { nyckel: "skrivbord", rum: 0, plats: G(0, 0) }).skal, "fullt-saker");
  gor(sd, flytta, { nyckel: "pall", rum: 0, plats: G(1, 1) });
});

test("mat: en tugga i taget, den fjärde tar bort rätten ur 3D och nollar steget i samma skrivning", () => {
  let sd = elev({ ownedItems: ["mat-tarta"], ownedCounts: {}, room: { placements: { "mat-tarta": { x: 5, y: 5 } } } });
  assert.equal(tugga(sd, { id: "mat-tarta" }).skal, "finns-inte", "den ligger i lådan");
  sd = gor(sd, stallUt, { id: "mat-tarta", rum: 0, plats: G(0, 0) }).sd;
  for (const steg of [1, 2, 3]) {
    const t = gor(sd, tugga, { id: "mat-tarta" });
    assert.equal(t.steg, steg);
    assert.deepEqual(t.patch, { "matTugg.mat-tarta": steg });
    sd = t.sd;
  }
  assert.equal(ladan(gor(sd, laggILada, { nyckel: "mat-tarta" }).sd).flikar[0].saker[0].steg, 3, "halväten i lådan");
  const sista = gor(sd, tugga, { id: "mat-tarta" });
  assert.deepEqual(sista.patch, { "room.tre.saker.mat-tarta": BORT, "matTugg.mat-tarta": BORT });
  assert.deepEqual(sista.sd.room.placements, { "mat-tarta": { x: 5, y: 5 } });
  assert.equal(ladan(sista.sd).flikar[0].saker[0].steg, 0, "hel i lådan");
  assert.equal(tugga(gor(elev(), stallUt, { id: "lampa", rum: 0, plats: G(0, 0) }).sd, { id: "lampa" }).skal, "finns-inte");
});

test("golv och fönster ligger under tre, 2D-rummets fönster är kvar", () => {
  const sd = elev({ room: { placements: {}, window: { x: 10, y: 10, removed: false } } });
  assert.deepEqual(gor(sd, valjGolv, { rum: 0, golv: "rutigt" }).patch, { "room.tre.golv": "rutigt", "room.tre.v": 1 });
  assert.equal(valjGolv(sd, { rum: 0, golv: "lava" }).ok, false);
  const f = gor(sd, stallFonster, { rum: 0, fonster: { borta: true } });
  assert.deepEqual(f.patch, { "room.tre.fonster": { borta: true }, "room.tre.v": 1 });
  assert.deepEqual(gor(f.sd, stallFonster, { rum: 0, fonster: null }).patch, { "room.tre.fonster": BORT });
  assert.equal(stallFonster(sd, { rum: 0, fonster: { vagg: 0, u: 20, y: 1 } }).skal, "far-inte-plats");
});

test("nästa ändring städar bort dubbletter, så att de inte dyker upp när den första läggs undan", () => {
  const sd = elev();
  sd.room.tre = { v: 1, saker: { lampa: G(0, 0) } };
  sd.extraRooms[0].tre = { v: 1, saker: { lampa: G(1, 1), "lampa#2": G(2, 2) } };
  const bak = gor(sd, laggILada, { nyckel: "lampa" });
  assert.deepEqual(bak.patch, { "room.tre.saker.lampa": BORT, "extraRooms.0.tre.saker.lampa": BORT, "extraRooms.0.tre.saker.lampa#2": BORT });
  assert.equal(iLadan(ladan(bak.sd)).lampa, 1);
});

test("två flikar som ändrar olika saker skriver inte över varandra", () => {
  const start = gor(gor(elev(), stallUt, { id: "lampa", rum: 0, plats: G(0, 0) }).sd, stallUt, { id: "soffa", rum: 0, plats: G(2, 2) }).sd;
  const a = gor(start, flytta, { nyckel: "lampa", rum: 0, plats: G(1, 1) }).patch;
  const b = gor(start, flytta, { nyckel: "soffa", rum: 1, plats: G(0, 1) }).patch;
  const efter = medPatch(medPatch(start, a), b);
  assert.deepEqual(rum(efter).slice(0, 2).map((r) => r.saker), [{ lampa: G(1, 1) }, { soffa: G(0, 1) }]);
});

test("ett rum sparat av nyare kod ändras inte av den gamla sidan", () => {
  const sd = elev({ room: { placements: {}, tre: { v: 2, saker: {} } } });
  assert.equal(stallUt(sd, { id: "lampa", rum: 1, plats: G(0, 0) }).skal, "gammal-sida");
});

test("250 elever, 40 slumpade ändringar var: 2D är identiskt, inget försvinner och taken håller", () => {
  let gjorda = 0;
  for (let fro = 1; fro <= 250; fro++) {
    const s = slump(fro * 7);
    let sd = slumpadElev(fro);
    const fore = utan3d(sd, { mat: false });
    const agt = iLadan(ladan(sd));
    const djur = ladan(sd).djur.map((d) => d.id).sort();
    for (let i = 0; i < 40; i++) {
      const alla = rum(sd);
      const r = s.hel(alla.length);
      const ute = alla.flatMap((x) => Object.keys(x.saker));
      const plats = s.chans(0.2) ? { vagg: s.hel(4), u: 0, y: 1 } : s.chans(0.2) && ute.length ? { pa: s.ur(ute), x: 0, z: 0, r: 0 } : G(s.hel(5) - 2, s.hel(5) - 2, s.hel(4));
      const lada = ladan(sd);
      const saker = lada.flikar.flatMap((f) => f.saker);
      const [fn, vad] = s.ur([
        saker.length ? [stallUt, { id: s.ur(saker).id, rum: r, plats }] : [valjGolv, { rum: r, golv: "rutigt" }],
        ute.length ? [flytta, { nyckel: s.ur(ute), rum: r, plats }] : [stallFonster, { rum: r, fonster: { borta: true } }],
        ute.length ? s.ur([[laggILada, { nyckel: s.ur(ute) }], [tugga, { id: s.ur(ute) }]]) : [aterstall, alla],
        djur.length ? s.ur([[djurUt, { id: s.ur(djur), rum: r, plats: G(0, 0) }], [djurILada, { id: s.ur(djur) }]]) : [aterstall, alla],
      ]);
      const svar = fn(sd, vad);
      if (!svar.ok) continue;
      gjorda++;
      for (const vag of Object.keys(svar.patch)) assert.match(vag, /^(room|extraRooms\.\d)\.tre\.|^matTugg\.[a-z-]+$/);
      assert.deepEqual(lasRum3d(svar.sd).bort, []);
      sd = svar.sd;
    }
    assert.deepEqual(utan3d(sd, { mat: false }), fore, `frö ${fro}: 2D`);
    const efter = rum(sd);
    const antal = iLadan(ladan(sd));
    for (const n of efter.flatMap((x) => Object.keys(x.saker))) antal[n.split("#")[0]] = (antal[n.split("#")[0]] || 0) + 1;
    assert.deepEqual(Object.fromEntries(Object.entries(antal).sort()), agt, `frö ${fro}: antal`);
    assert.deepEqual([...ladan(sd).djur.map((d) => d.id), ...efter.flatMap((x) => Object.keys(x.djur))].sort(), djur);
    assert.ok(efter.every((x) => Object.keys(x.djur).length <= 5));
  }
  assert.ok(gjorda > 4000, `${gjorda} ändringar gjordes`);
});
