// Namnskyltarna när djuren trängs (#1018): vilka som syns, att hjärtan alltid syns, och att inget blinkar. Den riktiga sidan i node.
// Kör: node --test test/rum3d-djur-trangsel.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg;
before(async () => { rigg = await skapaSidRigg(); });
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const GRANS = 0.25;
const hund = (n) => ({ uid: `hund#${n}`, id: "hund", name: `Hund ${n}` });
const elev = (djur, o) => ({ ownedItems: [], ownedCounts: {}, coins: 1, appleCount: 0, floorApples: [], pets: [], roomAnimals: [], room: { placements: {}, tre: { v: 1, saker: {}, djur } }, ...o });
const skyltar = (s) => s.rot.querySelectorAll(".rum3d-skylt").filter((e) => !e.hidden);
const gomd = ({ children: [namn] }) => namn.hidden || namn.classList.contains("rum3d-gomd");
const syns = (s) => skyltar(s).filter((e) => !gomd(e));
const namnen = (s) => syns(s).map((e) => e.children[0].textContent).sort();
const ruta = (e) => {
  const { offsetWidth: b, offsetHeight: h } = e.children[0];
  const { clientWidth, clientHeight } = e.parentNode;
  return { b, h, v: (parseFloat(e.style.left) * clientWidth) / 100 - b / 2, t: (parseFloat(e.style.top) * clientHeight) / 100 - h };
};
/** Den största delen av en skylt som en annan täcker. */
function mest(s) {
  const r = syns(s).map(ruta);
  let ut = 0;
  r.forEach((a, i) => r.slice(i + 1).forEach((b) => {
    const x = Math.min(a.v + a.b, b.v + b.b) - Math.max(a.v, b.v), y = Math.min(a.t + a.h, b.t + b.h) - Math.max(a.t, b.t);
    if (x > 0 && y > 0) ut = Math.max(ut, (x * y) / Math.min(a.b * a.h, b.b * b.h));
  }));
  return ut;
}
async function valj(s, namn) {
  s.yta.focus();
  for (let i = 0; i < 20 && s.rot.querySelector(".rum3d-vald").textContent !== namn; i++) await s.tangent("ArrowRight");
  assert.equal(s.rot.querySelector(".rum3d-vald").textContent, namn);
}

/** Fem skyltar utan rum: `ga(ms)` ritar 60 bilder i sekunden, `framme()` → namnen som syns. */
async function fem(t, rang) {
  const { skapaSkyltar } = await import("../src/rum3d/djur-skylt.js");
  const { T } = rigg, yta = document.createElement("div"), el = document.createElement("canvas"), varlden = new T.Scene(), kamera = new T.PerspectiveCamera(45, 4 / 3, 0.1, 50);
  yta.append(el);
  kamera.position.set(0, 1, 6);
  kamera.updateMatrixWorld();
  let nu = 1000;
  t.mock.method(performance, "now", () => nu);
  const skyltar = skapaSkyltar({ el, tre: { T, scen: varlden } }, rang), grupper = new Map(), rad = new Map();
  for (const n of ["a", "b", "c", "d", "e"]) {
    grupper.set(n, new T.Group());
    rad.set(n, skyltar.visa(n, grupper.get(n), `Djur ${n}`, 0.7));
  }
  return {
    slapp: skyltar.slapp,
    framme: () => [...rad].filter(([, e]) => !e.hidden && !gomd(e)).map(([n]) => n).join(""),
    stall(n, x, z) {
      grupper.get(n).position.set(x, 0, z);
      grupper.get(n).updateMatrixWorld();
    },
    ga(ms) {
      for (const slut = nu + ms; nu < slut;) {
        nu += 1000 / 60;
        varlden.onAfterRender(null, varlden, kamera);
      }
    },
  };
}

