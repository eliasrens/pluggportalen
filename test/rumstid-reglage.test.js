// Lärarens reglage för Rumstid (#1023): läget, sparandet, felen och att det är fristående.
// Kör: node --test test/rumstid-reglage.test.js
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";
import { RUMSTID } from "../src/rum3d/rum-tal.js";
import { Handelse, installeraDom } from "./helpers/prov-mini-dom.js";

let dom, fs, rumstidReglage, sparaRumstid, lasRumstid;
const varna = console.warn;
before(async () => {
  fs = await installeraMinnesFirestore();
  dom = installeraDom();
  ({ rumstidReglage } = await import("../src/rumstid-reglage.js"));
  ({ sparaRumstid, lasRumstid } = await import("../src/data-class-rumstid.js"));
});
after(() => { dom.avinstallera(); console.warn = varna; });

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const vanta = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const val = (rot) => rot.querySelector(".rumstid-val");
const lage = (rot) => [val(rot).checked, rot.querySelector(".rumstid-lage").textContent];
const besked = (rot) => rot.querySelector(".rumstid-besked").textContent;
const tryck = (rot) => { val(rot).checked = !val(rot).checked; val(rot).dispatchEvent(new Handelse("change")); };
/** Ett sparande som testet själv avslutar. */
function hallen() {
  const anrop = [];
  const spara = (...a) => new Promise((klar, nej) => anrop.push({ a, klar, nej }));
  return { anrop, spara };
}

test("av är standard: bara exakt true visas som på, och förklaringen säger det", () => {
  for (const [v, pa] of [[undefined, false], [false, false], [null, false], ["true", false], [1, false], [true, true]]) {
    assert.deepEqual(lage(rumstidReglage({ id: "4a", rumstid: v })), [pa, pa ? "På" : "Av"], String(v));
  }
  const text = rumstidReglage({ id: "4a" }).textContent;
  assert.match(text, /Mitt rum/);
  assert.match(text, new RegExp(`${RUMSTID.startMin} minuter per dag.*högst ${RUMSTID.maxMin} minuter`));
  assert.match(text, /Av från början/);
});

test("på och av sparas direkt, och klassen ändras först när servern har svarat", async () => {
  const { anrop, spara } = hallen(), klass = { id: "4a" };
  const rot = rumstidReglage(klass, { spara });
  for (const pa of [true, false]) {
    const fore = klass.rumstid;
    tryck(rot);
    assert.deepEqual([anrop.at(-1).a, lage(rot)[0], besked(rot), klass.rumstid], [["4a", pa], pa, "Sparar…", fore]);
    anrop.at(-1).klar();
    await vanta();
    assert.deepEqual([lage(rot)[0], besked(rot), klass.rumstid], [pa, `Sparat. Rumstid är ${pa ? "på" : "av"}.`, pa]);
  }
  assert.equal(anrop.length, 2);
});

test("går det inte att spara visar reglaget det servern har, från båda hållen, och det går att försöka igen", async () => {
  console.warn = () => {};
  for (const fran of [false, true]) {
    const { anrop, spara } = hallen(), klass = { id: "4b", rumstid: fran }, lasta = [];
    const rot = rumstidReglage(klass, { spara, las: async (id) => { lasta.push(id); return fran; } });
    tryck(rot);
    anrop[0].nej(Object.assign(new Error("nej"), { code: "permission-denied" }));
    await vanta();
    assert.deepEqual([lage(rot)[0], klass.rumstid], [fran, fran]);
    assert.deepEqual([besked(rot), lasta], ["Det gick inte att spara. Kontot får inte ändra den här klassen.", []]);
    tryck(rot);
    anrop[1].nej(Object.assign(new Error("nät"), { code: "unavailable" }));
    await vanta();
    assert.deepEqual([lage(rot)[0], klass.rumstid, lasta], [fran, fran, ["4b"]]);
    assert.equal(besked(rot), `Det gick inte att spara. Rumstid är fortfarande ${fran ? "på" : "av"}. Försök igen.`);
    tryck(rot);
    anrop[2].klar();
    await vanta();
    assert.equal(klass.rumstid, !fran);
  }
  console.warn = varna;
});

