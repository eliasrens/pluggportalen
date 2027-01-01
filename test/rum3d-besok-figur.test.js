// Besökarens egen figur hos en klasskamrat (#1020, #1029): samma väg som i det egna rummet, i 3D eller platt, och den släpps
// alltid. Att sitta och sova hos kamraten läser och skriver ingenting.
// Kör: node --test test/rum3d-besok-figur.test.js
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";
import { renderare } from "./helpers/tre-rig.js";

// globalThis.__figurFel = true: figuren i 3D går inte att ladda.
const RIKTIG = JSON.stringify(new URL("../src/figur3d/figur3d.js", import.meta.url).href);
const FIGUR = `export * from ${RIKTIG}; import { skapaFigur as riktig } from ${RIKTIG};
export const skapaFigur = (...a) => { if (globalThis.__figurFel) throw new Error("nätet"); return riktig(...a); };`;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(spec, ctx, next) {
  if (spec === "../figur3d/figur3d.js" && ctx.parentURL?.endsWith("/rum-figur.js")) return { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(FIGUR)}`)} };
  return next(spec, ctx);
}`)}`);

let rigg, fs, data, skapaRumScen;
const { warn } = console;
before(async () => {
  rigg = await skapaSidRigg();
  ({ fs } = rigg.data);
  data = await import("../src/data.js");
  ({ skapaRumScen } = await import("../src/rum3d/rum-scen.js"));
});
const tre = (saker = {}) => ({ placements: {}, tre: { v: 1, saker, djur: {} } });
beforeEach(async () => {
  data.clearStudentDataCache();
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bilal"] });
  await fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", "alva"), { packs: {} });
  await fs.setDoc(fs.doc(fs.db, "students", "alva"), { namn: "Alva", username: "alva", classIds: ["4a"] });
  // Sängen står framför dörren till höger om eleven, soffan mitt emot.
  await rigg.data.satt("alva", { avatarId: "penguin", ownedItems: ["sang", "soffa"], room: tre({ sang: { x: -1.25, z: 1.25, r: 0 }, soffa: { x: 1.75, z: -2.5, r: 0 } }) });
  await rigg.data.satt("bilal", { avatarId: "fox", avatarItems: [], ownedItems: [], room: tre() });
});
afterEach(() => {
  console.warn = warn;
  delete globalThis.__figurFel;
  return rigg.efterVarje();
});
after(() => rigg.stada());

const tipset = (b) => { const k = b.rot.querySelector(".rum3d-anvand"); return !k || k.hidden ? null : b.rot.querySelector(".rum3d-gor").textContent; };
const figuren = (scen) => scen.varld.children.find((g) => g.name.startsWith("figur:"))?.name ?? null;
async function tills(villkor, vad) {
  for (let i = 0; i < 1000 && !villkor(); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(villkor(), vad);
}

test("besökaren syns i 3D som sin egen figur, precis som hemma", async () => {
  const hemma = await rigg.oppna(rigg.data.las("bilal"), { uid: "bilal" });
  await hemma.gaIn();
  assert.equal(figuren(hemma.scen), "figur:fox");
  await hemma.stang();
  const b = await rigg.besok("bilal", "?id=alva");
  assert.equal(figuren(b.scen), "figur:fox");
});

test("går figuren i 3D inte att ladda visas den platt, och besöket går att gå runt i", async () => {
  console.warn = () => {};
  globalThis.__figurFel = true;
  const b = await rigg.besok("bilal", "?id=alva");
  assert.equal(figuren(b.scen), null);
  let ytor = 0;
  b.figur.parent.traverseVisible((o) => { if (o.isMesh) ytor++; });
  assert.ok(ytor >= 2, "figuren och skuggan");
  await b.gaTill(() => ({ x: 1.75, z: -1.6 }), () => tipset(b) === "sätt dig");
});

test("att sova och sitta hos kamraten läser och skriver ingenting", async () => {
  const b = await rigg.besok("bilal", "?id=alva");
  const { logg } = fs.rakna, fore = logg.length, sd = ["alva", "bilal"].map((id) => JSON.stringify(rigg.data.las(id)));
  assert.ok(fore > 0, "räknaren räknar");
  for (const [mal, ner, upp] of [[{ x: -2.4, z: 1.6 }, "sova", "vakna"], [{ x: 1.75, z: -1.6 }, "sätt dig", "res dig"]]) {
    await b.gaTill(() => mal, () => tipset(b) === ner);
    await b.tangent("e");
    await b.steg(5);
    assert.equal(tipset(b), upp);
    await b.tangent("e");
    await b.steg(1);
    assert.equal(tipset(b), ner);
  }
  await b.tangent("e");
  await b.steg(1);
  await b.lamna(); // mitt i soffan
  await b.steg(5);
  assert.equal(logg.slice(fore).join(), "");
  assert.equal(rigg.data.lista.length, 0);
  assert.deepEqual(["alva", "bilal"].map((id) => JSON.stringify(rigg.data.las(id))), sd);
});

/** Ett besök i en scen som räknar allt som måste släppas. */
async function raknat() {
  const T = { ...rigg.T }, levande = new Set();
  for (const namn of ["BufferGeometry", "PlaneGeometry", "MeshLambertMaterial", "MeshBasicMaterial", "CanvasTexture", "Skeleton"]) {
    T[namn] = class extends rigg.T[namn] {
      constructor(...a) { super(...a); levande.add(this); }
      dispose() { super.dispose(); levande.delete(this); }
    };
  }
  // Rummets skal byter ut en tom form när det byggs. Den har inget innehåll att släppa.
  const kvar = () => [...levande].filter((x) => !x.isBufferGeometry || Object.keys(x.attributes).length).length;
  let scen = null;
  const laddaScen = async () => (o) => (scen = skapaRumScen({ T, skapaRenderare: () => Object.assign(renderare({ bilder: 0, slappt: 0 }), { shadowMap: {}, getContext: () => null }), ...o, fastNiva: 2 }));
  const b = await rigg.besok("bilal", "?id=alva", { laddaScen });
  return { b, kvar, scen: () => scen };
}
const lugnt = () => new Promise((r) => { setTimeout(r, 300); }); // laddningar som redan var på väg

test("figuren släpps när besöket stängs", async () => {
  const { b, kvar, scen } = await raknat();
  await tills(() => b.rot.classList.contains("rum3d-inne"), "inne");
  await b.steg(1);
  assert.equal(figuren(scen()), "figur:fox");
  assert.ok(kvar() > 0);
  await b.lamna();
  await lugnt();
  assert.equal(kvar(), 0);
});

test("figuren släpps också när sidan byts innan den är laddad och innan en bild är ritad", async () => {
  const { b, kvar, scen } = await raknat();
  await tills(() => scen(), "scenen är skapad");
  assert.ok(!b.rot.classList.contains("rum3d-inne"), "figuren är inte inne än");
  await b.lamna();
  await lugnt();
  assert.equal(kvar(), 0);
});