test("fem skyltar på exakt samma plats: en syns, den viktigaste, och den som är kvar när de andra går kommer tillbaka", async (t) => {
  let forst = "c";
  const { ga, framme, stall, slapp } = await fem(t, (n) => (n === forst ? 0 : 1));
  ga(20);
  assert.equal(framme(), "c", "direkt, utan att vänta");
  forst = "e";
  ga(300);
  assert.equal(framme(), "c", "den som syns står kvar en stund");
  ga(700);
  assert.equal(framme(), "e");
  forst = "c"; // fram och tillbaka fortare än en halv sekund: inget byts
  ga(260);
  forst = "e";
  for (let i = 0; i < 20; i++) {
    ga(260);
    forst = forst === "e" ? "c" : "e";
    assert.equal(framme(), "e");
  }
  forst = "e";
  stall("a", 2, 0);
  ga(1000);
  assert.equal(framme(), "ae", "a har plats");
  slapp();
});

test("närmast kameran först: den närmaste skylten syns, och när ett annat djur går närmare tar det över", async (t) => {
  const { ga, framme, stall, slapp } = await fem(t, () => 2);
  ["a", "b", "c", "d", "e"].forEach((n, i) => stall(n, 0, [0.2, 0.1, 0.4, 1, 0][i])); // d är närmast, varken först eller sist
  ga(20);
  assert.equal(framme(), "d");
  stall("b", 0, 1.1);
  ga(2000);
  assert.equal(framme(), "d", "nästan lika nära: den som syns är kvar");
  stall("b", 0, 1.6);
  ga(2000);
  assert.equal(framme(), "b");
  slapp();
});

test("fem djur som krockar och står still: inget byts efter den första sekunden, vaket eller i vila", async () => {
  const djur = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`hund#${n}`, { x: (n - 3) * 0.6, z: 0 }]));
  for (const vaket of [true, false]) for (const skala of [1, 0.35, 0.2]) {
    const s = await rigg.oppna(elev(djur, { roomAnimals: [1, 2, 3, 4, 5].map(hund) }), { stilla: true });
    Object.assign(s.rot.querySelector(".rum3d-skyltar"), { clientWidth: 800 * skala, clientHeight: 600 * skala });
    if (!vaket) await s.steg(20);
    await s.steg(1);
    if (vaket) s.scen.vakna(20000);
    const fore = namnen(s).join(), vad = `skala ${skala}, vaket ${vaket}`;
    assert.ok(skyltar(s).length === 5 && fore, vad);
    if (skala < 1) assert.ok(syns(s).length < 5, `de krockar: ${vad}`);
    let bilder = 0;
    for (let i = 0; i < 12 * 60; i++) {
      bilder += await s.steg();
      assert.equal(namnen(s).join(), fore, `${vad}, bild ${i}`);
      assert.ok(mest(s) <= GRANS + 0.01, `${mest(s)}, ${vad}`);
    }
    assert.ok(vaket ? bilder > 700 : bilder <= 25, `${bilder} bilder, ${vad}`);
    await s.stang();
  }
});

test("hungrig först: det hungriga mysterydjuret syns fast det är längst bort, men inte när det är mätt", async () => {
  for (const [hungrig, post] of [[true, { stage: 1, feedCount: 0 }], [false, { stage: 3, feedCount: 25 }]]) {
    const s = await rigg.oppna(elev({ p1: { x: -1, z: -1 }, "hund#1": { x: 0, z: 0 }, "hund#2": { x: 1, z: 1 } }, {
      roomAnimals: [1, 2].map(hund), pets: [{ id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, ...post }],
    }), { stilla: true });
    Object.assign(s.rot.querySelector(".rum3d-skyltar"), { clientWidth: 60, clientHeight: 45 });
    await s.steg(3);
    const langt = (n) => s.objekt(n).grupp.position.distanceTo(s.scen.tre.kamera.position);
    assert.ok(langt("djur:p1") > langt("djur:hund~1") + 0.5 && langt("djur:hund~1") > langt("djur:hund~2") + 0.5, "p1 är längst bort");
    assert.deepEqual(namnen(s), [hungrig ? "Gnistan" : "Hund 2"]);
    await s.stang();
  }
});

