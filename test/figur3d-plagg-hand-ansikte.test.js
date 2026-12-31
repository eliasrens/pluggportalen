// Figurerna i 3D (#1037): hand- och ansiktssakerna mot kropparna. Saken släpper aldrig handen och går fri från kroppen, sängen
// och golvet, och det i ansiktet ligger utanpå och syns inte bakifrån. Likheten med dagens bild granskas på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { BLACK, PER_METER } from "../src/figur3d/delar.js";
import { GREPP, liggvinkel } from "../src/figur3d/handsaker.js";
import { normaler } from "../src/figur3d/nat.js";
import { REGISTER } from "../src/figur3d/register.js";
import { HOJDER, SJUNK, stallning } from "../src/figur3d/rorelser.js";
import { avstand } from "./helpers/figur3d-avstand.js";
import { djupast, glest, hinder, stallbar } from "./helpers/figur3d-krock.js";
import { rigg } from "./helpers/figur3d-rigg.js";
import { bakifran, svartI, synligt, utanStreck, vriden, yta } from "./helpers/figur3d-synligt.js";

const T = await rigg();
const plagg = await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => ({ id, ...(await ladda()).recept })));
const pa = (plats) => plagg.filter((p) => p.plats === plats), handsaker = pa("hand"), ansiktssaker = pa("ansikte");
const alla = Object.entries(REGISTER.figurer);
for (const [id, senare] of Object.entries(REGISTER.utveckling)) for (const [namn, ladda] of Object.entries(senare)) alla.push([`${id} ${namn}`, ladda]);
const figurer = await Promise.all(alla.map(async ([namn, ladda]) => ({ namn, ...(await ladda()).recept })));
const figur = (namn) => figurer.find((f) => f.namn === namn);
const TIDER = { sta: [0], ga: [0.1, 0.21, 0.42, 0.63], hoppa: [0.35, 0.5, 0.65], sitta: [0], sova: [0], vinka: [0, 0.17] };
/** Hörnen med konturen. */
const ytterst = (delar) => delar.flatMap(({ nat, kant }) => { const n = normaler(nat); return nat.pos.map((p, i) => p.map((v, k) => v + n[i][k] * kant)); });

test("alla 15 handsaker och 13 ansiktssaker finns", () => assert.deepEqual([handsaker.length, ansiktssaker.length], [15, 13]));

test("handen håller i saken på alla figurer, och släpper den inte i någon rörelse", () => {
  for (const { namn, matt } of figurer) {
    for (const { id, delar } of handsaker) {
      const nara = Math.min(...delar(matt).map((d) => avstand(matt.hand.H, d.nat)));
      assert.ok(nara < matt.hand.r + 0.5, `${namn} ${id}: ${nara.toFixed(1)} från handen`);
    }
    // Handen sitter på armen, och saken på handen: båda ska ge samma punkt.
    const s = stallbar(T, matt);
    for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) {
      s.stall(stallning(rorelse, t, matt, { bar: true }), 0.7);
      const [a, b] = ["armH", "handH"].map((led) => s.flytt(led)(matt.hand.H));
      assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) < 0.01, `${namn} ${rorelse}`);
    }
  }
  assert.deepEqual(GREPP, [81, 77]);
});

test("det som bärs går fritt från kroppen och huvudet på alla figurer i alla rörelser", () => {
  const fel = [];
  for (const { namn, matt, delar } of figurer) {
    const s = stallbar(T, matt), h = hinder({ matt, delar });
    for (const sak of handsaker) {
      const p = glest(sak.delar(matt)), ligger = liggvinkel(sak, matt);
      for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) {
        s.stall(stallning(rorelse, t, matt, { bar: true }), ligger);
        const d = djupast(s, "handH", p, h);
        if (d.djup > 1.2) fel.push(`${namn} ${sak.id} ${rorelse} ${t}: ${d.djup.toFixed(1)} vid ${d.var}`);
      }
    }
  }
  assert.deepEqual(fel, []);
});

