// ============================================================================
// Klädlådan i 3D-rummet (#1019): panelen "Kläder" under Verktyg är den riktiga mountWearTray, med elevens data i ett
// Firestore i minnet. Att figuren i rummet byts direkt prövas i rum3d-ga.test.js ("nya kläder syns direkt …").
// Kör: node --test test/rum3d-klader.test.js
// ============================================================================
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as vanta } from "node:timers/promises";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";

let rigg, dom, data, mountWearTray;
const elev = () => ({
  avatarId: "fox", ownedItems: ["keps", "krona", "halsduk", "soffa"], avatarItems: ["keps"], ownedCounts: {}, matTugg: {},
  room: { placements: { soffa: { x: 20, y: 70, rot: 1 } }, tre: { v: 1, saker: { soffa: { x: 0, z: 0, r: 0 } } } },
});
before(async () => {
  rigg = await skapaRumRigg();
  dom = await skapaRigg();
  data = await import("../src/data.js");
  ({ mountWearTray } = await import("../src/varld-rum-wear.js"));
});
beforeEach(async () => {
  await rigg.satt("alva", elev());
  await rigg.fs.setDoc(rigg.fs.doc(rigg.fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva"] });
  data.clearStudentDataCache();
  await rigg.loggaIn("alva");
  rigg.lista.length = 0;
});
after(() => dom.stada());

test("på, byte i samma plats och av: figuren får listan direkt, och bara avatarItems skrivs", async () => {
  const lada = document.createElement("div"), burna = [];
  document.body.append(lada);
  mountWearTray({ wearTray: lada, sd: elev(), onEquippedChange: (l) => burna.push(l.join()) });
  const knappar = () => lada.children.map((k) => k.getAttribute("data-wear")).join();
  assert.equal(knappar(), "keps,krona,halsduk", "bara kläder som eleven äger");
  const klick = (id) => lada.children.find((k) => k.getAttribute("data-wear") === id).click();
  for (const [id, vantat] of [["krona", "krona"], ["halsduk", "krona,halsduk"], ["krona", "halsduk"]]) {
    klick(id);
    assert.equal(burna.at(-1), vantat, "innan servern har svarat");
    await vanta(20);
    assert.equal(rigg.las("alva").avatarItems.join(), vantat);
  }
  const { avatarItems, ...resten } = rigg.las("alva"), { avatarItems: _, ...fore } = elev();
  assert.deepEqual(resten, fore, "rummet i 2D och 3D är orört");
  assert.equal(avatarItems.join(), "halsduk");
});

test("byn och klassvyn: klassens lista får de nya kläderna", async () => {
  const byn = () => data.getOwnVillageOverview({ meId: "alva", meNamn: "Alva", classes: [{ id: "4a", studentIds: ["alva"] }] });
  const ilistan = () => rigg.fs.las("classProjections/4a").members.alva.avatarItems.join(); // det klasskamraterna läser
  await byn();
  assert.notEqual(ilistan(), "krona");
  await data.saveAvatarItems(["krona"]);
  await vanta(20);
  assert.equal(ilistan(), "krona");
  assert.equal((await byn())[0].avatarItems.join(), "krona");
});

test("husvärlden: panelen finns på rumsnivån, och bytet går vidare till figuren i 3D", () => {
  const kod = readFileSync(new URL("../src/pages-varld.js", import.meta.url), "utf8");
  assert.match(kod, /class="varld-knapp rum-och-hus"[^>]*data-panel="klader"/);
  const [, fn] = /onEquippedChange\(equipped\) \{\n([\s\S]*?)\n    \},/.exec(kod);
  assert.match(fn, /buret = \[\.\.\.equipped\]/);
  assert.match(fn, /nyaKlader\(\)/);
});