test("fem djur i en hög på en liten skärm: gåvan först, sedan det valda, hjärtan syns ändå, och skyltarna kommer tillbaka", async () => {
  const P = { x: 0, z: 0 };
  const s = await rigg.oppna(elev({ "hund#1": P, "hund#2": P, "hund#3": P, p1: P, "animal_horse#1": P }, {
    roomAnimals: [1, 2, 3].map(hund), farm: { gardenTier: 1, barnLevel: 1, placedAnimals: [], animals: [{ uid: "animal_horse#1", id: "animal_horse", name: "Pärlan", trivsel: 90 }] },
    pets: [{ id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 3, feedCount: 25 }],
  }), { stilla: true });
  Object.assign(s.rot.querySelector(".rum3d-skyltar"), { clientWidth: 160, clientHeight: 120 });
  await s.steg(20);
  assert.equal(skyltar(s).length, 5);
  assert.ok(namnen(s).some((n) => n.includes("Pärlan")), `hästen har en gåva: ${namnen(s)}`);
  assert.ok(mest(s) <= GRANS, `${mest(s)}`);

  for (const namn of ["Hund 1", "Hund 2", "Hund 3"]) {
    await valj(s, namn);
    await s.steg(2);
    assert.ok(namnen(s).includes(namn), `${namn} är vald: ${namnen(s)}`);
    assert.ok(mest(s) <= GRANS, `${mest(s)}`);
  }
  await s.knapp("Sköt om");
  await valj(s, "Hund 1");
  await s.steg(1);
  const trean = skyltar(s).find((e) => e.children[0].textContent === "Hund 3");
  assert.equal(gomd(trean), true);
  assert.equal(trean.children[1].className, "rum3d-hjartan", "hjärtat ligger bredvid namnet, inte i det");
  assert.ok(!trean.hidden && !trean.children[1].hidden);
  assert.ok(skyltar(s).every((e) => e === trean || +e.style.zIndex < +trean.style.zIndex), "hjärtat är överst");
  assert.match(readFileSync(new URL("../src/styles/65-rum-3d.css", import.meta.url), "utf8"), /\.rum3d-skylt > \.rum3d-gomd \{ visibility: hidden; \}/);

  await s.steg(20);
  const bilder = await s.steg(10);
  assert.ok(bilder <= 21, `${bilder} bilder på tio sekunder: rummet vilar fast skyltar är gömda`);
  const fore = namnen(s);
  assert.ok(!fore.includes("Hund 3"));
  for (const namn of ["Hund 1", "Hund 2", "Pärlan", "Gnistan"]) {
    await valj(s, namn);
    await s.knapp("Lägg i lådan");
  }
  await s.steg(2);
  assert.deepEqual(namnen(s), ["Hund 3"], "det finns plats igen");
});

test("fem djur går omkring och trängs: ingen skylt är täckt länge, ingen blinkar, och en syns alltid", async (t) => {
  const djur = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`hund#${n}`, { x: (n - 3) * 0.3, z: 0 }]));
  const s = await rigg.oppna(elev(djur, { roomAnimals: [1, 2, 3, 4, 5].map(hund) }));
  await s.steg(2);
  const lage = new Map(); // skylten → { dold, sedan }
  let tackt = 0, langst = 0, byten = 0, kortast = Infinity, gomda = 0;
  for (let i = 0; i < 60 * 60; i++) {
    await s.steg();
    tackt = mest(s) > GRANS + 0.01 ? tackt + 1 : 0; // platsen i sidan är avrundad
    langst = Math.max(langst, tackt);
    assert.ok(syns(s).length >= 1);
    for (const e of skyltar(s)) {
      const dold = gomd(e), l = lage.get(e);
      if (dold) gomda++;
      if (l && l.dold === dold) continue;
      if (l?.sedan) kortast = Math.min(kortast, i - l.sedan);
      if (l) byten++;
      lage.set(e, { dold, sedan: l ? i : 0 });
    }
  }
  t.diagnostic(`en minut: ${byten} byten, tätast ${(kortast / 60).toFixed(2)} s, täckt i högst ${(langst / 60).toFixed(2)} s`);
  assert.ok(gomda > 0 && byten > 0, "de trängdes");
  assert.ok(langst <= 66, `täckt i ${langst} bilder`);
  assert.ok(kortast >= 27, `bytte efter ${kortast} bilder`);
});
