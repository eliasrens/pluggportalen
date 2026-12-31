// Datorn kan inte visa 3D (#1021): eleven får en vänlig ruta med vägar till shoppen och byn, och till gården när den syns.
// Med gården påslagen: gard-reserv-pa.test.js.
// Kör: node --test test/rum3d-reserv.test.js
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { GARD } from "./helpers/gard-lage.js";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg;
const { warn } = console;
before(async () => { rigg = await skapaSidRigg(); });
beforeEach(() => { console.warn = () => {}; });
afterEach(async () => {
  console.warn = warn;
  await rigg.efterVarje();
});
after(() => rigg.stada());

const VAGAR = [["Till shoppen", "#/elev/shop"], ["Till byn", "#/elev/by"], ...(GARD ? [["Till gården", "#/elev/gard"]] : [])];
const elev = () => ({ avatarId: "fox", avatarItems: [], ownedItems: ["soffa"], room: { placements: { soffa: { x: 30, y: 70 } }, tre: { v: 1, saker: { soffa: { x: 0, z: 0, r: 0 } }, djur: {} } } });
const ruta = (s) => s.rot.querySelector(".rum3d-reserv");
async function visasRuta(s) {
  for (let i = 0; i < 400 && !ruta(s); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(ruta(s), "rutan visas");
}
/** Rutan säger vad som hänt, och varje knapp leder rätt. */
async function provaRutan(s, text) {
  await visasRuta(s);
  assert.match(ruta(s).querySelector("p").textContent, text);
  assert.deepEqual(ruta(s).querySelectorAll("[data-till]").map((k) => k.textContent.replace(/^\S+ /, "")), VAGAR.map(([namn]) => namn));
  for (const [namn, adress] of VAGAR) {
    window.location.hash = "#/elev/rum";
    await s.knapp(namn, ruta(s));
    assert.equal(window.location.hash, adress);
  }
}

test("utan WebGL: rutan med knapparna, och inget av det eleven har ändras", async () => {
  const sd = elev(), s = await rigg.oppna(structuredClone(sd), { laddaScen: async () => null });
  await provaRutan(s, /går inte att visa på den här datorn. Dina saker är kvar/);
  await s.stang();
  assert.deepEqual(rigg.data.las("elev1"), sd);
});

test("three går inte att ladda: rutan, och Försök igen öppnar rummet när nätet är tillbaka", async () => {
  let natet = false, laddat = 0;
  const s = await rigg.oppna(elev(), { laddaScen: async () => {
    laddat++;
    if (!natet) throw new Error("nätet");
    return null;
  } });
  await provaRutan(s, /gick inte att öppna. Dina saker är kvar/);
  natet = true;
  await s.knapp("Försök igen");
  await visasRuta(s);
  assert.equal(laddat, 2);
  assert.match(ruta(s).textContent, /på den här datorn/, "det andra försöket, med sitt eget svar");
  assert.equal(s.rot.querySelectorAll(".rum3d-reserv").length, 1);
});

test("webbläsaren tappar grafiken: rummet byggs upp igen, och rutan kommer om det händer en gång till", async () => {
  const s = await rigg.oppna(elev()), tappa = () => s.scen.el.dispatchEvent(new rigg.Handelse("webglcontextlost"));
  const forsta = s.scen;
  tappa();
  assert.ok(!ruta(s));
  for (let i = 0; i < 1000 && s.scen === forsta; i++) await new Promise((r) => setTimeout(r, 5));
  assert.notEqual(s.scen, forsta, "en ny scen");
  tappa();
  await provaRutan(s, /orkar inte visa rummet i 3D just nu. Dina saker är kvar/);
  assert.ok(!s.rot.querySelector(".rum3d-lada"), "lådan är borta med rummet");
  await s.knapp("Försök igen");
  for (let i = 0; i < 1000 && !s.rot.querySelector(".rum3d-lada"); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(!ruta(s) && s.rot.querySelector(".rum3d-lada"), "rummet är tillbaka");
});

test("hos en klasskamrat: samma ruta, och knappen tillbaka till byn finns kvar", async () => {
  const { fs } = rigg.data;
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bilal"] });
  await fs.setDoc(fs.doc(fs.db, "students", "alva"), { namn: "Alva", username: "alva", classIds: ["4a"] });
  await fs.setDoc(fs.doc(fs.db, "students", "bilal"), { namn: "Bilal", username: "bilal", classIds: ["4a"] });
  await rigg.data.satt("alva", elev());
  await rigg.data.satt("bilal", elev());
  const b = await rigg.besok("bilal", "?id=alva", { laddaScen: async () => null });
  await provaRutan(b, /går inte att visa på den här datorn/);
  assert.ok(b.app.querySelector("#ut-btn"));
});
