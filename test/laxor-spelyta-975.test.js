// ============================================================================
// Läxans Havshoppet fyller hela ytan (#975): klassen finns bara medan eleven spelar, i alla
// utgångar, mynten ligger på ytan, och eleven är tillbaka vid Gångertabell efteråt.
// Vyn, sparningen och mynten är de riktiga, spelet en attrapp (test/helpers/laxa-tabell-rig.js).
// Kör: node --test test/laxor-spelyta-975.test.js
// ============================================================================

import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaLaxRigg } from "./helpers/laxa-tabell-rig.js";

const DAG = 24 * 3600 * 1000;
const bilaga = { id: "b1", typ: "tabell", tabeller: [3], division: false, mal: 5 };
let rig, fs, watch, bilagaVy, laxa, vy, lyssnare, nr = 0;

before(async () => {
  rig = await skapaLaxRigg();
  fs = rig.fs;
  ({ bilagaVy } = await import("../src/laxor/elev/lxe-bilagor.js"));
  watch = await import("../src/laxor/elev/laxor-watch.js");
  await Promise.all(["hopp/hopp-kallor", "hopp/hopp-spel", "data-mynt", "laxor/elev/lxe-tabell", "laxor/elev/lxe-mynt"].map((f) => import(`../src/${f}.js`)));
});
after(() => { watch.stopLaxorWatch(); rig.dom.stada(); });

beforeEach(async () => {
  const id = `L${++nr}`;
  rig.starta = rig.spel = null;
  await fs.setDoc(fs.doc(fs.db, "studentData", "alva"), { coins: 0, avatarId: "fox", avatarItems: [] });
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva"] });
  await fs.setDoc(fs.doc(fs.db, "laxor", id), {
    classId: "4a", titel: "3:ans tabell", arkiverad: false, myntPa: true, bilagor: [bilaga],
    synligFran: fs.Timestamp.fromMillis(Date.now() - DAG), klarTill: fs.Timestamp.fromMillis(Date.now() + DAG),
  });
  watch.stopLaxorWatch();
  await rig.loggaIn("alva");
  laxa = { id, ...fs.las(`laxor/${id}`) };
  await watch.laxorForMe("alva");
  vy = await bilagaVy(bilaga, { laxa, meId: "alva" });
  rig.dom.doc.body.append(vy.el);
  await rig.vanta();
  lyssnare = rig.dom.lyssnare(rig.dom.fonster);
});
afterEach(async () => {
  vy.destroy();
  vy.el.remove();
  await rig.vanta();
  assert.equal(pa(), false, "klassen är borta efter testet");
  await window.__ppLaxorLamna();
});

const $ = (sel) => vy.el.querySelector(sel);
const pa = () => rig.dom.doc.body.classList.contains("spel-lage");
const tryck = async (sel) => { $(sel).click(); await rig.vanta(); };

test("ytan fylls medan eleven spelar, och räknaren för mynt ligger på den", async () => {
  let slapp;
  rig.starta = () => new Promise((klar) => { slapp = klar; });
  await tryck('[data-act="hoppa"]');
  assert.equal(pa(), false, "medan spelet laddas syns läxan och Avbryt");
  slapp();
  await rig.vanta();
  assert.equal(pa(), true);
  rig.spel.svara(true);
  await rig.vanta();
  const mynt = $(".spelyta").querySelector("[data-mynt-spel]");
  assert.equal(mynt.hidden, false);
  assert.match(mynt.textContent, /\+1 Pluggmynt/);
});

test("Sluta visar läxan igen, rullad dit den var, och Hoppa igen fyller ytan på nytt", async () => {
  const rullat = [];
  Object.assign(rig.dom.fonster, { scrollY: 420, scrollTo: (x, y) => rullat.push([y, pa()]) });
  try {
    await tryck('[data-act="hoppa"]');
    for (let i = 1; i <= 2; i++) {
      rig.spel.sluta();
      assert.deepEqual([pa(), $(".spelyta")], [false, null], "direkt, inte först i nästa varv");
      assert.deepEqual(rullat.at(-1), [420, false], "läxan har sin vanliga höjd när den rullas");
      assert.equal(rullat.length, i);
      assert.ok($(".lxe-tabell-hoppat"));
      await tryck("[data-hoppa]");
      assert.equal(pa(), true);
    }
  } finally {
    delete rig.dom.fonster.scrollTo;
    delete rig.dom.fonster.scrollY;
  }
});

test("bakåtknappen, menyval, utloggning och utbytt sida: klassen försvinner och allt sparas", async () => {
  const utgangar = {
    "sidan byts": () => { rig.dom.fonster.dispatchEvent(new Handelse("hashchange")); assert.equal(pa(), false, "innan nästa sida har ritats"); vy.destroy(); },
    "vyn städas först": () => vy.destroy(),
    "utloggning": () => window.__ppLaxorLamna(),
  };
  let ratt = 0;
  for (const [namn, ga] of Object.entries(utgangar)) {
    await tryck('[data-act="hoppa"]');
    assert.equal(pa(), true, namn);
    rig.spel.svara(true);
    rig.spel.svara(true);
    ratt += 2;
    await ga();
    assert.deepEqual([pa(), rig.spel.stadat], [false, true], namn);
    await rig.vanta();
    assert.equal(pa(), false, `${namn}: klassen kommer inte tillbaka`);
    assert.equal(rig.dom.lyssnare(rig.dom.fonster), lyssnare, `${namn}: inga lyssnare kvar`);
    vy.destroy();
    vy.el.remove();
    await window.__ppLaxorLamna();
    assert.equal(fs.las(`laxor/${laxa.id}/elev/alva`).tabell.b1.ratt, ratt, namn);
    assert.equal(fs.las("studentData/alva").coins, ratt, namn);
    vy = await bilagaVy(bilaga, { laxa, meId: "alva" });
    rig.dom.doc.body.append(vy.el);
  }
});

test("går spelet inte att öppna fylls ytan aldrig", async () => {
  rig.starta = () => { throw new Error("nätet försvann"); };
  await tryck('[data-act="hoppa"]');
  assert.deepEqual([pa(), $("[data-spelfel]").hidden], [false, false]);
});

test("Havshoppets egna regler för den fyllda ytan gäller bara över 820 px", () => {
  for (const f of ["60-laxor-tabell.css", "63-havshoppet.css"]) {
    const css = readFileSync(new URL(`../src/styles/${f}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const utanfor = css.replace(/@media \(min-width: 821px\) \{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
    assert.notEqual(utanfor, css, f);
    assert.doesNotMatch(utanfor, /spelyta/, f);
  }
});
