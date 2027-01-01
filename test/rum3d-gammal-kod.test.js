// ============================================================================
// Rummet i 3D (#1009): vägen tillbaka. Koden från före 3D-rummet (BAS) körs mot samma
// elev: den läser samma 2D-rum som innan, och en gammal flik raderar inte `tre`.
// Kör: node --test test/rum3d-gammal-kod.test.js
// Hoppas över om BAS inte finns i kopian av repot (grund git-hämtning).
// ============================================================================

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { skapaRumRigg } from "./helpers/rum3d-rigg.js";
import { slumpadElev, utan3d } from "./helpers/rum3d-elev.js";

const BAS = "a54c5ea675b170f00bb31c712fbeffa7e97b0c1f"; // sista committen före 3D-rummet
const ROT = fileURLToPath(new URL("..", import.meta.url));
let mapp = null;
try {
  const tar = execFileSync("git", ["archive", BAS, "src"], { cwd: ROT, maxBuffer: 1 << 29, stdio: ["ignore", "pipe", "ignore"] });
  mapp = mkdtempSync(join(tmpdir(), "rum3d-bas-"));
  execFileSync("tar", ["-x", "-C", mapp], { input: tar });
} catch { /* BAS saknas */ }
const skip = mapp ? false : "koden före 3D-rummet finns inte i den här kopian";
const gammal = (fil) => import(pathToFileURL(join(mapp, "src", fil)).href);
const G = (x, z, r = 0) => ({ x, z, r });

let rigg, ny, G2D;
before(async () => {
  if (skip) return;
  rigg = await skapaRumRigg();
  ny = { ...(await import("../src/rum3d/rum-andra.js")), ...(await import("../src/rum3d/rum-lada.js")), ...(await import("../src/rum3d/rum-spara.js")) };
  await (await import("../src/art-items.js")).loadCollectionArt();
  await (await gammal("art-items.js")).loadCollectionArt();
  G2D = { ...(await gammal("data.js")), rum: await gammal("data-room.js"), djur: await gammal("data-animals.js"), pet: await gammal("data-pet.js"), farm: await gammal("data-farm.js"), drake: await gammal("brakresan/rum-drake.js") };
  await rigg.loggaIn("alva");
});
after(() => mapp && rmSync(mapp, { recursive: true, force: true }));

/** Fyll 3D-rummen med det första ur lådan. */
async function mobleraI3d(sd) {
  const s = ny.rumSparning({ sd });
  for (const { id } of ny.ladan(sd).flikar.flatMap((f) => f.saker).slice(0, 15)) s.andra(ny.stallUt, { id, rum: 0, plats: G(0, 0) });
  for (const d of ny.ladan(sd).djur.slice(0, 5)) s.andra(ny.djurUt, { id: d.id, rum: 0, plats: G(1, 1) });
  await s.stang();
}

/** Allt 2D-rummet ritas ur, läst med den gamla koden. */
async function gammaltRum() {
  G2D.clearStudentDataCache();
  const sd = await G2D.getStudentData("alva");
  return structuredClone({
    rum: G2D.rum.getRooms(sd), storlek: G2D.rum.getRoomCount(sd), djur: G2D.djur.animalsFromData(sd).filter((d) => d.id !== "dinosaurie"),
    husdjur: await G2D.pet.getPets("alva"), farm: await G2D.farm.getFarm("alva"), drake: G2D.drake.harHusdrake(sd) && sd.brakdrake, tugg: sd.matTugg, agt: [sd.ownedItems, sd.ownedCounts],
  });
}

test("den gamla koden läser samma rum före och efter att 3D-rummet har använts", { skip }, async () => {
  for (let fro = 1; fro <= 60; fro++) {
    const sd = slumpadElev(fro);
    await rigg.satt("alva", sd);
    const fore = await gammaltRum();
    await mobleraI3d(sd);
    assert.ok(!ny.ladan(sd).flikar.length || rigg.las("alva").room.tre, `frö ${fro}: 3D-rummet är sparat`);
    assert.deepEqual(await gammaltRum(), fore, `frö ${fro}`);
  }
});

test("en gammal flik som sparar allt den kan i rummet raderar inte tre", { skip }, async () => {
  const sd = { ...slumpadElev(5), ownedItems: ["soffa", "lampa", "mat-tarta", "hund", "rum-2"], ownedCounts: {}, matTugg: { "mat-tarta": 3 } };
  await rigg.satt("alva", sd);
  G2D.clearStudentDataCache();
  await G2D.getStudentData("alva"); // den gamla fliken läste eleven innan 3D-rummet fanns
  await mobleraI3d(sd);
  const s = ny.rumSparning({ sd: rigg.las("alva") });
  s.andra(ny.valjGolv, { rum: 1, golv: "rutigt" });
  await s.stang();
  const tre = (d) => [d.room.tre, d.extraRooms[0].tre];
  const fore = structuredClone(tre(rigg.las("alva")));
  assert.ok(Object.keys(fore[0].saker).length === 3 && fore[1].golv === "rutigt");

  const nytt = { placements: { soffa: { x: 1, y: 1 } }, paletteId: "persika", window: { x: 1, y: 1, removed: true }, doors: { next: { x: 2, y: 2 } } };
  await G2D.rum.saveRoom(nytt);
  for (const rum of [0, 1]) for (const [falt, varde] of Object.entries(nytt)) await G2D.rum.saveRoomAt(rum, { [falt]: varde });
  await G2D.rum.sparaMatTugga("mat-tarta", 4, { rum: 0, placements: {} });
  await G2D.rum.saveGarden({ placements: {} });
  await G2D.rum.setHusLast(true);
  await G2D.rum.saveHusSkal("stuga");
  await G2D.rum.saveAvatarItems([]);
  await G2D.rum.setAvatar("fox");
  await G2D.djur.saveAnimalPositions({ hund: { x: 5, y: 70 } });
  await G2D.pet.hatchReadyPets();
  await G2D.farm.setAnimalPlacement("hund", "room:1");
  await G2D.addCoins(5);
  const efter = rigg.las("alva");
  assert.deepEqual(tre(efter), fore);
  assert.deepEqual([efter.room.placements, efter.room.paletteId, efter.coins], [{}, "persika", sd.coins + 5], "den gamla fliken sparade på riktigt");
  assert.notDeepEqual(utan3d(efter), utan3d(sd));
});
