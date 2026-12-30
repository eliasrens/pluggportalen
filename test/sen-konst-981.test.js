// ============================================================================
// Tester: säsongskonst som kommer sent till Kurragömma och Matchdagen (#981)
// Julens filer dröjer, Halloweens kostymer går fel och Halloweens figurer svarar
// aldrig (helpers/sen-konst-loader.js). Bilden ritas när konsten kommit, och
// inget väntar på en fil som inte svarar. (Alla filer går fel: sen-konst-fel-981.)
// ============================================================================

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { senKonst } from "./helpers/sen-konst-loader.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { duk } from "./helpers/tre-rig.js";

const SEN = 700; // ms
senKonst({ "jul/jul-konst.js": SEN, "jul/jul-avatarer.js": SEN, "halloween/hw-konst.js": "fel", "halloween/hw-avatarer.js": "aldrig" });
const { skapaAvatarBilder } = await import("../src/tre/avatar-bild.js");
const { visaAvatar } = await import("../src/matchdagen/vy/md-match-spel.js");

const SILUETT = /data-av-vantar/;
let rig, forrImage, ritade = [], drojImage = null;
before(async () => {
  rig = await skapaRigg();
  duk(rig.doc);
  forrImage = globalThis.Image;
  globalThis.Image = class {
    set src(url) {
      const svg = decodeURIComponent(url.slice(url.indexOf(",") + 1));
      const ms = drojImage ? drojImage(svg) : 0;
      setTimeout(() => { ritade.push(svg); this.onload(); }, ms);
    }
  };
});
after(() => { globalThis.Image = forrImage; rig.stada(); });

const paus = (ms) => new Promise((los) => setTimeout(los, ms));
/** Väntar tills villkoret gäller, högst 5 s. */
async function tills(villkor) {
  for (let i = 0; i < 250 && !villkor(); i++) await paus(20);
  assert.ok(villkor(), "det hände aldrig");
}
const figurbilder = () => ritade.filter((s) => s.includes("foreignObject"));

test("en figur utan säsongskonst ritas direkt och väntar inte", async () => {
  ritade = [];
  const b = skapaAvatarBilder({ roster: { info: () => ({ avatarId: "cat", avatarItems: ["keps"] }) }, luft: 24 });
  b.bild("jag");
  await tills(() => b.klar("jag"));
  await paus(100);
  assert.equal(figurbilder().length, 1);
  b.destroy();
});

