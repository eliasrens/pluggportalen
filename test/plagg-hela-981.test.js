// ============================================================================
// Tester: teckningar som var avskurna upptill är hela (#981)
//   • tre plagg och tre figurer klipps inte vid sin viewBox, fram, bak och i butiken. Inget annat är ändrat
//   • Kurragömma och Matchdagen har luft runt figuren, så att hattar får plats, och
//     figuren är lika stor, står på samma punkt och har lika många bildpunkter som förut
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { duk } from "./helpers/tre-rig.js";
import { SHOP_ITEMS } from "../src/shop-items.js";
import { WEARABLES, wearableSvg } from "../src/art-wearables.js";
import { itemSvg, loadCollectionArt } from "../src/art-items.js";
import { CHARACTERS, avatarKonstKlar, avatarSvg } from "../src/avatars.js";
import { avatarBakSvg, plaggBakSvg } from "../src/avatar-bak/avatar-bak.js";
import { BILD_BREDD, BILD_HOJD, ritaMarkup, skapaAvatarBilder } from "../src/tre/avatar-bild.js";
import { AVATAR_LUFT, FIGUR_HOJD_M, skapaFigurer } from "../src/live/formats/kurragomma/scen/kg-figur.js";
import { DUK_B, DUK_H, FIGUR_B, FIGUR_H, LUFT, SKALA_B, SKALA_H } from "../src/matchdagen/plan/md-avatar-matt.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const HEL = 'overflow="visible"';
const FIGURER = ["jul-av-ren", "rabbit", "unicorn"];
const PLAGG = ["jul-oronmuffar", "riddarhjalm", "vintermossa"];
let T, rig, forrImage, ritade;
before(async () => { T = await laddaThree(); await Promise.all([avatarKonstKlar(), loadCollectionArt()]); });
beforeEach(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  ritade = [];
  forrImage = globalThis.Image;
  globalThis.Image = class {
    set src(url) { ritade.push(decodeURIComponent(url.slice(url.indexOf(",") + 1))); queueMicrotask(() => this.onload()); }
  };
});
afterEach(() => { globalThis.Image = forrImage; rig.stada(); });

test("teckningarna klipps inte upptill: fram, bak och i butiken", () => {
  for (const id of PLAGG) for (const svg of [wearableSvg(id), plaggBakSvg(id)]) assert.ok(svg.includes(HEL), id);
  for (const id of FIGURER) for (const svg of [avatarSvg(id), avatarBakSvg(id)]) assert.ok(svg.includes(HEL), id);
  assert.ok(itemSvg("jul-av-ren").includes(HEL));
});

test("viewBox är oförändrad (samma plats och storlek), och inget annat plagg eller figur är ändrat", () => {
  assert.deepEqual(PLAGG.map((id) => WEARABLES[id].viewBox), ["0 0 60 32", "0 0 52 50", "0 0 56 42"]);
  for (const id of FIGURER) for (const svg of [avatarSvg(id), avatarBakSvg(id)]) assert.ok(svg.includes('viewBox="0 0 100 120"'), id);
  assert.deepEqual(Object.keys(WEARABLES).filter((id) => wearableSvg(id).includes(HEL)).sort(), PLAGG);
  assert.deepEqual(Object.keys(CHARACTERS).filter((id) => avatarSvg(id).includes(HEL) || avatarBakSvg(id).includes(HEL)).sort(), FIGURER);
  assert.deepEqual(SHOP_ITEMS.filter(({ id }) => (itemSvg(id) || "").includes(HEL)).map(({ id }) => id), ["jul-av-ren"]);
});

test("reservbilden utan kläder: renens horn får plats i luften, figuren ligger på samma plats", async () => {
  const c = document.createElement("canvas");
  Object.assign(c, { width: 304, height: 356 });
  globalThis.Image = class {
    set src(url) {
      const svg = decodeURIComponent(url.slice(url.indexOf(",") + 1));
      ritade.push(svg);
      queueMicrotask(() => (svg.includes("foreignObject") ? this.onerror() : this.onload()));
    }
  };
  assert.equal(await ritaMarkup(c, "<span/>", avatarSvg("jul-av-ren"), 24), "utan-klader");
  assert.match(ritade.at(-1), /^<svg xmlns="[^"]+" width="304" height="356"><svg x="24" y="24" width="256" height="308" viewBox="0 0 100 120"[^>]*overflow="visible"/);
});

test("Kurragömma: luft runt figuren, men samma bildpunkter, storlek och markpunkt", () => {
  const matt = (luft) => {
    const bilder = skapaAvatarBilder({ luft });
    const scen = new T.Scene();
    const figurer = skapaFigurer(T, { scen, bilder });
    const { sprite } = figurer.satt("a", { x: 0, z: 0 });
    const { width: w, height: h } = bilder.bild("a");
    const { x: bredd, y: hojd } = sprite.scale;
    const ut = {
      px: [w - 2 * luft, h - 2 * luft],
      figur: [bredd * (1 - (2 * luft) / w), hojd * (1 - (2 * luft) / h)],
      fot: hojd * (luft / h - sprite.center.y), // figurrutans underkant mot markpunkten
      mitt: sprite.center.x,
      barn: scen.children.length,
    };
    figurer.dispose();
    bilder.destroy();
    return ut;
  };
  const fore = matt(0), efter = matt(AVATAR_LUFT);
  assert.deepEqual(efter.px, [BILD_BREDD, BILD_HOJD]);
  assert.deepEqual([efter.px, efter.mitt, efter.barn], [fore.px, fore.mitt, fore.barn]);
  assert.ok(Math.abs(fore.figur[1] - FIGUR_HOJD_M) < 1e-9);
  for (const [a, b] of [[efter.figur[0], fore.figur[0]], [efter.figur[1], fore.figur[1]], [efter.fot, fore.fot]]) assert.ok(Math.abs(a - b) < 1e-9, `${a} mot ${b}`);
  // Hattrutan börjar 6 % ovanför figuren (08-avatar-klader.css) och plymen når 2,5 av 50 till.
  assert.ok(AVATAR_LUFT / BILD_HOJD > 0.06 + (0.26 * 2.5) / 50);
});

test("Matchdagen: luft runt figuren, men samma bildpunkter och storlek", () => {
  assert.deepEqual([FIGUR_B, FIGUR_H], [BILD_BREDD / 2, BILD_HOJD / 2]);
  assert.deepEqual([DUK_B - 2 * LUFT, DUK_H - 2 * LUFT], [FIGUR_B, FIGUR_H]);
  assert.ok(Math.abs(SKALA_B * (FIGUR_B / DUK_B) - 1) < 1e-9 && Math.abs(SKALA_H * (FIGUR_H / DUK_H) - 1) < 1e-9);
  assert.ok(LUFT / FIGUR_H > 0.06 + (0.26 * 2.5) / 50);
});
