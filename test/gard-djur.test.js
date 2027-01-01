// Hästen, kon och grisen sköts helt i 3D-rummet när gården är gömd (#1027). Med gården påslagen: rum3d-djur-klack, -server och -hela.
// Kör: node --test test/gard-djur.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/gard-lage.js";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, gard;
before(async () => {
  rigg = await skapaSidRigg();
  gard = await import("../src/data-farm.js");
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const DYGN = 86400000, PLATS = { x: 0, z: 0 };
const HIT = /(?<!träd)gården|laggård|hagen|\bladan\b|odla|odling|skörd/i;
const djur = (art, o = {}) => ({ uid: `${art}#1`, id: art, name: null, pos: { x: 30, y: 60 }, trivsel: 50, lastFedAt: null, lastGiftAt: null, ...o });
const farm = (o = {}) => ({
  barnLevel: 2, barnSkin: "lada-bla", gardenTier: 2,
  gardenSlots: [{ slotIndex: 0, cropId: "crop_carrot", growthStage: 1, plantedAt: 5 }, { slotIndex: 1, cropId: "crop_berries", growthStage: 3, plantedAt: 6 }],
  inventoryHarvest: {},
  placedAnimals: [{ petId: "animal_horse#1", location: "paddock" }, { petId: "animal_cow#1", location: "barn" }, { petId: "animal_pig#1", location: "paddock" }],
  animals: [djur("animal_horse"), djur("animal_cow"), djur("animal_pig")], ...o,
});
const GARDEN = { placements: { trad: { x: 18, y: 62, scen: "gard" } } };
const elev = (ute = {}, o = {}) => ({
  ownedItems: ["soffa", "trad"], ownedCounts: {}, coins: 10, xp: 0, appleCount: 0, floorApples: [], pets: [], roomAnimals: [], garden: structuredClone(GARDEN),
  farm: farm(), room: { placements: {}, tre: { v: 1, saker: {}, djur: ute } }, ...o,
});
const panel = (s) => s.rot.querySelector(".rum3d-djur");
const besked = (s) => s.rot.querySelector(".rum3d-besked").textContent;
async function klar(villkor, vad) {
  for (let i = 0; i < 300 && !villkor(); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(villkor(), `det hände aldrig: ${vad}`);
  await rigg.vanta();
}
const ledig = (s) => klar(() => panel(s).querySelectorAll("button").every((b) => !b.disabled), "upplåsningen");
async function skotForsta(s) {
  await s.tangent("ArrowRight");
  await s.knapp("Sköt om");
}
/** Varje enskilt värde som skiljer, som "animals.0.trivsel". */
function skillnad(a, b, vag = "") {
  if (a && b && typeof a === "object" && typeof b === "object") {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => skillnad(a[k], b[k], vag ? `${vag}.${k}` : k));
  }
  return Object.is(a, b) ? [] : [vag];
}

test("en hel runda utan skörd: ut ur lådan, mata, döp, gåva och ladda om. Bara djurets egna fält ändras", async () => {
  const fore = elev();
  let s = await rigg.oppna(structuredClone(fore));
  await s.knapp("Djur", s.rot.querySelector(".rum3d-flikar"));
  const lada = () => s.rot.querySelector(".rum3d-lada").querySelectorAll("button").filter((b) => b.dataset.sak?.startsWith("djur:animal"));
  assert.equal(lada().length, 3, "djuren i hagen och ladan ligger i lådan");
  for (const [i, [art, namn]] of [["animal_horse", "Pärlan"], ["animal_cow", "Rosa"], ["animal_pig", "Knorr"]].entries()) {
    lada().find((k) => k.dataset.sak.includes(art)).dispatchEvent(new rigg.Handelse("click", { detail: 1 }));
    await rigg.vanta();
    await s.knapp("Sköt om");
    assert.match(panel(s).textContent, /Trivsel 50 av 100.*älskar hö 🌾.*Mata .* med hö 🌾/s);
    assert.doesNotMatch(panel(s).textContent, HIT);
    await s.knapp("Hö");
    await klar(() => /mumsar hö 🌾 \+25 trivsel/.test(besked(s)), `höet till ${art}`);
    assert.match(panel(s).textContent, /Trivsel 75 av 100/);
    await ledig(s);
    await s.knapp("Hö");
    await klar(() => /magen är nöjd/.test(besked(s)), "bara hjärtan andra gången");
    await ledig(s);
    const form = panel(s).querySelector("form");
    form.querySelector("input").value = namn;
    form.dispatchEvent(new rigg.Handelse("submit"));
    await klar(() => s.sd().farm.animals[i].name === namn, namn);
    await ledig(s);
    await s.knapp("Hämta dagens gåva (+8 mynt)");
    await klar(() => s.sd().coins === 10 + 8 * (i + 1), "gåvan");
    await ledig(s);
    assert.match(panel(s).textContent, /Dagens gåva är hämtad/);
  }
  await s.stang();
  s = await rigg.oppna(s.sd());
  for (const art of ["animal_horse", "animal_cow", "animal_pig"]) assert.ok(s.objekt(`djur:${art}#1`) || s.objekt(`djur:${art}~1`), `${art} står kvar`);
  await s.stang();
  const efter = s.sd();
  assert.deepEqual(skillnad(fore.farm, efter.farm).sort(),
    [0, 1, 2].flatMap((i) => ["lastFedAt", "lastGiftAt", "name", "trivsel"].map((f) => `animals.${i}.${f}`)));
  assert.deepEqual(efter.garden, fore.garden);
  assert.deepEqual(efter.farm.animals.map((a) => a.trivsel), [75, 75, 75]);
});

test("höet gör samma sak som dagens rätta matning, men tar inget ur skörden", async () => {
  for (const [art, groda] of [["animal_horse", "crop_carrot"], ["animal_cow", "crop_clover"], ["animal_pig", "crop_clover"]]) {
    for (const o of [{}, { trivsel: 90 }, { trivsel: 80, lastFedAt: Date.now() - 3 * DYGN - 1000 }, { trivsel: 70, lastFedAt: Date.now() }, { trivsel: 10, lastFedAt: Date.now() - 30 * DYGN }]) {
      const sd = elev({}, { farm: farm({ animals: [djur(art, o)], inventoryHarvest: { crop_carrot: 2, crop_clover: 2 } }) });
      const utfall = {};
      for (const [uid, mata] of [["ho", () => gard.feedFarmAnimalHay(`${art}#1`, "ho")], ["skord", () => gard.feedFarmAnimal(`${art}#1`, groda, "skord")]]) {
        await rigg.data.satt(uid, structuredClone(sd));
        const { ok, gavTrivsel } = await mata(), { farm: f } = rigg.data.las(uid);
        assert.ok(f.animals[0].lastFedAt >= Date.now() - 5000);
        utfall[uid] = [ok, gavTrivsel, f.animals[0].trivsel];
        assert.deepEqual(f.inventoryHarvest, uid === "ho" ? sd.farm.inventoryHarvest : { ...sd.farm.inventoryHarvest, [groda]: 1 });
        assert.deepEqual(skillnad({ ...sd.farm, inventoryHarvest: 0 }, { ...f, inventoryHarvest: 0 }).filter((v) => !["animals.0.trivsel", "animals.0.lastFedAt"].includes(v)), []);
      }
      assert.deepEqual(utfall.ho, utfall.skord, `${art} ${JSON.stringify(o)}`);
    }
  }
  assert.equal((await gard.feedFarmAnimalHay("finns-inte", "ho")).ok, false);
});

test("har eleven skörd bjuds hästen ändå på hö, och skörden ligger kvar", async () => {
  const s = await rigg.oppna(elev({ "animal_horse#1": PLATS }, { farm: farm({ inventoryHarvest: { crop_carrot: 3 } }) }));
  await skotForsta(s);
  assert.doesNotMatch(panel(s).textContent, /Morot/);
  await s.knapp("Hö");
  await klar(() => /\+25 trivsel/.test(besked(s)), "höet");
  assert.deepEqual(s.sd().farm.inventoryHarvest, { crop_carrot: 3 });
});

test("dagens gåva: högst en gång per dag och djur, också när djurets eget datum är borta", async () => {
  const sd = elev({ "animal_horse#1": PLATS }, { farm: farm({ animals: [djur("animal_horse", { trivsel: 90 })] }) });
  let s = await rigg.oppna(sd, { uid: "elev2" }); // elev1 har redan hämtat i dag
  await skotForsta(s);
  await s.knapp("Hämta dagens gåva");
  await klar(() => s.sd().coins === 18, "gåvan");
  await s.stang();
  const igen = s.sd();
  igen.farm.animals[0].lastGiftAt = null;
  s = await rigg.oppna(igen, { uid: "elev2" });
  await skotForsta(s);
  await s.knapp("Hämta dagens gåva");
  await klar(() => s.sd().farm.animals[0].lastGiftAt, "svaret");
  await ledig(s);
  assert.equal(s.sd().coins, 18, "dagstaket gäller");
});

const PET = { id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 1, feedCount: 0, pos: { x: 40, y: 80 } };
test("ett magiskt bär: ett klick tar ett bär, och ingenting annat i farm", async () => {
  const f = farm({ inventoryHarvest: { crop_berries: 2, crop_carrot: 1 } });
  const s = await rigg.oppna(elev({ p1: PLATS }, { pets: [{ ...PET }], farm: structuredClone(f) }));
  await skotForsta(s);
  await s.knapp("Magiskt bär (2)");
  await klar(() => s.sd().pets[0].feedCount === 1, "bäret");
  assert.deepEqual(skillnad(f, s.sd().farm), ["inventoryHarvest.crop_berries"]);
  assert.equal(s.sd().farm.inventoryHarvest.crop_berries, 1);
});

test("bären är slut på servern: texten föreslår Mysterymat, inte att odla", async () => {
  const f = farm({ inventoryHarvest: { crop_berries: 1 } }), s = await rigg.oppna(elev({ p1: PLATS }, { pets: [{ ...PET }], farm: f }));
  await skotForsta(s);
  rigg.data.satt("elev1", { ...s.sd(), farm: farm() });
  await s.knapp("Magiskt bär (1)");
  await klar(() => /Bären är slut\. Ge Mysterymat i stället! 🍎/.test(besked(s)), "beskedet");
  await ledig(s);
  assert.match(panel(s).textContent, /Mysterymat\. Den finns i shoppen/);
  assert.doesNotMatch(panel(s).textContent, HIT);
});

test("ett vanligt djur bjuds på skörden utan att något dras. Utan skörd finns ingen rad om mat", async () => {
  const hund = { uid: "hund#1", id: "hund", name: "Bamse", pos: { x: 20, y: 80 }, stowed: false };
  for (const inventoryHarvest of [{ crop_carrot: 1 }, {}]) {
    const f = farm({ inventoryHarvest }), s = await rigg.oppna(elev({ "hund#1": PLATS }, { roomAnimals: [hund], farm: structuredClone(f) }));
    await skotForsta(s);
    if (inventoryHarvest.crop_carrot) {
      await s.knapp("Morot (1)");
      await klar(() => /mumsar glatt på morot/.test(besked(s)), "moroten");
    }
    assert.doesNotMatch(panel(s).textContent, HIT);
    assert.match(panel(s).textContent, /Klappa/);
    await s.stang();
    assert.deepEqual(s.sd().farm, f);
  }
});
