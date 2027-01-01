// Figurerna i 3D (#1038): ryggsakerna mot kropparna. De hänger utanpå allt figuren har på ryggen, går fria från kroppen, armarna,
// pallen, madrassen och golvet, och syns i alla rörelser. Likheten med dagens bild granskas på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RYGGSTOD, SANG } from "../preview/figurer-3d/mobler.js";
import { LINJE } from "../src/figur3d/delar.js";
import { bana } from "../src/figur3d/bildform.js";
import { normaler } from "../src/figur3d/nat.js";
import { urBild } from "../src/figur3d/plaggbild.js";
import { REGISTER } from "../src/figur3d/register.js";
import { HOJDER, SJUNK, stallning } from "../src/figur3d/rorelser.js";
import { ligglage } from "../src/figur3d/ryggsaker.js";
import { avstand } from "./helpers/figur3d-avstand.js";
import { stallbar } from "./helpers/figur3d-krock.js";
import { lagda, rackvidd } from "./helpers/figur3d-rackvidd.js";
import { rigg } from "./helpers/figur3d-rigg.js";
import { bakifran, synligt, yta } from "./helpers/figur3d-synligt.js";

const T = await rigg();
const plagg = await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => ({ id, ...(await ladda()).recept })));
const ryggsaker = plagg.filter((p) => p.plats === "rygg"), saken = (id) => plagg.find((p) => p.id === id);
const alla = Object.entries(REGISTER.figurer);
for (const [id, senare] of Object.entries(REGISTER.utveckling)) for (const [namn, ladda] of Object.entries(senare)) alla.push([`${id} ${namn}`, ladda]);
const figurer = await Promise.all(alla.map(async ([namn, ladda]) => ({ namn, ...(await ladda()).recept })));
const TIDER = { sta: [0, 1], ga: [0.1, 0.21, 0.42, 0.63], hoppa: [0.35, 0.65], sitta: [0, 1], vinka: [0.17] };

/** Minst så här stor yta ska synas, i bildens mått i kvadrat: framifrån på var sida, och i sängen. Så långt från kroppen får mantelns fäste och remmen vara. */
const MINST = {
  fram: { "myst-fevingar": 30, "myst-fjarilsvingar": 45, "myst-drakvingar": 4, "myst-anglavingar": 12 },
  sova: { cape: 110, "hw-vampyrmantel": 75, "myst-fevingar": 90, "myst-fjarilsvingar": 85, "myst-drakvingar": 25, "myst-anglavingar": 40, "hw-fladdervingar": 45, "jul-snoangelvingar": 75, "jul-tomtesack": 150 },
};
const HALS = 2.5, REM = 10;
/** Mantelns band in till halsen får gå så här mycket djupare än annat: det går in under robotarnas axelplattor. */
const BAND = 1.5;
/** Så stor yta av mantelns tyg, utan konturen, ska synas framifrån på var sida om halsen. Enhörningens man täcker en del på ena sidan. */
const TYG = { cape: 22, "hw-vampyrmantel": 55 };
/** Så långt från bildens hörn får vingens kontur sluta. */
const SPETS = 2.5;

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

test("alla nio ryggsaker finns, och alla punkter är tal", () => {
  assert.equal(ryggsaker.length, 9);
  const fel = [];
  for (const figur of figurer) for (const sak of ryggsaker) if (!sak.delar(figur.matt, { figur }).every((d) => d.nat.pos.every((p) => p.every(Number.isFinite)))) fel.push(`${figur.namn} ${sak.id}`);
  assert.deepEqual(fel, []);
});

test("vingarna har kvar spetsarna och uddarna i bildens form", () => {
  const fel = [], figur = figurer.find((f) => f.namn === "fox");
  for (const [id, minst] of Object.entries({ "hw-fladdervingar": 5, "myst-anglavingar": 5, "myst-fevingar": 3, "myst-fjarilsvingar": 3, "myst-drakvingar": 6, "jul-snoangelvingar": 5 })) {
    // Bildens form står i receptet, som en path i bildens rutnät.
    const text = readFileSync(new URL(`../src/figur3d/plagg/${id}.js`, import.meta.url), "utf8"), [, ruta, bredd, hojd] = text.match(/urBild\("(\w+)", (\d+), (\d+)\)/);
    const langd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), p = bana(urBild(ruta, +bredd, +hojd).d(text.match(/VINGE = B\.d\("([^"]*)"/)[1]), 8).filter((q, i, alla) => langd(q, alla[(i + 1) % alla.length]) > 1e-6);
    const horn = p.filter((q, i) => { const a = p.at(i - 1), c = p[(i + 1) % p.length], u = [q[0] - a[0], q[1] - a[1]], v = [c[0] - q[0], c[1] - q[1]]; return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) > 0.6; });
    const vinge = saken(id).delar(figur.matt, { figur }).find((d) => d.led === "ryggV" && d.kant), ut = hornen([vinge]).map((h) => h.ytterst);
    if (horn.length < minst) fel.push(`${id}: bara ${horn.length} hörn i bilden`);
    for (const h of horn) { const glapp = Math.min(...ut.map((q) => langd(q, h))); if (glapp > SPETS) fel.push(`${id}: ${glapp.toFixed(1)} från hörnet vid ${h.map(Math.round)}`); }
  }
  assert.deepEqual(fel, []);
});

