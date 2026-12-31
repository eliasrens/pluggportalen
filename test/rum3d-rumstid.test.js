// Rumstid (#1022): talen, källorna, taket, dygnet och det som sparas. Utan rummet.
// Kör: node --test test/rum3d-rumstid.test.js
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";

let rigg, R, S, ruta, data, mynt;
const DAG = "2026-10-05";
const varna = console.warn;
before(async () => {
  rigg = await skapaRumRigg();
  data = await import("../src/data.js");
  R = await import("../src/rum3d/rumstid-rakna.js");
  S = await import("../src/rum3d/rumstid-spara.js");
  mynt = await import("../src/mynt-dag.js");
  globalThis.document ??= { body: {}, addEventListener() {} };
  ruta = await import("../src/rum3d/rumstid-ruta.js");
  console.warn = () => {};
});
beforeEach(async () => {
  rigg.sparr = rigg.sparrTx = rigg.sparrLas = null;
  localStorage.clear();
  for (const uid of ["alva", "bilal"]) await rigg.satt(uid, { coins: 1 });
  await rigg.loggaIn("alva");
});
after(() => { console.warn = varna; return rigg.loggaIn(null); });

test("läget: bara true betyder på, och alla elevens klasser måste ha det", () => {
  const pa = { rumstid: true };
  assert.equal(R.rumstidPa([pa]), true);
  assert.equal(R.rumstidPa([pa, pa]), true);
  assert.equal(R.rumstidPa([]), false);
  for (const v of [undefined, false, null, "true", 1, {}, { pa: true }]) {
    assert.equal(R.rumstidPa([{ rumstid: v }]), false, String(v));
    assert.equal(R.rumstidPa([pa, { rumstid: v }]), false, `två klasser, ${v}`);
  }
});

test("starten är 5 minuter, och varje mynt från varje källa för sig ger 10 sekunder", () => {
  assert.equal(R.tillgang({ mynt: null, snabb: 0 }), 300);
  for (const kalla of ["ovning", "lasresa", "amnes", "ekv", "laxa"]) {
    assert.equal(R.tillgang({ mynt: R.myntSomGerTid({ [kalla]: 7 }), snabb: 0 }), 370, kalla);
  }
  assert.equal(R.myntSomGerTid({ gard: 40, xp: 50, senastMynt: 9 }), 0, "gåvan ger ingen tid");
  assert.equal(R.myntSomGerTid({ ovning: 1, lasresa: 2, amnes: 3, ekv: 4, laxa: 5, gard: 8 }), 15);
  assert.deepEqual([...R.TID_KALLOR, "gard"].sort(), [...mynt.KALLOR].sort(), "en ny källa i kvittot måste få ett val här");
});

test("trasiga tal räknas som noll", () => {
  assert.equal(R.myntSomGerTid({ ovning: "7", lasresa: -3, amnes: NaN, ekv: null, laxa: 2 }), 2);
  assert.equal(R.myntSomGerTid(null), 0);
  assert.deepEqual(R.dagens({ dag: DAG, anvant: "x", snabb: -1 }, DAG), { anvant: 0, snabb: 0 });
  assert.deepEqual(R.dagens({ dag: "2026-10-04", anvant: 200, snabb: 50 }, DAG), { anvant: 0, snabb: 0 });
});

test("taket: 20 minuter per dag, med påfyllningen inräknad, och 5 minuter påfyllning", () => {
  assert.equal(R.tillgang({ mynt: 90, snabb: 0 }), 1200);
  assert.equal(R.tillgang({ mynt: 5000, snabb: 300 }), 1200);
  assert.equal(R.tillgang({ mynt: 0, snabb: 900 }), 600);
  let t = { mynt: 0, snabb: 0 }, svar = 0;
  for (; svar < 100 && R.paSvar(t) > 0; svar++) t = { ...t, snabb: t.snabb + R.paSvar(t) };
  assert.deepEqual([svar, t.snabb], [30, 300]);
  assert.equal(R.paSvar({ mynt: 89, snabb: 0 }), 10);
  assert.equal(R.paSvar({ mynt: 90, snabb: 0 }), 0);
});

