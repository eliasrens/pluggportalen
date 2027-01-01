// Laggårdens Verktyg flyttar bondgårdsdjuren mellan rummen, hagen och ladan (varld-gard-djurplats.js, #359/#1021).
// Kör: node --test test/gard-djurplats.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, mountDjurplats;
before(async () => {
  rigg = await skapaSidRigg();
  ({ mountDjurplats } = await import("../src/varld-gard-djurplats.js"));
  await rigg.data.loggaIn("elev1");
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const ko = (n, namn = null) => ({ uid: `animal_cow#${n}`, id: "animal_cow", name: namn, pos: null, trivsel: 80 });
const elev = () => ({
  ownedItems: ["rum-2"], room: { placements: { soffa: { x: 30, y: 70 } } },
  roomAnimals: [{ uid: "hund#1", id: "hund", pos: { x: 1, y: 2 }, name: null }],
  farm: {
    barnLevel: 1, animals: [ko(1, "Rosa"), ko(2), ko(3), ko(4)],
    placedAnimals: [{ petId: "animal_cow#2", location: "barn" }, { petId: "animal_cow#3", location: "room:1" }, { petId: "animal_cow#4", location: "room:5" }],
  },
});
const montera = async () => {
  const sd = elev();
  await rigg.data.satt("elev1", structuredClone(sd));
  return mountDjurplats({ sd });
};
const platser = (ctl) => ctl.listFarmDjur().map((d) => [d.name, d.location, d.room]);

test("listan: bara bondgårdsdjuren, med namn, bild och rum; ett rum som huset saknar blir rum 1", async () => {
  const ctl = await montera();
  assert.deepEqual(platser(ctl), [["Rosa", "room", 0], ["Ko", "barn", null], ["Ko", "room:1", 1], ["Ko", "room:5", 0]]);
  assert.ok(ctl.listFarmDjur().every((d) => d.artHtml));
  assert.equal(ctl.farmBarnCap(), 2);
});

test("flytten syns direkt i listan och sparas; bara platserna skrivs", async () => {
  const ctl = await montera(), fore = rigg.data.las("elev1");
  await ctl.placeraFarmDjur("animal_cow#1", "paddock");
  assert.deepEqual(platser(ctl)[0], ["Rosa", "paddock", null]);
  const efter = rigg.data.las("elev1");
  assert.equal(efter.farm.placedAnimals.find((p) => p.petId === "animal_cow#1").location, "paddock");
  assert.deepEqual(efter.farm.animals.map((a) => a.uid), fore.farm.animals.map((a) => a.uid));
  assert.deepEqual([efter.room, efter.roomAnimals], [fore.room, fore.roomAnimals]);
});

test("full lada och okänt djur: inget ändras", async () => {
  const ctl = await montera();
  await ctl.placeraFarmDjur("animal_cow#1", "barn");
  const fore = JSON.stringify(rigg.data.las("elev1"));
  assert.equal(ctl.placeraFarmDjur("animal_cow#3", "barn"), false);
  assert.equal(ctl.placeraFarmDjur("hund#1", "paddock"), false);
  assert.ok(ctl.placeraFarmDjur("animal_cow#2", "barn"), "den som redan bor i ladan får stå kvar");
  await rigg.vanta();
  assert.deepEqual(platser(ctl)[2], ["Ko", "room:1", 1]);
  assert.equal(JSON.stringify(rigg.data.las("elev1")), fore);
});