test("ryggsakerna går fria från kroppen, huvudet, svansen och armarna på alla figurer i alla rörelser", () => {
  const fel = [];
  for (const figur of figurer) {
    const { namn, matt, delar } = figur, s = stallbar(T, matt);
    const kropp = delar(matt).filter((d) => d.kant && d.nat.tri.length > 20 && !["ogon", "blund"].includes(d.led)).map(({ led, nat }) => ({
      led: typeof led === "function" ? "bal" : led, nat, min: [0, 1, 2].map((k) => Math.min(...nat.pos.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...nat.pos.map((p) => p[k]))),
    }));
    for (const sak of ryggsaker) {
      // Runt fast går manteln in i halsen med flit, och ryggL syns bara i sängen.
      const allt = sak.delar(matt, { figur }).filter((d) => d.kant && d.led !== "ryggL").flatMap((d) => hornen([d]).filter(({ p }) => !(d.fast ?? []).some((f) => Math.hypot(...f.map((v, k) => v - p[k])) < 4)).map((q) => ({ ...q, far: d.led === "ryggF" ? BAND : 0 }))), h = allt.filter((_, i) => i % Math.ceil(allt.length / 110) === 0);
      for (const [rorelse, tider] of Object.entries(TIDER)) for (const t of tider) for (const langd of rorelse === "ga" ? [1, 3.2] : [1]) {
        s.stall(stallning(rorelse, t, matt, { langd }));
        let varst = { djup: 0 };
        for (const led of new Set(kropp.map((d) => d.led))) {
          const flytta = lagen(s, led), p = h.map((q) => Object.assign(flytta(q, q.p), { far: q.far }));
          for (const d of kropp) if (d.led === led) for (const q of p) {
            if (q.some((v, k) => v < d.min[k] || v > d.max[k])) continue;
            const djup = -avstand(q, d.nat) - q.far;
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
      const delar = sak.delar(matt, { figur }), h = hornen(delar.filter((d) => d.led !== "bal")); // säckens rem ligger mot kroppen, som trycks ner i kudden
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

/** Provsidans kamera: 620 mått bort, 72 över golvet. Det som är bakom figuren ser lite mindre ut. */
const genomKameran = (delar, golv) => delar.map((d) => ({ ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map(([x, y, z]) => { const f = 620 / (620 - z), oga = golv - 72; return [50 + (x - 50) * f, oga + (y - oga) * f, z]; }) } }));
const SMA = ["myst-fevingar", "myst-fjarilsvingar", "myst-drakvingar", "myst-anglavingar"];
test("de små vingarna sticker ut på båda sidor framifrån, också på de runda kropparna och biet", () => {
  const fel = [];
  for (const figur of figurer) for (const id of SMA) {
    const sak = saken(id).delar(figur.matt, { figur }).filter((d) => !d.faste), allt = genomKameran([...sak, ...figur.delar(figur.matt).filter((d) => d.led !== "blund")], figur.matt.golv), vem = synligt(allt, 34);
    for (const led of ["ryggV", "ryggH"]) {
      const syns = yta(vem, (nr) => nr < sak.length && sak[nr].led === led);
      if (syns < MINST.fram[id]) fel.push(`${figur.namn} ${id} ${led}: ${syns.toFixed(1)}`);
    }
  }
  assert.deepEqual(fel, []);
});

test("mantlarnas tyg syns framifrån på båda sidor om halsen på alla som har svans", () => {
  const fel = [], svans = figurer.filter((f) => f.matt.svans);
  assert.ok(svans.length >= 15, `${svans.length} med svans`);
  for (const figur of svans) for (const [id, minst] of Object.entries(TYG)) {
    const sak = saken(id).delar(figur.matt, { figur }).filter((d) => d.led !== "ryggL"), tyget = sak[0].farg;
    const vem = synligt(genomKameran([...sak, ...figur.delar(figur.matt).filter((d) => d.led !== "blund")], figur.matt.golv), 34, () => 9999);
    const syns = [0, 1].map((sida) => yta(vem.map((nr, k) => (k % 160 < 80 ? 0 : 1) === sida ? nr : -1), (nr) => nr < sak.length && sak[nr].farg === tyget));
    if (Math.min(...syns) < minst) fel.push(`${figur.namn} ${id}: ${syns.map(Math.round).join(" och ")}`);
  }
  assert.deepEqual(fel, []);
});

test("i sängen syns en kant av saken bredvid alla figurer", () => {
  const V = (50 * Math.PI) / 180, U = (42 * Math.PI) / 180, fel = [];
  /** Som provsidan visar sängen: vriden 50 grader och 42 grader uppifrån. */
  const vy = (delar) => delar.map((d) => ({ ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map(([x, y, z]) => {
    const djup = z * Math.cos(V) - x * Math.sin(V);
    return [75 + x * Math.cos(V) + z * Math.sin(V), y * Math.cos(U) + djup * Math.sin(U), djup * Math.cos(U) - y * Math.sin(U)];
  }) } }));
  const sang = vy(SANG.map((d) => ({ ...d, nat: { tri: d.nat.tri, pos: d.nat.pos.map(([x, y, z]) => [x - 50, y - 116, z]) } })));
  for (const figur of figurer) {
    const { namn, matt } = figur, s = stallbar(T, matt);
    s.stall(stallning("sova", 0, matt));
    const kropp = vy(lagda(s, figur.delar(matt).filter((d) => d.led !== "ogon")));
    for (const sak of ryggsaker) {
      const delar = sak.delar(matt, { figur });
      s.stall(stallning("sova", 0, matt), 0, ligglage(sak, delar, matt));
      const syns = yta(synligt([...vy(lagda(s, delar.filter((d) => !d.faste))), ...kropp, ...sang], -56), (nr) => nr < delar.length);
      if (syns < MINST.sova[sak.id]) fel.push(`${namn} ${sak.id}: ${syns.toFixed(1)}`);
    }
  }
  assert.deepEqual(fel, []);
});

/** Avståndet från en punkt till det närmaste av näten. */
const tillKroppen = (p, delar) => Math.min(...delar.map((d) => avstand(p, d.nat)));
const kroppen = ({ matt, delar }) => delar(matt).filter((d) => d.kant && ["bal", "huvud"].includes(typeof d.led === "function" ? "bal" : d.led) && d.nat.tri.length > 20);
test("mantlarna sitter fast vid halsen på båda sidor, och säckens rem ligger nära figuren", () => {
  const fel = [];
  for (const figur of figurer) {
    const fast = kroppen(figur), { namn, matt } = figur;
    for (const id of ["cape", "hw-vampyrmantel"]) {
      const p = saken(id).delar(matt, { figur }).filter((d) => d.kant && ["rygg", "ryggF"].includes(d.led)).flatMap((d) => d.nat.pos).filter(([, y]) => y < 66);
      for (const sida of [-1, 1]) {
        const nara = p.filter(([x]) => (x - 50) * sida > 4).sort((a, b) => b[2] - a[2]).slice(0, 12), glapp = Math.min(...nara.map((q) => tillKroppen(q, fast)));
        if (glapp > HALS) fel.push(`${namn} ${id} ${sida}: ${glapp.toFixed(1)} från halsen`);
      }
    }
    const rem = saken("jul-tomtesack").delar(matt, { figur }).filter((d) => d.led === "bal").flatMap((d) => d.nat.pos).filter(([x]) => x > 45);
    const ut = Math.max(...rem.filter((_, i) => i % 5 === 0).map((q) => tillKroppen(q, fast)));
    if (!rem.length || ut > REM) fel.push(`${namn} remmen: ${ut.toFixed(1)} från kroppen`);
  }
  assert.deepEqual(fel, []);
});

test("tabellen i dokumentationen stämmer över tiden, och inget når ryggstödet eller utanför sängen", () => {
  const text = readFileSync(new URL("../docs/FIGURER-3D.md", import.meta.url), "utf8"), RADER = { cape: "Manteln", "hw-vampyrmantel": "Vampyrmanteln", "myst-fevingar": "Févingarna", "myst-fjarilsvingar": "Fjärilsvingarna", "myst-drakvingar": "Drakvingarna", "myst-anglavingar": "Änglavingarna", "hw-fladdervingar": "Fladdermusvingarna", "jul-snoangelvingar": "Snöängelvingarna", "jul-tomtesack": "Tomtesäcken" };
  const fel = [];
  for (const sak of ryggsaker) {
    const alla = figurer.map((figur) => rackvidd(T, figur, sak)), storst = (k) => Math.max(...alla.map((r) => r[k]));
    const matt = [storst("bak"), storst("sida"), Math.min(...alla.map((r) => r.under)), storst("sovSida"), storst("sovUpp")];
    const rad = text.match(new RegExp(`^\\| ${RADER[sak.id]} \\|(.*)\\|$`, "m"))?.[1].split("|").map((v) => Number(v.trim().replace(",", ".")));
    if (!rad || matt.some((v, i) => !(Math.abs(v - rad[i]) <= 0.0101))) fel.push(`${sak.id}: ${matt.map((v) => v.toFixed(3)).join(" ")} mot ${rad}`);
    if (matt[0] * 80 > RYGGSTOD) fel.push(`${sak.id} går ${(matt[0] * 80 - RYGGSTOD).toFixed(1)} in i ryggstödet`);
    if (matt[3] > 0.45) fel.push(`${sak.id} når ${matt[3].toFixed(3)} åt sidan i sängen`);
  }
  assert.deepEqual(fel, []);
});