test("det som bärs går inte ner i madrassen eller golvet", () => {
  const fel = [];
  for (const { namn, matt } of figurer) {
    const s = stallbar(T, matt);
    for (const sak of handsaker) {
      const p = ytterst(sak.delar(matt)).filter((_, i) => i % 3 === 0), ligger = liggvinkel(sak, matt);
      for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) {
        s.stall(stallning(rorelse, t, matt, { bar: true }), ligger);
        const under = rorelse === "sova" ? HOJDER.sova - SJUNK : 0, lagst = Math.min(...p.map(s.flytt("handH")).map((v) => v[1] * PER_METER));
        if (lagst < under - 1.5) fel.push(`${namn} ${sak.id} ${rorelse} ${t}: ${(under - lagst).toFixed(1)} under`);
      }
    }
  }
  assert.deepEqual(fel, []);
});

test("den som bär något vinkar med den andra handen", () => {
  for (const { namn, matt } of figurer) {
    const utan = stallning("vinka", 0, matt), med = stallning("vinka", 0, matt, { bar: true });
    assert.equal(med.armV.ut, utan.armH.ut, namn);
    assert.ok(Math.abs(med.armH.ut - (matt.vila.bar * Math.PI) / 180) < 1e-9, namn);
    assert.ok(matt.vila.bar >= matt.vila.armH - 1e-9, namn);
  }
});

const TOPPAR = [18, 40]; // djupbufferten är 40 mått hög: ansiktet och skägget
// Dagens baksida har inte ansiktssakerna. Mustaschens spetsar når ut till huvudets kontur, och skägget är bredare än huvudet framifrån.
const BAK = { "jul-tomteskagg": 800, mustasch: 55 };
// Bandaget och ögonlappens band går runt hela huvudet, också bakpå: [minst, högst]. Under lejonets man och igelkottens taggar syns de inte.
const RUNTOM = { "hw-mumiebandage": [600, 930], ogonlapp: [70, 125] };
test("ansiktssakerna syns högst som en smal kant bakifrån, och banden går runt hela huvudet", () => {
  const fel = [];
  for (const { namn, matt, delar } of figurer) {
    const kropp = bakifran(delar(matt).filter((d) => d.led !== "blund"));
    for (const sak of ansiktssaker) {
      const lista = [...kropp, ...bakifran(sak.delar(matt))], syns = TOPPAR.reduce((n, y) => n + yta(synligt(lista, y), (nr) => nr >= kropp.length), 0);
      const [minst, hogst] = (matt.ansikte.bandslut ? null : RUNTOM[sak.id]) ?? [0, BAK[sak.id] ?? (RUNTOM[sak.id] ? 95 : 20)];
      if (syns < minst || syns > hogst) fel.push(`${namn} ${sak.id}: ${syns}`);
    }
  }
  assert.deepEqual(fel, []);
});

test("glasen och maskerna täcker ögonen, och genom spökmasken syns de", () => {
  const fel = [];
  for (const { namn, matt, delar } of figurer) {
    if (Math.abs(matt.ansikte.ogon.y - 34) > 6) continue; // grodans ögon sitter ovanför, som i dagens bild. Glasen är smalare än stora ögon, och snorkelmasken mest, också i bilden. Tomtenissens ögon sitter lägre än spökmaskens hål, så där täcker masken mer, som i bilden
    const kropp = delar(matt).filter((d) => d.led !== "blund"), oga = (nr) => kropp[nr]?.led === "ogon", utan = yta(synligt(kropp, 18), oga);
    for (const sak of ansiktssaker) {
      const kvar = yta(synligt([...kropp, ...sak.delar(matt)], 18), oga) / utan;
      if (["glasogon", "pilotglasogon", "glad-mask", "snorkelmask"].includes(sak.id) && kvar > (sak.id === "snorkelmask" ? 0.4 : 0.2)) fel.push(`${namn} ${sak.id}: ${kvar.toFixed(2)} av ögonen syns`);
      if (["hw-spokmask", "mustasch", "jul-rosiga-kinder", "jul-tomteskagg", "hw-mumiebandage"].includes(sak.id) && kvar < (sak.id !== "hw-spokmask" ? 0.5 : namn === "jul-av-tomtenisse" ? 0.45 : 0.7)) fel.push(`${namn} ${sak.id}: bara ${kvar.toFixed(2)} av ögonen syns`);
    }
  }
  assert.deepEqual(fel, []);
});

