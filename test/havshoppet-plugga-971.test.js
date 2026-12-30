// ============================================================================
// Havshoppet i Plugga (#971): när läget syns, tabellvalet, och resultatet en gång per
// omgång. Belöningen, framstegen och klass-EXP är de riktiga mot minnes-Firestore,
// spelet en attrapp (test/helpers/laxa-tabell-rig.js).
// Kör: node --test test/havshoppet-plugga-971.test.js
// ============================================================================

import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";
import { skapaLaxRigg } from "./helpers/laxa-tabell-rig.js";
import { areaContentFlags, availableGamemodes, visibleGamemodesForClassArea } from "../src/gamemode-visibility.js";
import { quizFragor } from "../src/hopp/hopp-kallor.js";
import { planKlassExp } from "../src/klasscenter/kc-exp-regler.js";

const q = (extra = {}) => ({ question: "Vad?", options: ["Ja", "Nej"], answerIndex: 0, ...extra });
const TABELLOMRADE = { id: "gangra", generator: { topics: [{ topic: "multiplikation", variants: ["tabeller"] }] } };
const har = (area) => areaContentFlags(area).havshoppet;

// --- När läget syns ------------------------------------------------------------------

test("quizområde: läget syns precis när spelet har en fråga att ställa", () => {
  const fall = {
    vanlig: [q()],
    blandat: [q({ passage: "En text." }), q()],
    "tom lästext": [q({ passage: "  " })],
    "bara lästext": [q({ passage: "En text." }), q({ passage: "En till." })],
    "bara ett svar": [q({ options: ["Ja"] })],
    "två likadana svar": [q({ options: ["Ja", " Ja "] })],
    "rätt svar saknas": [q({ answerIndex: 7 })],
    "ingen frågetext": [q({ question: " " })],
    trasigt: [null, {}, "x"],
    tomt: [],
  };
  const syns = Object.keys(fall).filter((namn) => {
    assert.equal(har({ quiz: fall[namn] }), quizFragor(fall[namn]) !== null, namn);
    return har({ quiz: fall[namn] });
  });
  assert.deepEqual(syns, ["vanlig", "blandat", "tom lästext"]);
});

test("generator-område: bara multiplikation med tabeller, i nytt och gammalt format", () => {
  const g = (topic, variants) => ({ generator: { topic, variants } });
  assert.equal(har(TABELLOMRADE), true);
  assert.equal(har(g("multiplikation", ["tabeller", "bild"])), true);
  assert.equal(har({ generator: { topics: [{ topic: "addition", variants: ["enkel"] }, { topic: "multiplikation", variants: ["tabeller"] }] } }), true);
  for (const fel of [g("multiplikation", ["stora-tal"]), g("division", ["tabeller"]), g("addition", ["enkel"]), { pairs: [{ term: "a", definition: "b" }] }, {}, null]) assert.equal(har(fel), false);
});

test("läraren kan dölja läget för området, klassen och klassen på området", () => {
  for (const area of [{ id: "a", quiz: [q()] }, { ...TABELLOMRADE, id: "a" }]) {
    const syns = (a, cls) => visibleGamemodesForClassArea(a, cls).some((m) => m.id === "havshoppet");
    assert.ok(availableGamemodes({ ...area, hiddenModes: ["havshoppet"] }).some((m) => m.id === "havshoppet"), "kryssrutan finns kvar hos läraren");
    assert.equal(syns(area, {}), true);
    assert.equal(syns({ ...area, hiddenModes: ["havshoppet"] }, {}), false);
    assert.equal(syns(area, { hiddenModes: ["havshoppet"] }), false);
    assert.equal(syns(area, { areaModes: { a: { hiddenModes: ["havshoppet"] } } }), false);
  }
});

// --- Spelet ---------------------------------------------------------------------------

let rig, fs, spelet, sida;

