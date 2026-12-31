// Besöket hos en klasskamrat (#1020) när eleven går ut och in snabbt: inget besök får bli kvar i bakgrunden. Ett bortglömt
// besök fortsätter lyssna på tangenterna och sväljer mellanslag och Escape på andra sidor.
// Kör: node --test test/rum3d-besok-lamna.test.js
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";
import { renderare } from "./helpers/tre-rig.js";

let rigg, data, skapaRumScen, pageElevKlasskamrat, scener, stadade;
before(async () => {
  rigg = await skapaSidRigg();
  data = await import("../src/data.js");
  ({ skapaRumScen } = await import("../src/rum3d/rum-scen.js"));
  ({ pageElevKlasskamrat } = await import("../src/pages-klasskamrat.js"));
});
beforeEach(async () => {
  const { fs } = rigg.data;
  await fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", "alva"), { packs: {} });
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bilal", "cleo", "utan"] });
  await fs.setDoc(fs.doc(fs.db, "students", "alva"), { namn: "Alva", username: "alva", classIds: ["4a"] });
  for (const id of ["alva", "bilal"]) await rigg.data.satt(id, { avatarId: "fox", avatarItems: [], ownedItems: [], ownedCounts: {}, room: { placements: {}, tre: { v: 1, saker: {}, djur: {} } } });
  data.clearStudentDataCache();
  scener = stadade = 0;
});
afterEach(() => {
  rigg.data.sparrLas = null;
  return rigg.efterVarje();
});
after(() => rigg.stada());

const laddaScen = async () => (o) => {
  const scen = skapaRumScen({ T: rigg.T, skapaRenderare: () => Object.assign(renderare({ bilder: 0, slappt: 0 }), { shadowMap: {}, getContext: () => null }), ...o, fastNiva: 2 });
  const { stada } = scen;
  scener++;
  scen.stada = () => { stadade++; stada.call(scen); };
  return scen;
};
const lyssnare = () => window._ls.keydown?.length ?? 0;
async function tills(villkor) {
  for (let i = 0; i < 400 && !villkor(); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(villkor());
}

test("Alva, byn och Alva igen medan den första läsningen dröjer: ett besök öppnas, och inget är kvar efteråt", async () => {
  const fore = lyssnare();
  let slapp;
  const grind = new Promise((r) => { slapp = r; });
  rigg.data.sparrLas = async (ref) => { if (ref.path === "studentData/alva") await grind; };
  await rigg.data.loggaIn("bilal");
  window.location.hash = "#/elev/klasskamrat?id=alva";
  const forsta = pageElevKlasskamrat();
  window.location.hash = "#/elev/by";
  const andra = rigg.besok("bilal", "?id=alva", { laddaScen });
  await rigg.vanta();
  slapp();
  await forsta;
  const b = await andra;
  await tills(() => b.rot.classList.contains("rum3d-inne"));
  await b.steg(0.5);
  assert.equal(scener, 1);
  assert.equal(lyssnare(), fore + 1);
  window.location.hash = "#/elev/by";
  await b.lamna();
  assert.deepEqual([stadade, rigg.slingor(), lyssnare()], [1, 0, fore]);
});

test("sidan byts innan besöket har ritat en enda bild: det stänger sig ändå", async () => {
  const fore = lyssnare();
  const b = await rigg.besok("bilal", "?id=alva", { laddaScen });
  await tills(() => b.rot.classList.contains("rum3d-inne"));
  assert.equal(lyssnare(), fore + 1);
  await b.lamna();
  assert.deepEqual([scener, stadade, rigg.slingor(), lyssnare()], [1, 1, 0, fore]);
});