test("svaret kom bort: servern har sparat, och då visar reglaget det", async () => {
  console.warn = () => {};
  for (const pa of [true, false]) {
    const klass = { id: "4c", rumstid: !pa };
    const rot = rumstidReglage(klass, { spara: async () => { throw new Error("nät"); }, las: async () => pa });
    tryck(rot);
    await vanta();
    assert.deepEqual([lage(rot)[0], klass.rumstid, besked(rot)], [pa, pa, `Sparat. Rumstid är ${pa ? "på" : "av"}.`]);
  }
  console.warn = varna;
});

test("går det inte heller att läsa: reglaget hoppar tillbaka, och texten påstår inte vad som gäller", async () => {
  console.warn = () => {};
  const nej = async () => { throw new Error("nät"); };
  for (const fran of [false, true]) {
    const klass = { id: "4c", rumstid: fran }, rot = rumstidReglage(klass, { spara: nej, las: nej });
    tryck(rot);
    await vanta();
    assert.deepEqual([lage(rot)[0], klass.rumstid], [fran, fran]);
    assert.match(besked(rot), /inte att bekräfta.*ladda om sidan/);
    assert.doesNotMatch(besked(rot), /Rumstid är/);
  }
  console.warn = varna;
});

test("ett nytt klassobjekt medan det sparas får också värdet, och nästa tryck stänger av", async () => {
  const { anrop, spara } = hallen(), gammal = { id: "6a" }, nytt = { id: "6a" };
  tryck(rumstidReglage(gammal, { spara }));
  const rot = rumstidReglage(nytt, { spara });
  anrop[0].klar();
  await vanta();
  assert.deepEqual([lage(rot), besked(rot), gammal.rumstid, nytt.rumstid], [[true, "På"], "Sparat. Rumstid är på.", true, true]);
  tryck(rot);
  assert.deepEqual(anrop[1].a, ["6a", false]);
  anrop[1].klar();
  await vanta();
});

test("medan det sparas: ett tryck till ändrar inget, och ett nytt reglage för klassen följer med", async () => {
  const { anrop, spara } = hallen(), klass = { id: "5a" };
  const rot = rumstidReglage(klass, { spara, drojerMs: 5 });
  tryck(rot);
  tryck(rot);
  assert.deepEqual([anrop.length, lage(rot)], [1, [true, "På"]]);
  const igen = rumstidReglage(klass, { spara }), annan = rumstidReglage({ id: "5b" }, { spara });
  assert.deepEqual([lage(igen)[0], besked(igen), lage(annan)[0], besked(annan)], [true, "Sparar…", false, ""]);
  await vanta(20);
  assert.match(besked(rot), /Det dröjer/);
  anrop[0].klar();
  await vanta();
  for (const r of [rot, igen]) assert.deepEqual([lage(r)[0], besked(r)], [true, "Sparat. Rumstid är på."]);
});

test("sparaRumstid skriver bara fältet rumstid, som en bool", async () => {
  const ref = fs.doc(fs.db ?? fs.getFirestore(), "classes/4a");
  await fs.setDoc(ref, { name: "4A", studentIds: ["e1"] });
  for (const pa of [true, false]) {
    await sparaRumstid("4a", pa);
    assert.deepEqual((await fs.getDoc(ref)).data(), { name: "4A", studentIds: ["e1"], rumstid: pa });
  }
});

test("lasRumstid: bara exakt true är på, och en server som inte svarar ger ett fel", async () => {
  const ref = fs.doc(fs.db ?? fs.getFirestore(), "classes/4a");
  for (const [v, pa] of [[true, true], [false, false], ["true", false]]) {
    await fs.setDoc(ref, { name: "4A", rumstid: v });
    assert.equal(await lasRumstid("4a"), pa);
  }
  await assert.rejects(lasRumstid("4a", 0), /inget svar/);
});

test("fristående: inget från lärarsidan, och en import och ett anrop där", () => {
  const importer = (f) => [...src(f).matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1]);
  assert.deepEqual(importer("rumstid-reglage.js"), ["./data-class-rumstid.js"]);
  assert.equal(src("teacher-mina-ser.js").match(/rumstidReglage/g).length, 2);
});