test("klockans text", () => {
  assert.deepEqual([300, 299.2, 60, 9.01, 0.2, 0].map(R.klocktext), ["5:00", "5:00", "1:00", "0:10", "0:01", "0:00"]);
});

test("dygnet byts vid midnatt i Sverige, sommar som vinter", () => {
  for (const [ms, dag] of [
    ["2026-07-01T21:59:59Z", "2026-07-01"], ["2026-07-01T22:00:00Z", "2026-07-02"], // sommartid
    ["2026-12-01T22:59:59Z", "2026-12-01"], ["2026-12-01T23:00:00Z", "2026-12-02"], // vintertid
    ["2026-10-24T22:00:00Z", "2026-10-25"], ["2026-10-25T22:30:00Z", "2026-10-25"], ["2026-10-25T23:00:00Z", "2026-10-26"], // dagen med 25 timmar
    ["2026-03-28T23:00:00Z", "2026-03-29"], ["2026-03-29T21:59:59Z", "2026-03-29"], ["2026-03-29T22:00:00Z", "2026-03-30"], // dagen med 23
  ]) assert.equal(mynt.myntDag(Date.parse(ms)), dag, ms);
});

test("gångertalen är 2 till 9, och ett missat tal kommer tillbaka", () => {
  const g = ruta.gangertal(), sedda = new Set();
  for (let i = 0; i < 500; i++) {
    const { a, b } = g.next();
    assert.ok(a >= 2 && a <= 9 && b >= 2 && b <= 9, `${a} × ${b}`);
    sedda.add(a).add(b);
  }
  assert.equal(sedda.size, 8);
  const miss = g.next();
  g.missad(miss);
  assert.ok(Array.from({ length: 12 }, () => g.next().key).includes(miss.key));
});

test("sparar { dag, anvant, snabb }, och inget när inget är nytt", async () => {
  const s = S.tidSparning("alva");
  s.franServern(DAG, undefined);
  await s.spara(DAG);
  assert.equal(rigg.las("alva").rumstid, undefined);
  s.satt(DAG, { anvant: 61.6, snabb: 20 });
  await s.spara(DAG);
  assert.deepEqual(rigg.las("alva"), { coins: 1, rumstid: { dag: DAG, anvant: 62, snabb: 20 } });
  assert.equal(s.osparat(DAG), false);
});

test("en annan dator har räknat mer: det sänks aldrig, och räkningen här följer med", async () => {
  const s = S.tidSparning("alva");
  s.franServern(DAG, undefined);
  await rigg.satt("alva", { rumstid: { dag: DAG, anvant: 200, snabb: 10 } });
  s.satt(DAG, { anvant: 50, snabb: 30 });
  await s.spara(DAG);
  assert.deepEqual(rigg.las("alva").rumstid, { dag: DAG, anvant: 200, snabb: 30 });
  assert.equal(s.las(DAG).anvant, 200);
});

test("nekad skrivning: tiden finns kvar i webbläsaren, och går fram nästa gång", async () => {
  const s = S.tidSparning("alva");
  s.satt(DAG, { anvant: 40 });
  rigg.sparrTx = async () => { throw new Error("inget nät"); };
  await s.spara(DAG);
  assert.equal(rigg.las("alva").rumstid, undefined);
  rigg.sparrTx = null;
  const igen = S.tidSparning("alva"); // sidan laddades om
  assert.equal(igen.las(DAG).anvant, 40);
  await igen.spara(DAG);
  assert.equal(rigg.las("alva").rumstid.anvant, 40);
});

test("byte av elev på samma dator: kamraten har sin egen tid, och inget skrivs på fel elev", async () => {
  const alva = S.tidSparning("alva"), bilal = S.tidSparning("bilal");
  alva.satt(DAG, { anvant: 290, mynt: 12 });
  assert.deepEqual([bilal.las(DAG).anvant, bilal.las(DAG).mynt], [0, null]);
  await rigg.loggaIn("bilal");
  await alva.spara(DAG);
  assert.deepEqual([rigg.las("alva").rumstid, rigg.las("bilal").rumstid], [undefined, undefined]);
});

