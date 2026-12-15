// ============================================================================
// Köket E (#926): tre mindre, billigare rum – rumsstorleken som data.
//   • katalogen: Litet rum/Kammare/Pentry är rums-uppgraderingar (litet: true),
//     billigare än rum-2, och räknas av roomUpgradeCount/getRoomCount
//   • storleken härleds ur köpordningen i ownedItems (getRoomSize, getRooms) –
//     gamla elever (bara rum-2..rum-4) får bara "normal"
//   • ramen (rum-promenad-golv.js): normal ram ger exakt samma matte som förr,
//     liten ram håller drag, promenad, startplatser och bänkraden inne
//   • ritningen: normal ram = samma HTML som förr; litet rum får husväggen
//     och CSS-klamrade saker/fönster
// Körs med: node --test test/sma-rum.test.js
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { getItem, ROOM_UPGRADE_IDS, roomUpgradeCount, isRoomUpgrade, isHouseItem } from "../src/shop-items.js";
import {
  RAM_NORMAL, RAM_LITET, rumRam, arSmalRam, iRamen, ramLeft, dragPos, petWalkZone, nastaPlats, snappaRad, rumSakHtml,
} from "../src/rum-promenad-golv.js";
import { FLOOR_TOP, roomBackdropHtml, windowItemHtml } from "../src/art-room.js";

installeraFirebaseStubbe();
const dataRoom = await import("../src/data-room.js");
const { getRoomCount, getRooms, getRoomSize, roomUpgradeOrder, roomUpgradeLabel } = dataRoom;

const SMA = ["rum-litet-1", "rum-litet-2", "rum-litet-3"];

test("katalogen: tre små rum, billigare än rum-2, roomUpgrade + litet, kategori hus", () => {
  const priser = SMA.map((id) => getItem(id)?.price);
  assert.deepEqual(priser, [100, 150, 200]);
  assert.deepEqual(SMA.map((id) => getItem(id).name), ["Litet rum", "Kammare", "Pentry"]);
  for (const id of SMA) {
    const it = getItem(id);
    assert.equal(it.roomUpgrade, true, id);
    assert.equal(it.litet, true, id);
    assert.equal(it.category, "hus", id);
    assert.ok(isRoomUpgrade(id) && isHouseItem(id), id);
    assert.ok(it.price < getItem("rum-2").price, `${id} billigare än rum-2`);
    assert.ok(ROOM_UPGRADE_IDS.includes(id), id);
  }
  // De gamla id:na finns kvar oförändrade (sparade i Firestore).
  assert.deepEqual(ROOM_UPGRADE_IDS.slice(0, 3), ["rum-2", "rum-3", "rum-4"]);
  for (const id of ["rum-2", "rum-3", "rum-4"]) assert.ok(!getItem(id).litet, id);
});

test("roomUpgradeCount/getRoomCount räknar en blandning av stora och små rum", () => {
  assert.equal(roomUpgradeCount(undefined), 0);
  assert.equal(getRoomCount({}), 1);
  assert.equal(getRoomCount({ ownedItems: ["soffa"] }), 1);
  assert.equal(getRoomCount({ ownedItems: ["rum-2", "rum-3", "rum-4"] }), 4);
  assert.equal(getRoomCount({ ownedItems: ["rum-litet-2"] }), 2);
  assert.equal(getRoomCount({ ownedItems: ["rum-litet-1", "soffa", "rum-2", "rum-litet-3"] }), 4);
  const alla = [...ROOM_UPGRADE_IDS, "soffa", "rum-2"]; // dubblett räknas en gång
  assert.equal(roomUpgradeCount(alla), 6);
  assert.equal(getRoomCount({ ownedItems: alla }), 7);
});

test("storleken följer köpordningen; gamla elever får bara normala rum", () => {
  const gammal = { ownedItems: ["soffa", "rum-2", "rum-3"], extraRooms: { 0: { placements: { soffa: { x: 10, y: 80 } } } } };
  assert.deepEqual(getRooms(gammal).map((r) => r.storlek), ["normal", "normal", "normal"]);
  assert.deepEqual(getRooms(gammal)[1].placements, { soffa: { x: 10, y: 80 } });
  assert.deepEqual(getRooms({}).map((r) => r.storlek), ["normal"]);

  // Köpt: Kammare, sedan Extra rum, sedan Litet rum → rum 2 litet, rum 3 normalt, rum 4 litet.
  const blandat = { ownedItems: ["matta", "rum-litet-2", "rum-2", "lampa", "rum-litet-1"] };
  assert.deepEqual(roomUpgradeOrder(blandat.ownedItems), ["rum-litet-2", "rum-2", "rum-litet-1"]);
  assert.deepEqual(getRooms(blandat).map((r) => r.storlek), ["normal", "litet", "normal", "litet"]);
  assert.equal(getRoomSize(blandat, 0), "normal");
  assert.equal(getRoomSize(blandat, 1), "litet");
  assert.equal(getRoomSize(blandat, 2), "normal");
  assert.equal(getRoomSize(blandat, 9), "normal"); // okänt rum = normalt
  assert.equal(getRoomSize(null, 1), "normal");
  // Ett nytt köp lägger till ett rum SIST – de befintliga rummen byter aldrig storlek/index.
  const efter = { ownedItems: [...blandat.ownedItems, "rum-3"] };
  assert.deepEqual(getRooms(efter).map((r) => r.storlek), ["normal", "litet", "normal", "litet", "normal"]);
});

