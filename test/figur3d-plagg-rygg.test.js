// Figurerna i 3D (#1038): ryggsakerna mot kropparna. De hänger utanpå allt figuren har på ryggen, går fria från kroppen, armarna,
// pallen, madrassen och golvet, och syns i alla rörelser. Likheten med dagens bild granskas på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { LINJE } from "../src/figur3d/delar.js";
import { normaler } from "../src/figur3d/nat.js";
import { REGISTER } from "../src/figur3d/register.js";
import { HOJDER, SJUNK, stallning } from "../src/figur3d/rorelser.js";
import { ligglage } from "../src/figur3d/ryggsaker.js";
import { avstand } from "./helpers/figur3d-avstand.js";
import { stallbar } from "./helpers/figur3d-krock.js";
import { rigg } from "./helpers/figur3d-rigg.js";
import { bakifran, synligt } from "./helpers/figur3d-synligt.js";

const T = await rigg();
const plagg = await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => ({ id, ...(await ladda()).recept })));
const ryggsaker = plagg.filter((p) => p.plats === "rygg"), saken = (id) => plagg.find((p) => p.id === id);
const alla = Object.entries(REGISTER.figurer);
for (const [id, senare] of Object.entries(REGISTER.utveckling)) for (const [namn, ladda] of Object.entries(senare)) alla.push([`${id} ${namn}`, ladda]);
const figurer = await Promise.all(alla.map(async ([namn, ladda]) => ({ namn, ...(await ladda()).recept })));
const TIDER = { sta: [0, 1], ga: [0.1, 0.21, 0.42, 0.63], hoppa: [0.35, 0.65], sitta: [0, 1], vinka: [0.17] };

const ledFor = (d) => (typeof d.led === "function" ? d.led : () => [[d.led, 1]]);
/** Hörnen i sin led, med konturen. Fästet mellan ryggen och vingarna ska gå in i kroppen och är inte med. */
const hornen = (delar, varje = 1) => delar.filter((d) => !d.faste).flatMap((d) => {
  const n = normaler(d.nat), led = ledFor(d);
  return d.nat.pos.map((p, i) => ({ leder: led(p[1]), p, ytterst: p.map((v, k) => v + n[i][k] * d.kant) })).filter((_, i) => i % varje === 0);
});
/** Punkten i världen i bildens mått, eller sedd från en led. */
function lagen(s, till) {
  const flytt = {};
  return ({ leder }, p) => leder.reduce((ut, [led, v]) => { if (!v) return ut; const q = (flytt[led] ??= s.flytt(led, till))(p); return ut.map((w, k) => w + v * q[k]); }, [0, 0, 0]);
}

test("alla nio ryggsaker finns", () => assert.equal(ryggsaker.length, 9));

test("ryggsakerna går fria från kroppen, huvudet, svansen och armarna på alla figurer i alla rörelser", () => {
  const fel = [];
  for (const figur of figurer) {
    const { namn, matt, delar } = figur, s = stallbar(T, matt);
    const kropp = delar(matt).filter((d) => d.kant && d.nat.tri.length > 20 && !["ogon", "blund"].includes(d.led)).map(({ led, nat }) => ({
      led: typeof led === "function" ? "bal" : led, nat, min: [0, 1, 2].map((k) => Math.min(...nat.pos.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...nat.pos.map((p) => p[k]))),
    }));
    for (const sak of ryggsaker) {
      const allt = hornen(sak.delar(matt, { figur }).filter((d) => d.kant)), h = allt.filter((_, i) => i % Math.ceil(allt.length / 110) === 0);
      for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) for (const langd of rorelse === "ga" ? [1, 3.2] : [1]) {
        s.stall(stallning(rorelse, t, matt, { langd }));
        let varst = { djup: 0 };
        for (const led of new Set(kropp.map((d) => d.led))) {
          const flytta = lagen(s, led), p = h.map((q) => flytta(q, q.p));
          for (const d of kropp) if (d.led === led) for (const q of p) {
            if (q.some((v, k) => v < d.min[k] || v > d.max[k])) continue;
            const djup = -avstand(q, d.nat);
            if (djup > varst.djup) varst = { djup, var: `${led} ${q.map(Math.round)}` };
          }
        }
        if (varst.djup > 1) fel.push(`${namn} ${sak.id} ${rorelse} ${t} ${langd}: ${varst.djup.toFixed(1)} vid ${varst.var}`);
      }
    }
  }
  assert.deepEqual(fel, []);
});