before(async () => {
  await installeraMinnesFirestore();
  // ui-grund.js läser #app när den laddas: skicka allt till riggens <body>.
  const stubbe = globalThis.document;
  const appen = new Proxy({}, { get: (_, k) => (sida ? (typeof sida[k] === "function" ? sida[k].bind(sida) : sida[k]) : undefined) });
  globalThis.document = new Proxy({}, { get: (_, k) => (k === "getElementById" ? (id) => (id === "app" ? appen : stubbe) : stubbe[k]) });
  rig = await skapaLaxRigg();
  fs = rig.fs;
  rig.dom.fonster.localStorage = globalThis.localStorage;
  sida = rig.dom.doc.createElement("main");
  rig.dom.doc.body.append(sida);
  spelet = await import("../src/games-havshoppet.js");
  await Promise.all(["hopp/hopp-kallor", "hopp/hopp-spel", "data-mynt", "data-farm", "plugga-framsteg", "klasscenter/kc-koppling", "klasscenter/kc-exp-data"].map((f) => import(`../src/${f}.js`)));
});
after(() => rig.dom.stada());

beforeEach(async () => {
  rig.starta = rig.spel = null;
  rig.dom.fonster.location.hash = "";
  globalThis.location = rig.dom.fonster.location;
  await fs.setDoc(fs.doc(fs.db, "studentData", "alva"), { coins: 0, xp: 0, progress: {}, avatarId: "fox", avatarItems: ["keps"] });
  await rig.loggaIn("alva");
  (await import("../src/data.js")).invalidateStudentData("alva");
});

const $ = (sel) => sida.querySelector(sel);
const oppna = (areaData) => spelet.startHavshoppet({ subj: "so", area: areaData.id, areaData });
const starta = async () => { $("[data-starta]").click(); await rig.vanta(); };
const framsteg = (area) => fs.las("studentData/alva").progress[area]?.havshoppet;
const mynt = () => fs.las("studentData/alva").coins;
const QUIZOMRADE = { id: "vikingar", quiz: [q({ category: "fakta" }), q({ question: "Text?", passage: "En text." })] };

test("Sluta: mynt, stjärnor, längsta sträckan och kategorier sparas en gång. Spela igen är en ny omgång", async () => {
  oppna(QUIZOMRADE);
  await starta();
  const { o } = rig.spel;
  assert.deepEqual([o.uid, o.avatarId, o.avatarItems], ["alva", "fox", ["keps"]]);
  assert.deepEqual(Array.from({ length: 4 }, () => o.kalla.next().text), Array(4).fill("Vad?"), "aldrig frågan med lästext");
  for (let i = 0; i < 20; i++) o.paSvar({ ratt: true, fraga: { kategori: "fakta" } });
  o.paSvar({ ratt: false, fraga: { kategori: "fakta" } });
  Object.assign(rig.spel.spel, { ratt: 20, langst: 20, rekord: 34 });
  assert.equal(mynt(), 0, "inget betalas under spelet");
  rig.spel.sluta();
  await rig.vanta();
  const { completed, stars, bestScore, plays, cat } = framsteg("vikingar");
  assert.deepEqual({ completed, stars, bestScore, plays, cat }, { completed: true, stars: 2, bestScore: 20, plays: 1, cat: { fakta: { r: 20, t: 21 } } });
  assert.equal(mynt(), 20);
  assert.match(sida.textContent, /20 rätt svar/);

  $("#again").click();
  await starta();
  Object.assign(rig.spel.spel, { ratt: 10, langst: 10, rekord: 34 });
  rig.spel.sluta();
  await rig.vanta();
  assert.equal(mynt(), 28, "vanliga nedtrappningen: 80 %");
  assert.equal(framsteg("vikingar").plays, 2);
  assert.equal(framsteg("vikingar").stars, 2, "bästa resultatet står kvar");
});

