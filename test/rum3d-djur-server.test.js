// Djuren i 3D-rummet när servern har något annat än det som visas (#1018), till exempel från en annan flik.
// Kör: node --test test/rum3d-djur-server.test.js
import "./helpers/gard-pa.js"; // gården påslagen: skörden matar djuren. Gömd gård: gard-djur.test.js (#1027)
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg;
before(async () => { rigg = await skapaSidRigg(); });
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const PLATS = { x: 0, z: 0 };
const elev = (djur, o) => ({ ownedItems: ["soffa"], ownedCounts: {}, appleCount: 0, floorApples: [], room: { placements: {}, tre: { v: 1, saker: {}, djur } }, ...o });
const PET = { id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 1, feedCount: 0, pos: { x: 40, y: 80 } };
const HAST = { uid: "animal_horse#1", id: "animal_horse", name: "Pärlan", trivsel: 80 };
const gard = (o) => ({ gardenTier: 1, barnLevel: 1, animals: [HAST], inventoryHarvest: { crop_carrot: 2 }, placedAnimals: [], ...o });
const panel = (s) => s.rot.querySelector(".rum3d-djur");
const besked = (s) => s.rot.querySelector(".rum3d-besked").textContent;
/** Panelen är öppen, och sedan ändras det som servern har utan att sidan får veta det. */
async function oppnaOchAndra(sd, andring) {
  const s = await rigg.oppna(sd);
  await s.tangent("ArrowRight");
  await s.knapp("Sköt om");
  rigg.data.satt("elev1", { ...s.sd(), ...andring });
  return s;
}
async function klar(villkor) {
  for (let i = 0; i < 200 && !villkor(); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(villkor(), "det hände aldrig");
  await rigg.vanta();
}

test("Mysterymaten är slut på servern: eleven får veta det, och knappen försvinner", async () => {
  const s = await oppnaOchAndra(elev({ p1: PLATS }, { pets: [{ ...PET}], appleCount: 1 }), { appleCount: 0 });
  await s.knapp("Mysterymat (1)");
  await klar(() => /ingen Mysterymat kvar/.test(besked(s)));
  await klar(() => !panel(s).textContent.includes("Mysterymat (1)"));
  assert.match(panel(s).textContent, /Du har ingen Mysterymat/);
});

test("maten på golvet är redan borta: eleven får veta det, och den försvinner ur rummet", async () => {
  const s = await oppnaOchAndra(elev({ p1: PLATS }, { pets: [{ ...PET, stage: 3, feedCount: 25 }], floorApples: [{ id: "a1", x: 50, y: 80 }] }), { floorApples: [] });
  await s.knapp("Plocka upp maten (1)");
  await klar(() => /redan borta/.test(besked(s)));
  await klar(() => !panel(s).textContent.includes("Plocka upp maten"));
  assert.equal(s.sd().appleCount, 0);
});

test("skörden, gåvan och namnet: efter ett nej visar panelen det som servern har", async () => {
  const s = await oppnaOchAndra(elev({ "animal_horse#1": PLATS }, { farm: gard() }), { farm: gard({ inventoryHarvest: {} }) });
  await s.knapp("Morot (2)");
  await klar(() => !panel(s).textContent.includes("Morot (2)"));
  assert.match(panel(s).textContent, /Förrådet är tomt/);
  await s.stang();
  const g = await oppnaOchAndra(elev({ "animal_horse#1": PLATS }, { farm: gard() }), { farm: gard({ animals: [{ ...HAST, lastGiftAt: Date.now() }] }) });
  await g.knapp("Hämta dagens gåva");
  await klar(() => !panel(g).textContent.includes("Hämta dagens gåva"));
  assert.match(besked(g), /gick inte att hämta/);
  await g.stang();
  const n = await oppnaOchAndra(elev({ "animal_horse#1": PLATS }, { farm: gard() }), { farm: gard({ animals: [] }) });
  await n.knapp("Byt namn");
  const form = panel(n).querySelector("form");
  form.querySelector("input").value = "Stjärna";
  form.dispatchEvent(new rigg.Handelse("submit"));
  await klar(() => !n.objekt("djur:animal_horse~1"));
  assert.ok(panel(n).hidden, "djuret finns inte längre");
});

test("dagens gåva: sidomenyn ritas om, så att mynten syns direkt", async () => {
  const s = await oppnaOchAndra(elev({ "animal_horse#1": PLATS }, { farm: gard() }), {});
  const { body } = rigg.rig.doc;
  body.classList.toggle("med-sidomeny", true); // testets sida har ingen meny, så renderTopbar tar bort klassen
  await s.knapp("Hämta dagens gåva");
  await klar(() => !body.classList.contains("med-sidomeny"));
});
