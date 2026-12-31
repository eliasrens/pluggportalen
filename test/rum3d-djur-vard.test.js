// Klappa, mata och döp djuren i 3D-rummet (#1018), på den riktiga sidan. Det som sparas jämförs med appens egna funktioner.
// Kör: node --test test/rum3d-djur-vard.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { utan3d } from "./helpers/rum3d-elev.js";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, petData, matData, djurData, matModul;
before(async () => {
  rigg = await skapaSidRigg();
  petData = await import("../src/data-pet.js");
  matData = await import("../src/data-pet-mat.js");
  djurData = await import("../src/data-animals.js");
  matModul = await import("../src/rum3d/djur-mat.js");
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const pet = (id, o = {}) => ({ id, name: null, eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 1, feedCount: 0, pos: { x: 40, y: 80 }, ...o });
const hund = (o = {}) => ({ uid: "hund#1", id: "hund", name: "Bamse", pos: { x: 20, y: 80 }, stowed: false, ...o });
const elev = (djur, o = {}) => ({ ownedItems: ["soffa"], ownedCounts: {}, appleCount: 0, floorApples: [], room: { placements: {}, tre: { v: 1, saker: {}, djur } }, ...o });
const PLATS = { x: 0, z: 0 };
const panel = (s) => s.rot.querySelector(".rum3d-djur");
const besked = (s) => s.rot.querySelector(".rum3d-besked").textContent;
/** Väljer djuret med tangentbordet och trycker på Sköt om. */
async function skot(s) {
  await s.tangent("ArrowRight");
  await s.knapp("Sköt om");
  assert.equal(panel(s).hidden, false);
}
async function klar(villkor) {
  for (let i = 0; i < 200 && !villkor(); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(villkor(), "det hände aldrig");
  await rigg.vanta();
}
/** Det som `gor` skriver, från samma start som i 3D. Tider och slumpade id jämförs inte. */
async function facit(sd, gor) {
  rigg.data.satt("facit", structuredClone(sd));
  await gor("facit");
  return jamfor(rigg.data.las("facit"));
}
const jamfor = (sd) => JSON.parse(JSON.stringify(utan3d(sd), (n, v) => (["lastFedAt", "hatchedAt", "lastGiftAt"].includes(n) && v ? "tid" : v)));

test("klappa: mysterydjuret lägger sig på rygg, hunden gör ett skutt, hjärtan stiger, och inget sparas", async () => {
  for (const [sd, nyckel, rygg] of [[elev({ p1: PLATS }, { pets: [pet("p1")] }), "djur:p1", true], [elev({ "hund#1": PLATS }, { roomAnimals: [hund()] }), "djur:hund~1", false]]) {
    const s = await rigg.oppna(sd);
    await skot(s);
    const { kropp, grupp } = s.objekt(nyckel), fore = grupp.position.clone();
    await s.steg(rygg ? 1.5 : 0.2);
    assert.ok(rygg ? Math.abs(kropp.rotation.z - Math.PI) < 0.3 : kropp.position.y > 0.05);
    assert.ok(grupp.children.filter((c) => c.isSprite).length > 1, "namnskylten och hjärtan");
    await s.steg(6);
    assert.deepEqual([kropp.rotation.z, ...kropp.position.toArray()], [0, 0, 0, 0]);
    assert.equal(grupp.children.filter((c) => c.isSprite).length, 1);
    assert.deepEqual(grupp.position.toArray(), fore.toArray(), "står kvar medan panelen är öppen");
    assert.deepEqual(s.sd(), sd);
    await s.stang();
  }
});

test("minskad rörelse: djuret ligger still, ett hjärta syns en stund, och rummet vilar sedan", async () => {
  const s = await rigg.oppna(elev({ p1: PLATS }, { pets: [pet("p1")] }), { stilla: true });
  await skot(s);
  await s.steg(0.5);
  const { kropp, grupp } = s.objekt("djur:p1");
  assert.equal(kropp.rotation.z, 0);
  assert.equal(grupp.children.filter((c) => c.isSprite).length, 2);
  await s.steg(20);
  assert.equal(grupp.children.filter((c) => c.isSprite).length, 1);
  assert.ok(await s.steg(10) <= 21);
});

test("Mysterymat: läggs på golvet, djuret går dit och äter, och växer vid 10. Samma skrivningar som i 2D", async () => {
  const sd = elev({ p1: PLATS }, { pets: [pet("p1", { name: "Gnistan", feedCount: 9 })], appleCount: 2 });
  const s = await rigg.oppna(structuredClone(sd));
  await skot(s);
  assert.match(panel(s).textContent, /Mata Gnistan 1 gång till/);
  assert.match(panel(s).textContent, /🍎 9 \/ 10/);
  const liten = s.objekt("djur:p1").vands.scale.y;
  await s.knapp("Mysterymat (2)");
  await klar(() => s.sd().floorApples.length === 1);
  const [apple] = s.sd().floorApples;
  assert.deepEqual(Object.keys(apple).sort(), ["id", "x", "y"], "rum 1 sparas utan room, som i 2D");
  assert.ok(apple.x >= 4 && apple.x <= 96 && apple.y >= 64 && apple.y <= 96, "på 2D-rummets golv");
  assert.equal(s.sd().appleCount, 1);
  for (let i = 0; i < 40 && s.sd().floorApples.length; i++) await s.steg(0.5);
  await klar(() => s.sd().pets[0].feedCount === 10);
  assert.ok(s.objekt("djur:p1").grupp.position.length() > 0.05, "gick till maten");
  assert.equal(s.sd().pets[0].stage, 2);
  await klar(() => /Gnistan växte till steg 2! 🎉/.test(besked(s)));
  assert.ok(s.objekt("djur:p1").vands.scale.y > liten, "större direkt");
  assert.match(panel(s).textContent, /🍎 0 \/ 10/);
  assert.deepEqual(jamfor(s.sd()), await facit(sd, async (uid) => {
    await matData.placeApple(50, 80, uid, apple.id, 0);
    await petData.eatApple("p1", apple.id, uid);
  }));
});

test("två hungriga djur: maten går till det som eleven matade, och till det andra om det första ligger i lådan", async () => {
  const bada = { p1: PLATS, p2: { x: -1, z: 0 } }, pets = [pet("p1", { name: "Gnistan" }), pet("p2", { name: "Pumpis" })];
  const antal = (s) => s.sd().pets.map((p) => p.feedCount);
  const s = await rigg.oppna(elev(bada, { pets, appleCount: 1 }));
  const matad = async (t) => {
    for (let i = 0; i < 4 && !t.rot.querySelector(".rum3d-vald").textContent.startsWith("Gnistan"); i++) await t.tangent("ArrowRight");
    await t.knapp("Sköt om");
    await t.knapp("Mysterymat (1)");
  };
  await matad(s); // Gnistan ligger på rygg just då
  await klar(() => s.sd().floorApples.length === 1);
  for (let i = 0; i < 40 && s.sd().floorApples.length; i++) await s.steg(0.5);
  await klar(() => antal(s).some(Boolean));
  assert.deepEqual(antal(s), [1, 0]);
  await s.stang();
  const igen = await rigg.oppna(elev(bada, { pets, appleCount: 1 }));
  await matad(igen);
  await klar(() => igen.sd().floorApples.length === 1);
  await klar(() => panel(igen).querySelectorAll("button").every((b) => !b.disabled));
  await igen.knapp("Lägg i lådan", panel(igen));
  for (let i = 0; i < 40 && igen.sd().floorApples.length; i++) await igen.steg(0.5);
  await klar(() => antal(igen).some(Boolean));
  assert.deepEqual(antal(igen), [0, 1]);
});

test("maten ligger i sitt rum, är kvar efter omladdning och går att plocka upp", async () => {
  const sd = elev({ p1: PLATS }, { ownedItems: ["rum-2"], pets: [pet("p1", { feedCount: 25, stage: 3, name: "Stor" })], appleCount: 0, floorApples: [{ id: "a1", x: 20, y: 70 }, { id: "a2", x: 80, y: 90, room: 1 }, { id: "a3", x: 50, y: 80, room: 7 }] });
  const s = await rigg.oppna(structuredClone(sd));
  await s.steg(10);
  assert.equal(s.sd().floorApples.length, 3, "en fullvuxen äter inte");
  await skot(s);
  assert.match(panel(s).textContent, /fullvuxen/);
  await s.knapp("Plocka upp maten (2)");
  await klar(() => s.sd().floorApples.length === 1);
  assert.equal(s.sd().appleCount, 2);
  assert.deepEqual(jamfor(s.sd()), await facit(sd, async (uid) => {
    await matData.pickUpApple("a1", uid);
    await matData.pickUpApple("a3", uid);
  }));
});

test("ett magiskt bär: samma skrivning som feedPetBerry, och slut betyder ingen knapp", async () => {
  const sd = elev({ p1: PLATS }, { pets: [pet("p1", { name: "Gnistan", feedCount: 19, stage: 2 })], farm: { animals: [], placedAnimals: [], inventoryHarvest: { crop_berries: 1, crop_carrot: 3 } } });
  const s = await rigg.oppna(structuredClone(sd));
  await skot(s);
  await s.knapp("Magiskt bär (1)");
  await klar(() => s.sd().pets[0].feedCount === 20);
  await klar(() => /växte till steg 3/.test(besked(s)));
  assert.ok(!panel(s).textContent.includes("Magiskt"));
  assert.deepEqual(jamfor(s.sd()), await facit(sd, (uid) => petData.feedPetBerry("p1", uid)));
});

test("ett vanligt djur bjuds på skörden: hjärtan, åtta sekunder emellan, och inget dras", async () => {
  const sd = elev({ "hund#1": PLATS }, { roomAnimals: [hund()], farm: { animals: [], placedAnimals: [], inventoryHarvest: { crop_carrot: 1 } } });
  const s = await rigg.oppna(structuredClone(sd));
  await skot(s);
  await s.knapp("Morot (1)");
  assert.match(besked(s), /Bamse mumsar glatt på morot/);
  await s.knapp("Morot (1)");
  assert.match(besked(s), /tuggar fortfarande/);
  assert.deepEqual(jamfor(s.sd()), jamfor(sd));
});

test("döpa och byta namn: samma fält som 2D, högst 16 tecken, tomt namn sparas inte", async () => {
  for (const [djur, nyckel, gor] of [
    [{ pets: [pet("p1")] }, "p1", (namn, uid) => petData.setPetName("p1", namn, uid)],
    [{ roomAnimals: [hund({ name: null })] }, "hund#1", (namn, uid) => djurData.saveAnimalName("hund#1", namn, uid)],
  ]) {
    const sd = elev({ [nyckel]: PLATS }, djur), s = await rigg.oppna(structuredClone(sd));
    await skot(s);
    const form = panel(s).querySelector("form"), falt = form.querySelector("input");
    const skicka = async (namn) => {
      falt.value = namn;
      form.dispatchEvent(new rigg.Handelse("submit"));
      await rigg.vanta();
    };
    assert.equal(form.hidden, false, "utan namn frågar panelen direkt");
    await skicka("  ");
    assert.match(besked(s), /Skriv ett namn först/);
    await skicka("<b>Kapten Jättelångt Namn");
    await klar(() => (s.sd().pets ?? s.sd().roomAnimals)[0].name);
    await klar(() => form.hidden);
    assert.equal((s.sd().pets ?? s.sd().roomAnimals)[0].name.length <= 16, true);
    assert.deepEqual(jamfor(s.sd()), await facit(sd, (uid) => gor("<b>Kapten Jättelångt Namn", uid)));
    await s.knapp("Byt namn");
    assert.equal(form.hidden, false);
    await skicka("Bo");
    await klar(() => (s.sd().pets ?? s.sd().roomAnimals)[0].name === "Bo");
    await klar(() => /Bo – vilket fint namn/.test(besked(s)));
    assert.equal(panel(s).children[0].textContent, "Bo");
    await s.stang();
  }
});

test("det eleven skriver i namnfältet står kvar när rummet ritas om, och tangenterna flyttar inget", async () => {
  const s = await rigg.oppna(elev({ "hund#1": PLATS }, { roomAnimals: [hund({ name: null })] }));
  await skot(s);
  const falt = panel(s).querySelector("input");
  falt.focus();
  falt.value = "Ha";
  for (const key of ["r", "Delete", "ArrowLeft"]) await s.tangent(key, falt);
  await s.steg(3);
  assert.equal(falt.value, "Ha");
  assert.ok(s.objekt("djur:hund~1"), "Delete lade inte djuret i lådan");
  await s.tangent("Escape", falt);
  assert.equal(panel(s).hidden, true);
  assert.equal(rigg.rig.doc.activeElement, s.yta);
});

test("lägg i lådan från panelen, och välj ett annat djur: panelen följer inte med", async () => {
  const s = await rigg.oppna(elev({ "hund#1": PLATS, p1: { x: 2, z: 1 } }, { roomAnimals: [hund()], pets: [pet("p1", { name: "Gnistan" })] }));
  await skot(s);
  await s.tangent("ArrowRight");
  assert.equal(panel(s).hidden, true, "ett annat djur är valt");
  await s.knapp("Sköt om");
  const namn = panel(s).children[0].textContent;
  await s.knapp("Lägg i lådan", panel(s));
  assert.equal(panel(s).hidden, true);
  await s.stang();
  assert.deepEqual(Object.keys(s.sd().room.tre.djur), [namn === "Bamse" ? "p1" : "hund#1"]);
});

test("en annan elev loggar in: inget skrivs på någon av dem", async () => {
  const s = await rigg.oppna(elev({ p1: PLATS }, { pets: [pet("p1", { name: "Gnistan" })], appleCount: 2 }));
  await skot(s);
  rigg.data.satt("elev2", { appleCount: 5, pets: [] });
  await rigg.data.loggaIn("elev2");
  const fore = [s.sd(), rigg.data.las("elev2")];
  await s.knapp("Mysterymat");
  await s.steg(1);
  assert.deepEqual([s.sd(), rigg.data.las("elev2")], fore);
  await rigg.data.loggaIn("elev1");
});

test("nätet är borta: maten är kvar, eleven får veta det, och ett djur som inte fick äta försöker igen", async (t) => {
  t.mock.method(console, "warn", () => {});
  const s = await rigg.oppna(elev({ p1: PLATS }, { pets: [pet("p1", { name: "Gnistan" })], appleCount: 1 }));
  await skot(s);
  rigg.data.sparrTx = async () => { throw new Error("offline"); };
  await s.knapp("Mysterymat");
  await klar(() => /Det gick inte just nu/.test(besked(s)));
  assert.equal(s.sd().appleCount, 1);
  delete rigg.data.sparrTx;
  await s.knapp("Mysterymat");
  await klar(() => s.sd().floorApples.length === 1);
  let nekade = 0;
  rigg.data.sparrTx = async () => { nekade++; throw new Error("offline"); };
  for (let i = 0; i < 60 && !nekade; i++) await s.steg(0.5);
  assert.equal(s.sd().floorApples.length, 1, "maten är kvar");
  delete rigg.data.sparrTx;
  for (let i = 0; i < 60 && s.sd().floorApples.length; i++) await s.steg(0.5);
  assert.equal(s.sd().pets[0].feedCount, 1);
});

test("inne i rummet: E klappar och öppnar panelen, E plockar upp maten, och panelen stängs när eleven går bort", async () => {
  const s = await rigg.oppna(elev({ "hund#1": { x: -1, z: 2 } }, { roomAnimals: [hund()], floorApples: [{ id: "a1", x: 94, y: 95 }] }));
  await s.gaIn();
  const anvand = s.rot.querySelector(".rum3d-anvand");
  await s.gaTill(() => s.objekt("djur:hund~1").grupp.position, () => !anvand.hidden && anvand.textContent.includes("klappa Bamse"));
  await s.tangent("e");
  assert.equal(panel(s).hidden, false);
  await s.gaTill(() => ({ x: 3.4, z: 2.6 }), () => !anvand.hidden && anvand.textContent.includes("plocka upp maten"));
  assert.equal(panel(s).hidden, true);
  await s.tangent("e");
  await klar(() => s.sd().floorApples.length === 0);
  assert.equal(s.sd().appleCount, 1);
  for (let i = 0; i < 20 && !anvand.hidden; i++) await new Promise((r) => setTimeout(r, 5)).then(() => s.steg(0.1));
  assert.equal(anvand.hidden, true, "maten är borta från golvet");
});

test("inne i rummet: ett hungrigt djur äter där eleven står bredvid, och Escape stänger panelen före rummet", async () => {
  const s = await rigg.oppna(elev({ p1: { x: -1, z: 2 } }, { pets: [pet("p1", { name: "Gnistan" })], appleCount: 1 }));
  await s.gaIn();
  const anvand = s.rot.querySelector(".rum3d-anvand");
  await s.gaTill(() => s.objekt("djur:p1").grupp.position, () => !anvand.hidden && anvand.textContent.includes("klappa Gnistan"));
  await s.tangent("e");
  await s.knapp("Mysterymat (1)");
  for (let i = 0; i < 60 && s.sd().pets[0].feedCount !== 1; i++) await s.steg(0.5);
  assert.equal(s.sd().pets[0].feedCount, 1);
  assert.equal(panel(s).hidden, false);
  await s.tangent("Escape");
  assert.equal(panel(s).hidden, true);
  assert.ok(s.rot.classList.contains("rum3d-inne"));
  await s.tangent("Escape");
  assert.ok(!s.rot.classList.contains("rum3d-inne"));
});

test("en ny mat läggs till på ett enda ställe, och syns som en knapp i panelen", async () => {
  const givna = [];
  const taBort = matModul.registreraMat({
    id: "kaka", passar: (d) => d.sort === "djur", mat: () => [{ id: "kaka", namn: "Kaka", bild: "🍪", antal: 4 }],
    ge: async ({ djur, meId }) => (givna.push([djur.id, meId]), { ok: true, hjarta: true, text: "Mums!" }),
  });
  try {
    const s = await rigg.oppna(elev({ "hund#1": PLATS }, { roomAnimals: [hund()] }));
    await skot(s);
    await s.knapp("🍪 Kaka (4)");
    assert.deepEqual(givna, [["hund#1", "elev1"]]);
    assert.equal(besked(s), "Mums!");
  } finally {
    taBort();
  }
});