const utanBlund = ({ matt, delar }) => delar(matt).filter((d) => d.led !== "blund");
/** Utan det som sitter bakom huvudets mitt: banden går runt, och den biten ska huvudet skymma. */
const framsidan = (d) => ({ ...d, nat: { pos: d.nat.pos, tri: d.nat.tri.filter((tri) => tri.reduce((n, i) => n + d.nat.pos[i][2], 0) > 0) } });
/** Så stor del av saken som syns när den sitter på figuren, som minst rakt framifrån och 35 grader åt sidorna. */
const heltFramme = (sak, kropp) => Math.min(...[0, 35, -35].map((g) => {
  const saken = vriden(sak, g).map(framsidan), bara = synligt(saken, 20), vem = synligt([...saken, ...vriden(kropp, g)], 20);
  return yta(bara.map((v, k) => (v >= 0 && vem[k] >= 0 && vem[k] < saken.length ? 0 : -1)), () => true) / yta(bara, () => true);
}));
// Hela glas och masker syns. Hjärtglasögonens och ögonlappens smala band, bandagets ändar och spökmaskens hål går en bit in i ansiktet på alla.
const FRAMME = { glasogon: 0.95, pilotglasogon: 0.95, "glad-mask": 0.95, snorkelmask: 0.94, "myst-stjarnglas": 0.95, hjartglasogon: 0.92, ogonlapp: 0.87, "hw-mumiebandage": 0.87, "hw-spokmask": 0.87 };
test("glas, masker och band ligger utanpå ansiktet, och utanpå tomtenissens egen luva", () => {
  const fel = [];
  for (const f of figurer) {
    const kropp = utanBlund(f);
    for (const { id, delar } of ansiktssaker.filter((p) => FRAMME[p.id])) {
      const grans = f.namn === "jul-av-snogubbe" && id === "hjartglasogon" ? 0.87 // moroten sticker fram framför
        : id === "hw-mumiebandage" && ["dog", "unicorn"].includes(f.namn) ? 0.8 : FRAMME[id]; // hundens öron och enhörningens man hänger utanpå bandaget
      const syns = heltFramme(delar(f.matt), kropp);
      if (syns < grans) fel.push(`${f.namn} ${id}: ${syns.toFixed(2)} syns`);
    }
  }
  assert.deepEqual(fel, []);
});

const arSvart = (d) => d.farg === BLACK;
test("strecket runt näbben är smalt under den glada masken", () => {
  const mask = ansiktssaker.find((p) => p.id === "glad-mask"), fel = [];
  for (const namn of ["penguin", "jul-av-pingvin", "chick", "owl"]) {
    const { matt } = figur(namn), kropp = utanBlund(figur(namn));
    for (const g of [0, 35, -35]) {
      const svart = svartI([...vriden(mask.delar(matt), g), ...vriden(kropp, g)], arSvart, 20), mitt = 50 + Math.sin((g * Math.PI) / 180) * matt.huvud.djup(38);
      let breda = 0; // lodräta rader ovanför näbben med mer än 4 mått svart i följd
      for (let x = mitt - 4; x <= mitt + 4; x++) {
        let foljd = 0, langst = 0;
        for (let y = 30; y < 43; y += 0.5) { foljd = svart(x, y) ? foljd + 0.5 : 0; langst = Math.max(langst, foljd); }
        if (langst > 4) breda++;
      }
      if (breda > 1) fel.push(`${namn} ${g} grader: ${breda} av 9 rader`);
    }
  }
  assert.deepEqual(fel, []);
});

