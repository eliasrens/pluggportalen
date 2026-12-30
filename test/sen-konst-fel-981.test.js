// Säsongskonsten går inte att ladda alls (#981): spelet får det som finns och kraschar inte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { senKonst } from "./helpers/sen-konst-loader.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { duk } from "./helpers/tre-rig.js";

senKonst({ "jul/": "fel", "halloween/": "fel" });
const { avatarKonstKlar } = await import("../src/avatars.js");
const { skapaAvatarBilder } = await import("../src/tre/avatar-bild.js");

test("filerna går fel: katten ritas utan plagget, renen behåller platshållaren", async () => {
  const rig = await skapaRigg(), forrImage = globalThis.Image, klara = [];
  duk(rig.doc);
  globalThis.Image = class { set src(_) { queueMicrotask(() => this.onload()); } };
  const elever = { ren: { avatarId: "jul-av-ren", avatarItems: ["keps"] }, katt: { avatarId: "cat", avatarItems: ["jul-oronmuffar"] } };
  const b = skapaAvatarBilder({ roster: { info: (uid) => elever[uid] } });
  b.onKlar((uid) => klara.push(uid));
  assert.ok(b.bild("ren") && b.bild("katt"));
  await avatarKonstKlar();
  await new Promise((los) => setTimeout(los, 300));
  assert.deepEqual(klara, ["katt"]);
  assert.ok(!b.klar("ren"));
  b.destroy();
  globalThis.Image = forrImage;
  rig.stada();
});