test("inget rätt svar: tillbaka till området utan resultat", async () => {
  oppna(QUIZOMRADE);
  await starta();
  rig.spel.svara(false);
  rig.spel.sluta();
  await rig.vanta();
  assert.equal(framsteg("vikingar"), undefined);
  assert.equal(mynt(), 0);
  assert.match(rig.dom.fonster.location.hash, /^#\/elev\/omrade\?subj=so&area=vikingar$/);
});

test("lämnar eleven sidan mitt i betalas inget, och ett spel som laddas startar aldrig", async () => {
  oppna(QUIZOMRADE);
  await starta();
  rig.spel.svara(true);
  sida.replaceChildren();
  await rig.vanta();
  oppna(QUIZOMRADE);
  rig.spel = null;
  $("[data-starta]").click();
  sida.replaceChildren();
  await rig.vanta();
  assert.equal(rig.spel, null);
  assert.equal(mynt(), 0);
  assert.equal(framsteg("vikingar"), undefined);
});

test("dubbelklick på Starta ger ett spel, och går det inte att öppna är startskärmen tillbaka", async () => {
  let n = 0;
  rig.starta = () => { n++; throw new Error("nätet försvann"); };
  oppna(QUIZOMRADE);
  const knapp = $("[data-starta]");
  knapp.click();
  knapp.click();
  await rig.vanta();
  assert.equal(n, 1);
  assert.match($('[role="alert"]').textContent, /Försök igen/);
  assert.ok($("[data-starta]"));
});

test("tabellområde: snabbval och kryssrutor, minst en tabell, och valet minns per elev", async () => {
  oppna(TABELLOMRADE);
  const kryss = () => sida.querySelectorAll("input").filter((k) => k.checked).map((k) => Number(k.getAttribute("data-tabell")));
  const satt = (t, pa) => {
    const k = sida.querySelectorAll("input").find((x) => x.getAttribute("data-tabell") === String(t));
    k.checked = pa;
    k.dispatchEvent(new Handelse("change"));
  };
  assert.deepEqual(kryss(), [2, 5, 10]);
  sida.querySelectorAll("[data-snabb]")[0].click();
  assert.deepEqual(kryss(), [2]);
  satt(2, false);
  assert.equal($("[data-starta]").disabled, true);
  satt(7, true);
  assert.equal($("[data-starta]").disabled, false);
  await starta();
  assert.ok(Array.from({ length: 30 }, () => rig.spel.o.kalla.next().text).every((t) => /(^7 ×|× 7$)/.test(t)));
  oppna(TABELLOMRADE);
  assert.deepEqual(kryss(), [7]);
  await rig.loggaIn("bo");
  oppna(TABELLOMRADE);
  assert.deepEqual(kryss(), [2, 5, 10], "en annan elev på samma dator");
});

test("trasigt sparat tabellval ger det första valet", () => {
  for (const sparat of [null, "", "{", "[]", "[99]", "7", "null"]) assert.deepEqual(spelet.lasTabeller({ getItem: () => sparat }, "x"), [2, 5, 10]);
  assert.deepEqual(spelet.lasTabeller({ getItem: () => "[10,3,3]" }, "x"), [3, 10]);
  assert.deepEqual(spelet.lasTabeller(null, "x"), [2, 5, 10]);
});

test("stjärnor efter längsta sträckan: 30 = tre, 20 = två, annars en", () => {
  assert.deepEqual([1, 19, 20, 29, 30, 99].map(spelet.stjarnorFor), [1, 1, 2, 2, 3, 3]);
});

test("klass-EXP: en gång per omgång, de tre första omgångerna, aldrig för svar och plask", async () => {
  const las = () => fs.las("classCenters/4a/expMembers/alva")?.counts?.["havshoppet|vikingar"] ?? 0;
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva"] }); // de andra testerna har ingen klass: utdelningen väntar 15 s mellan två omgångar
  (await import("../src/data-classes.js")).clearClassCache();
  assert.deepEqual(planKlassExp("havshoppet", undefined, { area: "vikingar", raknare: {} }), { antal: 1, raknare: { "havshoppet|vikingar": 1 } });
  oppna(QUIZOMRADE);
  await starta();
  for (let i = 0; i < 3; i++) { rig.spel.svara(true); rig.spel.svara(false); }
  await rig.vanta();
  assert.equal(las(), 0, "tre plask och omstarter ger inget");
  rig.spel.sluta();
  await rig.vanta(60);
  assert.equal(las(), 1);
});
