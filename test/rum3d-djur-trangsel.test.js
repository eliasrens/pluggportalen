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
const syns = (s) => skyltar(s).filter((e) => !e.children[0].hidden);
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

test("fem skyltar på exakt samma plats: en syns, den viktigaste, och den som är kvar när de andra går kommer tillbaka", async (t) => {
  const { skapaSkyltar } = await import("../src/rum3d/djur-skylt.js");
  const { T } = rigg, yta = document.createElement("div"), el = document.createElement("canvas"), varlden = new T.Scene(), kamera = new T.PerspectiveCamera(45, 4 / 3, 0.1, 50);
  yta.append(el);
  kamera.position.set(0, 1, 6);
  kamera.updateMatrixWorld();
  let nu = 1000, forst = "c";
  t.mock.method(performance, "now", () => nu);
  const skyltar = skapaSkyltar({ el, tre: { T, scen: varlden } }, (n) => (n === forst ? 0 : 1));
  const grupper = new Map(["a", "b", "c", "d", "e"].map((n) => [n, new T.Group()]));
  const rad = new Map([...grupper].map(([n, g]) => [n, skyltar.visa(n, g, `Djur ${n}`, 0.7)]));
  const framme = () => [...rad].filter(([, e]) => !e.hidden && !e.children[0].hidden).map(([n]) => n).join("");
  const ga = (ms) => {
    for (const slut = nu + ms; nu < slut;) {
      nu += 1000 / 60;
      varlden.onAfterRender(null, varlden, kamera);
    }
  };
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
  grupper.get("a").position.x = 2;
  grupper.get("a").updateMatrixWorld();
  ga(1000);
  assert.equal(framme(), "ae", "a har plats");
  skyltar.slapp();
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
  assert.equal(trean.children[0].hidden, true);
  assert.equal(trean.children[1].className, "rum3d-hjartan", "hjärtat ligger bredvid namnet, inte i det");
  assert.ok(!trean.hidden && !trean.children[1].hidden);
  assert.ok(skyltar(s).every((e) => e === trean || +e.style.zIndex < +trean.style.zIndex), "hjärtat är överst");
  assert.match(readFileSync(new URL("../src/styles/65-rum-3d.css", import.meta.url), "utf8"), /\.rum3d-skylt > span\[hidden\] \{ visibility: hidden; \}/);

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
  const lage = new Map(); // skylten → { gomd, sedan }
  let tackt = 0, langst = 0, byten = 0, kortast = Infinity, gomda = 0;
  for (let i = 0; i < 60 * 60; i++) {
    await s.steg();
    tackt = mest(s) > GRANS + 0.01 ? tackt + 1 : 0; // platsen i sidan är avrundad
    langst = Math.max(langst, tackt);
    assert.ok(syns(s).length >= 1);
    for (const e of skyltar(s)) {
      const gomd = e.children[0].hidden, l = lage.get(e);
      if (gomd) gomda++;
      if (l && l.gomd === gomd) continue;
      if (l?.sedan) kortast = Math.min(kortast, i - l.sedan);
      if (l) byten++;
      lage.set(e, { gomd, sedan: l ? i : 0 });
    }
  }
  t.diagnostic(`en minut: ${byten} byten, tätast ${(kortast / 60).toFixed(2)} s, täckt i högst ${(langst / 60).toFixed(2)} s`);
  assert.ok(gomda > 0 && byten > 0, "de trängdes");
  assert.ok(langst <= 66, `täckt i ${langst} bilder`);
  assert.ok(kortast >= 27, `bytte efter ${kortast} bilder`);
});