test("spökmasken har två hela svarta ringar, runt hålen eller runt figurens egna ögon", () => {
  const mask = ansiktssaker.find((p) => p.id === "hw-spokmask"), fel = [];
  // Bildens hål: mitten 8,1 från näsan på y 34,1, och radien 5,5. Grodans och tomtenissens ögon sitter inte där.
  const HAL = { y: 34.06, dx: 8.12, r: 5.54 };
  for (const f of figurer) {
    const egen = ["frog", "jul-av-tomtenisse"].includes(f.namn), { y, dx, r } = egen ? HAL : f.matt.ansikte.ogon;
    const svart = svartI([...mask.delar(f.matt), ...utanBlund(f)], arSvart, 18);
    for (const d of [-1, 1]) {
      const antal = Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36).filter((a) => svart(50 + d * dx + r * Math.cos(a), y + r * Math.sin(a))).length;
      if (antal < 72 * (egen ? 0.97 : 0.6)) fel.push(`${f.namn}: ${Math.round((100 * antal) / 72)} % av ringen`);
    }
  }
  assert.deepEqual(fel, []);
});

test("tomteskägget är helt och har streck runt om på robotarna och tomtenissen", () => {
  const skagg = ansiktssaker.find((p) => p.id === "jul-tomteskagg"), fel = [];
  for (const namn of ["robot", "robot 2", "robot kraft", "robot vass", "robot blixt", "jul-av-tomtenisse"]) {
    const kropp = utanBlund(figur(namn)), saken = skagg.delar(figur(namn).matt), syns = heltFramme(saken, kropp);
    if (syns < 0.97) fel.push(`${namn}: ${syns.toFixed(2)} syns`);
    for (const g of [0, 35, -35, 60, 90]) {
      const utan = utanStreck(vriden(saken, g), vriden(kropp, g), (d) => d.farg === BLACK, 38);
      if (utan > 15) fel.push(`${namn} ${g} grader: ${utan} av kanten saknar streck`);
    }
  }
  assert.deepEqual(fel, []);
});

test("tomteskägget ligger framför halsdukarna, slipsen och kragen, också på tomtenissen", () => {
  // Boan, flugan och smyckena är tjockare eller hänger lägre och syns nedanför skägget. Snögubbens halsduk sitter högre upp.
  const skagg = ansiktssaker.find((p) => p.id === "jul-tomteskagg"), fel = [];
  for (const namn of ["fox", "penguin", "robot", "elephant", "jul-av-tomtenisse", "jul-av-pingvin"]) {
    const { matt } = figur(namn);
    for (const id of ["halsduk", "jul-stickad-halsduk", "myst-prickscarf", "slips", "hw-vampyrkrage"]) {
      const runtHalsen = plagg.find((p) => p.id === id), fram = skagg.delar(matt, { klader: [runtHalsen] }), bara = synligt(fram, 40), vem = synligt([...fram, ...runtHalsen.delar(matt)], 40);
      let skymt = 0, hela = 0;
      vem.forEach((nr, k) => { if (bara[k] >= 0) { hela++; if (nr >= fram.length) skymt++; } });
      if (skymt > 0.08 * hela) fel.push(`${namn} ${id}: ${Math.round((100 * skymt) / hela)} % av skägget skyms`);
    }
  }
  assert.deepEqual(fel, []);
});

test("bara de rosiga kinderna är genomskinliga: glasen är täckande i dagens bild", () => {
  const { matt } = figur("fox");
  assert.deepEqual([...handsaker, ...ansiktssaker].filter((p) => p.delar(matt).some((d) => d.genom !== undefined)).map((p) => p.id), ["jul-rosiga-kinder"]);
});