test("långsam fil: renen väntar på sin konst, katten ritas genast och får öronmuffarna sedan", async () => {
  ritade = [];
  const elever = { ren: { avatarId: "jul-av-ren", avatarItems: ["riddarhjalm"] }, katt: { avatarId: "cat", avatarItems: ["jul-oronmuffar", "hw-kattoron", "cape"] } };
  const b = skapaAvatarBilder({ roster: { info: (uid) => elever[uid] }, luft: 24 });
  const klara = [];
  b.onKlar((uid) => klara.push(uid));
  assert.ok(b.bild("ren") && b.bild("katt"), "canvasen finns genast, med platshållaren");
  await tills(() => klara.length === 1);
  assert.deepEqual(klara, ["katt"]);
  assert.match(figurbilder()[0], /class="af-wear af-rygg"/, "de andra kläderna är på");
  assert.doesNotMatch(figurbilder()[0], /class="af-wear af-hatt/);
  // Bilden läses som strikt XML: ett attribut utan värde (hidden) och katten tappar alla sina andra kläder.
  for (const [tagg] of figurbilder()[0].matchAll(/<[a-z][^>]*>/gi)) assert.match(tagg, /^<[\w:-]+(\s+[\w:-]+=("[^"]*"|'[^']*'))*\s*\/?>$/);
  assert.ok(!b.klar("ren"));
  // Halloweens figurer svarar aldrig, men det stoppar inte julens.
  await tills(() => klara.length === 3);
  assert.deepEqual(klara.slice(1).sort(), ["katt", "ren"]);
  const ren = figurbilder().filter((s) => !s.includes('aria-label="Katt"'));
  assert.equal(ren.length, 1, "renen ritades en gång, aldrig som en grå siluett med hjälm");
  assert.ok(!SILUETT.test(ren[0]));
  b.destroy();
});

test("fil som aldrig svarar: platshållaren står kvar, och en annan figur kan ta över", async () => {
  ritade = [];
  let figur = { avatarId: "hw-av-spoke", avatarItems: ["keps"] };
  const b = skapaAvatarBilder({ roster: { info: () => figur }, luft: 24 });
  assert.ok(b.bild("jag"));
  await paus(500);
  assert.equal(figurbilder().length, 0);
  assert.ok(!b.klar("jag"));
  figur = { avatarId: "cat", avatarItems: [] };
  b.uppdatera("jag");
  await tills(() => b.klar("jag"));
  b.destroy();
});

test("en äldre bild målar aldrig över en nyare", async () => {
  ritade = [];
  let figur = { avatarId: "cat", avatarItems: ["keps"] };
  const b = skapaAvatarBilder({ roster: { info: () => figur }, luft: 24 });
  const canvas = b.bild("jag"); // den första bilden dröjer
  let kopior = 0;
  const g = canvas.getContext("2d");
  canvas.getContext = () => new Proxy({}, { get: (_, k) => (k === "drawImage" ? () => { kopior++; } : g[k]) });
  drojImage = (svg) => (svg.includes('aria-label="Katt"') ? 150 : 0);
  figur = { avatarId: "dog", avatarItems: [] };
  b.uppdatera("jag");
  await tills(() => b.klar("jag"));
  await paus(300);
  drojImage = null;
  assert.equal(figurbilder().length, 2, "båda ritades");
  assert.equal(kopior, 1, "bara den nyaste hamnade i figurens bild");
  b.destroy();
});

test("Matchdagen: planen får platshållaren direkt och bilden när den är ritad, tills matchen är slut", async () => {
  const steg = [];
  const plan = { avatar: (c) => steg.push(`avatar ${c.width}x${c.height}`), uppdateraAvatar: () => steg.push("om") };
  const starta = (avatarId) => visaAvatar({ avatar: avatarId && { avatarId, avatarItems: [] } }, plan);
  const sluta = starta("hw-av-mumie"); // svarar aldrig
  assert.deepEqual(steg, [], "matchen väntar inte");
  await tills(() => steg.length);
  await paus(200);
  assert.deepEqual(steg, ["avatar 152x178"]);
  sluta();
  const sluta2 = starta("jul-av-ren");
  await tills(() => steg.length === 3);
  assert.deepEqual(steg.slice(1), ["avatar 152x178", "om"]);
  sluta2();
  starta("cat")();
  starta(null)();
  await paus(200);
  assert.equal(steg.length, 3, "inget efter slutet");
});

test("2D-planen läser om bilden när figuren blev klar senare", async () => {
  const { skapa2dRitare } = await import("../src/matchdagen/plan/md-plan-2d.js");
  // Mini-DOM:en kan inte planens väljare: kaptenens grupp är ett eget element som väljaren får.
  const hopp = rig.doc.createElement("g");
  rig.doc.createElementNS = (_, tag) => {
    const el = rig.doc.createElement(tag);
    if (tag === "svg") el.querySelector = (v) => (v.endsWith(".md2-hopp") ? hopp : rig.doc.createElement("g"));
    return el;
  };
  const r = skapa2dRitare({ yta: rig.doc.createElement("div"), lugnt: true });
  r.lag("vi", { troja: "#2f6fe8", byxor: "#fff", mv: "#ffd23f", kapten: 3 });
  const visade = () => [...hopp.children].map((e) => e.getAttribute("href"));
  let bild = "data:a";
  r.avatar({ toDataURL: () => bild });
  assert.deepEqual(visade(), ["data:a"]);
  bild = "data:b";
  r.uppdateraAvatar();
  assert.deepEqual(visade(), ["data:b"]);
  r.dispose();
});