test("butikskortets rad visar upplåsningsordningen", () => {
  const owned = ["rum-litet-2", "rum-2"];
  assert.equal(roomUpgradeLabel(owned, "rum-litet-2"), "Ditt rum 2 · litet rum");
  assert.equal(roomUpgradeLabel(owned, "rum-2"), "Ditt rum 3");
  assert.equal(roomUpgradeLabel(owned, "rum-3"), "Blir rum 4");
  assert.equal(roomUpgradeLabel(owned, "rum-litet-1"), "Blir rum 4 · litet rum");
  assert.equal(roomUpgradeLabel([], "rum-litet-3"), "Blir rum 2 · litet rum");
});

test("ramen: litet rum = mittenhalvan (halva golvytan), normal = hela scenen", () => {
  assert.deepEqual({ ...rumRam("litet") }, { ...RAM_LITET });
  assert.equal(rumRam("normal"), RAM_NORMAL);
  assert.equal(rumRam(undefined), RAM_NORMAL);
  assert.equal(RAM_LITET.r - RAM_LITET.l, 50);
  assert.ok(arSmalRam(RAM_LITET) && !arSmalRam(RAM_NORMAL) && !arSmalRam(null));
  assert.equal(iRamen(0, RAM_LITET), 25);
  assert.equal(iRamen(100, RAM_LITET), 75);
  for (const x of [0, 15, 50, 85, 100]) assert.equal(iRamen(x), x);
});

test("normal ram ger exakt samma matte som före #926", () => {
  for (const halfW of [2, 5, 9]) {
    for (const halfH of [3, 8, 12]) {
      // Formlerna före #926 (petWalkZone/dragPos utan ram).
      assert.deepEqual(petWalkZone(halfW, halfH), {
        minX: Math.max(3, halfW), maxX: Math.min(97, 100 - halfW),
        minY: Math.max(halfH, FLOOR_TOP + 4 - halfH), maxY: 100 - halfH,
      });
      for (const px of [-10, 1, 50, 99, 130]) {
        const p = dragPos({ px, py: 70, halfW, halfH, zon: "golv" });
        assert.equal(p.x, Math.min(100 - halfW, Math.max(halfW, px)));
      }
    }
  }
  const SPREAD = [50, 30, 70, 20, 80, 40, 60, 15, 85];
  const pl = {};
  for (let i = 0; i < SPREAD.length; i++) {
    const p = nastaPlats(pl, true, () => true);
    assert.equal(p.x, SPREAD[i]);
    pl["s" + i] = p;
  }
  assert.equal(ramLeft(42.5, 6), "42.5%");
  assert.equal(ramLeft(42.5, 6, RAM_NORMAL), "42.5%");
});

test("liten ram: drag, promenad, startplatser och bänkraden stannar innanför", () => {
  const ram = RAM_LITET;
  for (const halfW of [2, 5, 9]) {
    for (const px of [-10, 0, 10, 24, 50, 76, 90, 130]) {
      for (const zon of ["golv", "vagg", "fonster"]) {
        const p = dragPos({ px, py: 80, halfW, halfH: 6, zon, ram });
        assert.ok(p.x - halfW >= ram.l - 1e-9 && p.x + halfW <= ram.r + 1e-9, `${zon} px=${px} halfW=${halfW} → ${p.x}`);
      }
    }
    const z = petWalkZone(halfW, 6, ram);
    assert.ok(z.minX - halfW >= ram.l && z.maxX + halfW <= ram.r, `promenadzon halfW=${halfW}`);
    assert.ok(z.minX >= ram.l + 3 && z.maxX <= ram.r - 3);
    assert.ok(z.minX < z.maxX, "zonen är inte tom");
  }
  // Startplatserna för nya saker (golv och vägg, flera varv) ligger i ramen.
  for (const golv of [true, false]) {
    const pl = {};
    for (let i = 0; i < 30; i++) {
      const p = nastaPlats(pl, golv, () => golv, ram);
      assert.ok(p.x > ram.l && p.x < ram.r, `startplats ${p.x}`);
      pl["k" + i] = p;
    }
  }
  // Bänkraden snäpper inte ut genom husväggen: en granne vid väggen har ingen plats åt vänster.
  const granne = { x: 30, y: 80, halfW: 5, halfH: 5 };
  const snapp = snappaRad({ x: 20.5, y: 80 }, { halfW: 5, halfH: 5, ram }, [granne]);
  assert.deepEqual(snapp, { x: 20.5, y: 80 }, "ingen snäpp utanför ramen");
  const hoger = snappaRad({ x: 40.5, y: 80 }, { halfW: 5, halfH: 5, ram }, [granne]);
  assert.deepEqual(hoger, { x: 40, y: 80 }, "snäpp inne i ramen fungerar");
});