test("en sen skrivning från i går rör inte den nya dagen, varken på servern eller i webbläsaren", async () => {
  const riktig = Date.now, NY = "2026-10-06";
  Date.now = () => Date.parse("2026-10-06T08:00:00Z");
  try {
    const s = S.tidSparning("alva");
    let slapp;
    rigg.sparrTx = () => new Promise((r) => { slapp = r; });
    s.satt(DAG, { anvant: 100 });
    const klart = s.spara(DAG);
    for (let i = 0; i < 50 && !slapp; i++) await new Promise((r) => setTimeout(r, 1));
    await rigg.satt("alva", { rumstid: { dag: NY, anvant: 280, snabb: 0 } }); // en annan dator
    s.satt(NY, { anvant: 30, mynt: 4 });
    slapp();
    await klart;
    assert.deepEqual(rigg.las("alva").rumstid, { dag: NY, anvant: 280, snabb: 0 });
    assert.deepEqual([s.las(NY).anvant, s.las(NY).mynt], [30, 4]);
    s.satt(DAG, { mynt: 9 });
    assert.deepEqual([s.las(NY).anvant, s.las(NY).mynt], [30, 4], "en äldre dag skrivs aldrig över en nyare");
  } finally {
    Date.now = riktig;
  }
});

test("datorns klocka gick före: en dag som inte har kommit än låser inte dagens räkning", async () => {
  const riktig = Date.now;
  Date.now = () => Date.parse("2026-10-05T08:00:00Z");
  try {
    const s = S.tidSparning("alva");
    s.satt("2027-10-05", { anvant: 5 });
    await rigg.satt("alva", { rumstid: { dag: "2027-10-05", anvant: 5, snabb: 0 } });
    s.satt(DAG, { anvant: 20 });
    assert.equal(s.las(DAG).anvant, 20);
    await s.spara(DAG);
    assert.deepEqual(rigg.las("alva").rumstid, { dag: DAG, anvant: 20, snabb: 0 });
  } finally {
    Date.now = riktig;
  }
});

test("två flikar delar räkningen, och utan localStorage räknar fliken själv", () => {
  const a = S.tidSparning("alva"), b = S.tidSparning("alva");
  a.satt(DAG, { anvant: 10 });
  b.satt(DAG, { anvant: b.las(DAG).anvant + 5 });
  assert.equal(a.las(DAG).anvant, 15);
  assert.equal(a.las("2026-10-06").anvant, 0, "en ny dag börjar om");
  const riktig = globalThis.localStorage, av = () => { throw new Error("av"); };
  globalThis.localStorage = { getItem: av, setItem: av, removeItem: av };
  try {
    const c = S.tidSparning("alva");
    c.satt(DAG, { anvant: 7 });
    assert.equal(c.las(DAG).anvant, 7);
  } finally {
    globalThis.localStorage = riktig;
  }
});

test("kvittot: saknas det är det noll mynt, och ett fel kastas så att det går att försöka igen", async () => {
  assert.equal(await S.lasKvitto("alva", DAG), 0);
  await rigg.fs.setDoc(rigg.fs.doc(rigg.fs.db, "studentData", "alva", "myntDag", DAG), { dag: DAG, ovning: 5, gard: 8 });
  assert.equal(await S.lasKvitto("alva", DAG), 5);
  rigg.sparrLas = async () => { throw new Error("nej"); };
  await assert.rejects(S.lasKvitto("alva", DAG));
});

test("rutan och klockan laddas bara med import(), och besöket känner inte till dem", () => {
  const mapp = new URL("../src/rum3d/", import.meta.url);
  const statiskt = (fil) => [...readFileSync(new URL(fil, mapp), "utf8").matchAll(/^import .* from "\.\/(rumstid[^"]*)";$/gm)].map((t) => t[1]);
  const utanfor = readdirSync(mapp).filter((f) => f.endsWith(".js") && !f.startsWith("rumstid"));
  assert.deepEqual(utanfor.flatMap((f) => statiskt(f).map((t) => `${f} ${t}`)), ["rum-sida.js rumstid-lage.js"]);
  assert.deepEqual(statiskt("rumstid-lage.js"), ["rumstid-rakna.js"]);
});
