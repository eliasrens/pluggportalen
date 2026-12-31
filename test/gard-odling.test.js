// Grödorna och övningarna (#1027): med gömd gård växer inget, och farm och garden är identiska efter en övning.
// Med gården påslagen: gard-odling-pa.test.js. Kör: node --test test/gard-odling.test.js
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { GARD } from "./helpers/gard-lage.js";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";

const slot = (slotIndex, growthStage) => ({ slotIndex, cropId: "crop_carrot", growthStage, plantedAt: 5 });
const ELEV = {
  coins: 0, xp: 0, ownedItems: ["trad"], ownedCounts: { crop_carrot: 1 }, progress: {}, garden: { placements: { trad: { x: 18, y: 62, scen: "gard" } } },
  farm: {
    barnLevel: 1, barnSkin: null, gardenTier: 2, gardenSlots: [slot(0, 0), slot(1, 2), slot(2, 3)], inventoryHarvest: { crop_clover: 2 },
    placedAnimals: [{ petId: "animal_cow#1", location: "barn" }], animals: [{ uid: "animal_cow#1", id: "animal_cow", name: null, pos: null, trivsel: 80, lastFedAt: null, lastGiftAt: null }],
  },
};

let rigg;
before(async () => {
  rigg = await skapaRumRigg();
  await import("../src/data.js"); // lyssnar på inloggningen
  await rigg.loggaIn("alva");
});

test("tre klarade övningar", async () => {
  await rigg.satt("alva", structuredClone(ELEV));
  const { awardExercise } = await import("../src/game-shared.js");
  for (const mode of ["quiz", "memory", "rakna"]) await awardExercise("omrade", mode, { stars: 3, baseCoins: 10, bestScore: 5 });
  const { farm, garden, progress } = rigg.las("alva");
  assert.ok(Object.keys(progress.omrade ?? {}).length === 3, "övningarna sparades");
  assert.deepEqual(farm.gardenSlots.map((s) => s.growthStage), GARD ? [3, 3, 3] : [0, 2, 3]);
  assert.deepEqual({ ...farm, gardenSlots: 0 }, { ...ELEV.farm, gardenSlots: 0 });
  if (!GARD) assert.deepEqual(farm, ELEV.farm);
  assert.deepEqual(garden, ELEV.garden);
});

test("grödorna växer vidare när gården visas igen", { skip: !GARD }, async () => {
  await rigg.satt("alva", structuredClone(ELEV));
  const { getStudentData, clearStudentDataCache } = await import("../src/data.js");
  clearStudentDataCache();
  await getStudentData("alva");
  const { growCropsFromExercise } = await import("../src/data-farm.js");
  assert.equal(await growCropsFromExercise("alva"), 2);
});