const PALL = 21 + 2.2; // provsidans pall: radien med kontur
test("ryggsakerna går inte ner i pallen eller golvet", () => {
  const fel = [];
  for (const figur of figurer) {
    const { namn, matt } = figur, s = stallbar(T, matt);
    for (const sak of ryggsaker) {
      const h = hornen(sak.delar(matt, { figur }));
      for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) {
        s.stall(stallning(rorelse, t, matt));
        const flytta = lagen(s), p = h.map((q) => flytta(q, q.ytterst)).map((v) => v.map((w) => w));
        const lagst = Math.min(...p.map(([, y]) => y));
        if (lagst < 0) fel.push(`${namn} ${sak.id} ${rorelse} ${t}: ${lagst.toFixed(1)} under golvet`);
        if (rorelse !== "sitta") continue;
        const inne = Math.max(0, ...p.filter(([x, , z]) => Math.hypot(x, z) < PALL).map(([, y]) => HOJDER.sitta - y));
        if (inne > 0.5) fel.push(`${namn} ${sak.id} sitta ${t}: ${inne.toFixed(1)} ner i pallen`);
      }
    }
  }
  assert.deepEqual(fel, []);
});

test("i sängen ligger ryggsakerna platt på madrassen, under figuren, och ryms på bredden", () => {
  const fel = [];
  for (const figur of figurer) {
    const { namn, matt } = figur, s = stallbar(T, matt);
    for (const sak of ryggsaker) {
      const delar = sak.delar(matt, { figur }), h = hornen(delar);
      s.stall(stallning("sova", 0, matt), 0, ligglage(sak, delar, matt));
      const flytta = lagen(s), p = h.map((q) => flytta(q, q.ytterst)), y = p.map((v) => v[1]), bred = Math.max(...p.map(([x]) => Math.abs(x)));
      // Figurens rygg trycks själv ner i madrassen. Det som ligger under täcket får sjunka lika mycket.
      const fore = p.filter(([, , z]) => z < 5).map((v) => v[1]);
      if (Math.min(...fore) < HOJDER.sova - 1) fel.push(`${namn} ${sak.id}: ${(HOJDER.sova - Math.min(...fore)).toFixed(1)} ner i madrassen`);
      if (Math.min(...y) < HOJDER.sova - 7) fel.push(`${namn} ${sak.id}: ${(HOJDER.sova - Math.min(...y)).toFixed(1)} ner under täcket`);
      const magen = HOJDER.sova - SJUNK + matt.rygg.djup + LINJE;
      if (Math.max(...y) > magen + 6) fel.push(`${namn} ${sak.id}: ${(Math.max(...y) - magen).toFixed(1)} över kroppens mitt`);
      if (bred > 37) fel.push(`${namn} ${sak.id}: ${bred.toFixed(1)} åt sidan`);
    }
  }
  assert.deepEqual(fel, []);
});

/** Så stor del av saken som syns bakifrån på figuren, mot när den är ensam. */
function syns(sak, figur, klader = []) {
  const saken = bakifran(sak.delar(figur.matt, { figur, klader }).filter((d) => !d.faste)), annat = bakifran([...figur.delar(figur.matt).filter((d) => d.led !== "blund"), ...klader.flatMap((p) => p.delar(figur.matt))]);
  let hela = 0, kvar = 0;
  for (const topp of [16, 56]) {
    const bara = synligt(saken, topp), vem = synligt([...saken, ...annat], topp);
    bara.forEach((v, k) => { if (v < 0) return; hela++; if (vem[k] < saken.length) kvar++; });
  }
  return kvar / hela;
}
test("bakifrån ligger ryggsaken utanpå allt annat, som i dagens bild, också utanpå figurens egna vingar, skal och mantel", () => {
  const fel = [];
  for (const figur of figurer) for (const sak of ryggsaker) {
    const del = syns(sak, figur);
    if (del < 0.97) fel.push(`${figur.namn} ${sak.id}: ${del.toFixed(2)} syns`);
  }
  assert.deepEqual(fel, []);
});

test("ryggsaken ligger utanpå halsduken, kragen och boan, och går fri från hattarna", () => {
  const fel = [];
  for (const namn of ["fox", "penguin", "jul-av-tomtenisse", "turtle", "robot"]) {
    const figur = figurer.find((f) => f.namn === namn);
    for (const sak of ryggsaker) for (const id of ["halsduk", "jul-stickad-halsduk", "hw-vampyrkrage", "fjaderboa", "keps", "cowboyhatt", "jul-tomteskagg"]) {
      const del = syns(sak, figur, [saken(id)]);
      if (del < 0.93) fel.push(`${namn} ${sak.id} ${id}: ${del.toFixed(2)} syns`);
    }
  }
  assert.deepEqual(fel, []);
});

test("manteln vajar när figuren går och lyfter i hoppet, och är stilla i den stilla ställningen", () => {
  const { matt } = figurer[0], fall = (r, t, val) => stallning(r, t, matt, val).fall[0];
  assert.ok(fall("ga", 0.1) !== fall("ga", 0.2) && fall("ga", 0.1, { langd: 3.2 }) > fall("ga", 0.1));
  assert.ok(fall("hoppa", 0.65) > 0.3);
  assert.equal(stallning("sitta", 0, matt).flax, 0);
});
