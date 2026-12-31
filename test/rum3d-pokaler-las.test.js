// Rummet i 3D: kartpokalernas dokument (hittaRattPokaler/{uid}) finns, saknas eller går inte att läsa. Ett läsfel får aldrig
// se ut som en tappad pokal, varken i det egna rummet eller på besök (#1020).
// Kör: node --test test/rum3d-pokaler-las.test.js
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, fs, data, pokalrum, hamtaPokaler, flytta;
before(async () => {
  rigg = await skapaSidRigg();
  ({ fs } = rigg.data);
  data = await import("../src/data.js");
  pokalrum = await import("../src/hitta-ratt/hr-pokal-rum.js");
  ({ hamtaPokaler } = await import("../src/rum3d/rum-pokaler.js"));
  ({ flytta } = await import("../src/rum3d/rum-andra.js"));
});
const KARTA = "hrpokal-sverige-lan", SCHACK = "hrpokal-schack-damen";
const SD = {
  avatarId: "fox", avatarItems: [], ownedItems: ["soffa"], ownedCounts: {}, schack: { pokaler: { damen: 1 } },
  room: { placements: {}, tre: { v: 1, saker: { soffa: { x: 0, z: 0, r: 0 }, [KARTA]: { x: 2, z: 0, r: 0 }, [SCHACK]: { x: -2.5, z: 0, r: 0 } }, djur: {} } },
};
const dokument = (packs) => fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", "alva"), { packs });
beforeEach(async () => {
  rigg.data.sparrLas = null;
  data.clearStudentDataCache();
  pokalrum.invalideraPokaler();
  await fs.deleteDoc(fs.doc(fs.db, "hittaRattPokaler", "alva"));
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bilal"] });
  await fs.setDoc(fs.doc(fs.db, "students", "alva"), { namn: "Alva", username: "alva", classIds: ["4a"] });
  await rigg.data.satt("bilal", { avatarId: "bear", ownedItems: [], room: { placements: {} } });
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const lasfel = async (ref) => { if (ref.path.startsWith("hittaRattPokaler/")) throw new Error("nätet"); };
const FALL = [
  ["dokumentet saknas", () => {}, true],
  ["läsningen misslyckas", () => { rigg.data.sparrLas = lasfel; }, true],
  ["kartan finns i dokumentet", () => dokument({ "sverige-lan": { titel: "Sveriges län", typ: "area" } }), true],
  ["kartan är tappad", () => dokument({}), false],
];
const iScenen = (b) => b.scen.tre.saker.alla().map((o) => o.nyckel).sort();
/** Väntar tills pokalerna är lästa och rummet visar det, högst 5 sekunder. Utan svaret säger ett rum där allt står kvar ingenting. */
async function visar(b, vantat) {
  await hamtaPokaler({ sd: SD }, "alva"); // delar läsning med rummet, så rummet har också fått sitt svar
  await b.steg(0.1);
  for (let i = 0; i < 500 && iScenen(b).join() !== vantat.join(); i++) {
    await new Promise((r) => setTimeout(r, 10));
    await b.steg(1 / 60);
  }
  assert.deepEqual(iScenen(b), vantat);
}

for (const [vad, gor, kvar] of FALL) {
  const vantat = [...(kvar ? [KARTA] : []), SCHACK, "soffa"].sort();

  test(`eget rum, ${vad}: kartpokalen ${kvar ? "står kvar" : "är borta"}, schackpokalen står kvar och tre är orört`, async () => {
    await gor();
    const b = await rigg.oppna(structuredClone(SD), { uid: "alva" });
    await visar(b, vantat);
    await b.stang();
    assert.deepEqual(rigg.data.las("alva").room, SD.room);
  });

  test(`besök, ${vad}: samma sak, och en enda läsning`, async () => {
    await gor();
    await rigg.data.satt("alva", structuredClone(SD));
    fs.nollstall();
    const b = await rigg.besok("bilal", "?id=alva");
    await visar(b, vantat);
    let forsok = 0;
    pokalrum.invalideraPokaler();
    const { sparrLas } = rigg.data;
    rigg.data.sparrLas = async (ref) => { if (ref.path === "hittaRattPokaler/alva") forsok++; await sparrLas?.(ref); };
    const pokaler = await hamtaPokaler({ sd: SD }, "alva");
    assert.equal(forsok, 1);
    assert.ok(pokaler.some((p) => p.nyckel === SCHACK));
    // En ändring av något annat rör inte pokalens plats.
    const svar = flytta(SD, { nyckel: "soffa", rum: 0, plats: { x: 0, z: 1.5, r: 0 } }, { pokaler });
    assert.ok(svar.ok !== false && svar.patch, JSON.stringify(svar));
    if (kvar) assert.ok(!Object.keys(svar.patch).some((vag) => vag.includes("hrpokal")));
    assert.deepEqual(rigg.data.las("alva"), SD);
  });
}