test("ritningen: normal ram = samma HTML som förr, litet rum klampar i CSS och ritar husväggen", () => {
  // Normal: ingen husvägg, sakens left är bara x %.
  assert.equal(roomBackdropHtml(), roomBackdropHtml(RAM_NORMAL));
  assert.doesNotMatch(roomBackdropHtml(), /rum-sidovagg/);
  const vanlig = rumSakHtml({ key: "soffa", x: 12, y: 80, titel: "Soffa", art: "x", w: 8, h: 4 });
  assert.match(vanlig, /style="left:12%;top:80%"/);
  assert.equal(vanlig, rumSakHtml({ key: "soffa", x: 12, y: 80, titel: "Soffa", art: "x", w: 8, h: 4, ram: RAM_NORMAL }));
  assert.match(windowItemHtml({ x: 50, y: 49.6 }), /style="left:50%;top:49.6%"/);

  // Litet rum: husväggen på båda sidor (25 % vardera) + clamp för hela saken.
  const bg = roomBackdropHtml(RAM_LITET);
  assert.match(bg, /class="rum-sidovagg v" style="width:25%"/);
  assert.match(bg, /class="rum-sidovagg h" style="width:25%"/);
  const liten = rumSakHtml({ key: "soffa", x: 12, y: 80, titel: "Soffa", art: "x", w: 8, h: 4, ram: RAM_LITET });
  assert.match(liten, /left:clamp\(25% \+ 4 \* min\([^;]*\), 12%, 75% - 4 \* min\([^;]*\)\);top:80%/);
  assert.match(windowItemHtml({ x: 10, y: 49.6, ram: RAM_LITET }), /left:clamp\(25% \+ clamp\(48px, 9%, 75px\), 10%, 75% - clamp\(48px, 9%, 75px\)\)/);
  assert.equal(ramLeft(30, 6, RAM_LITET, "1rem"), "clamp(25% + 3 * 1rem, 30%, 75% - 3 * 1rem)");
});

test("fönstrets CSS-bredd i litet rum matchar FONSTER_HALV i art-room.js", () => {
  const css = readFileSync(new URL("../src/styles/55-sma-rum.css", import.meta.url), "utf8");
  assert.match(css, /\.room-stage\.rum-litet \.room-window-item \{\s*width: clamp\(96px, 18%, 150px\);/);
  const art = readFileSync(new URL("../src/art-room.js", import.meta.url), "utf8");
  assert.match(art, /const FONSTER_HALV = "clamp\(48px, 9%, 75px\)"/);
});

test("alla rummets sidled-klamrar tar ramen (varld-rum, vaxlare, mat, fönster, drake, kamratbesök)", () => {
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  const rum = src("varld-rum.js");
  assert.match(rum, /roomBackdropHtml\(ram\(\)\)/);
  assert.match(rum, /zoneFor: \(st\) => petWalkZone\(st\.halfW, st\.halfH, ram\(\)\)/);
  assert.match(rum, /isFloorItem\(itemIdFromKey\(k\)\), ram\(\)\)/);
  assert.match(rum, /kopplaRumDrag\(stage, \{\s*ram,/);
  assert.match(rum, /getRam: ram/);
  assert.match(src("varld-rum-mat.js"), /x < ram\.l \|\| x > ram\.r/);
  assert.match(src("varld-rum-vaxlare.js"), /drag\.ram\.l \+ drag\.halfW, drag\.ram\.r - drag\.halfW/);
  assert.match(src("varld-rum-fonster.js"), /clamp\(saved\.x, ram\.l \+ 3, ram\.r - 3\)/);
  assert.match(src("brakresan/rum-drake.js"), /var\(--rum-l, 0%\) \+ .*var\(--rum-r, 100%\) -/);
  const kamrat = src("pages-klasskamrat.js");
  assert.match(kamrat, /roomBackdropHtml\(ram\)/);
  assert.match(kamrat, /ramLeft\(pos\.x, size\.w, ram, "1rem"\)/);
});

test("litet rum: rumslistan ligger över dörrarna och tomt-texten på det smala golvet (#926 F1/F3)", () => {
  const css = readFileSync(new URL("../src/styles/55-sma-rum.css", import.meta.url), "utf8");
  assert.match(css, /\.room-stage\.rum-litet \.rum-lista \{\s*z-index: calc\(var\(--z-scen-objekt\) \+ 1\);/);
  const tom = css.match(/\.room-stage\.rum-litet \.room-empty \{([^}]*)\}/)?.[1] || "";
  assert.match(tom, /top: 80%/);
  const bredd = Number(tom.match(/width: (\d+)%/)?.[1]);
  assert.ok(bredd > 0 && bredd <= RAM_LITET.r - RAM_LITET.l, `tomt-texten (${bredd} %) ryms i ramen`);
  // Bara små rum påverkas – inga regler på .rum-lista/.room-empty utan .rum-litet.
  assert.doesNotMatch(css.replace(/\.room-stage\.rum-litet \.(rum-lista|room-empty)/g, ""), /\.(rum-lista|room-empty)\b/);
});
