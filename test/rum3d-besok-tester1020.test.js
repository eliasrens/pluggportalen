// Testarens kamratfall (#1020): varje fall i Acceptance, med exakta läsningar, noll skrivningar och orört eget rum.
// Kör: node --test test/rum3d-besok-tester1020.test.js
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, fs, data, clearClassCache;
before(async () => {
  rigg = await skapaSidRigg();
  ({ fs } = rigg.data);
  data = await import("../src/data.js");
  ({ clearClassCache } = await import("../src/data-classes.js"));
  // Riggens sessionStorage svarar samma sak vad man än skriver, och window saknar den. Ett riktigt lager för båda:
  const m = new Map();
  const lager = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
  for (const mal of [globalThis, window]) Object.defineProperty(mal, "sessionStorage", { value: lager, configurable: true, writable: true });
});
beforeEach(async () => {
  rigg.data.sparrLas = null;
  data.clearStudentDataCache();
  document.body.classList.remove("varld-lage"); // det gör routern i appen
  localStorage.clear();
  sessionStorage.clear();
  (await import("../src/hitta-ratt/hr-pokal-rum.js")).invalideraPokaler();
  await fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", "alva"), { packs: {} });
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bilal", "cleo", "utan"] });
  await fs.setDoc(fs.doc(fs.db, "students", "bilal"), { namn: "Bilal", username: "bilal", classIds: ["4a"] });
  await rigg.data.satt("bilal", structuredClone(BILAL));
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const tre = (saker = {}, djur = {}) => ({ placements: {}, tre: { v: 1, saker, djur } });
const soffa = { x: 0, z: 0, r: 0 };
const BILAL = { avatarId: "bear", avatarItems: ["keps"], ownedItems: ["keps", "stol"], coins: 7, room: { ...tre({ stol: { x: 1, z: 1, r: 0 } }), paletteId: "mint" } };

async function kamrat(sd, namn = "Alva") {
  await fs.setDoc(fs.doc(fs.db, "students", "alva"), { namn, username: "alva", classIds: ["4a"] });
  await rigg.data.satt("alva", structuredClone(sd));
}
const lagring = () => [localStorage, sessionStorage].map((l) => Array.from({ length: l.length }, (_, i) => l.key(i)).filter((k) => k !== "pp:season").map((k) => `${k}=${l.getItem(k)}`).sort()); // pp:season: datorns säsongscache
const nolla = () => { fs.nollstall(); rigg.data.lista.length = 0; };
const lasta = () => fs.rakna.logg.filter((r) => r.startsWith("las ") && r !== "las students/bilal").map((r) => r.slice(4)).sort();
const skrivna = () => fs.rakna.logg.filter((r) => !r.startsWith("las "));
const iScenen = (b) => b.scen.tre.saker.alla().map((o) => o.nyckel).sort();

/** Besöker alva och kontrollerar det som gäller för alla fall. `gor` får besöket. */
async function fall(sd, gor, { namn, laser = ["classes (1 dok)", "hittaRattPokaler/alva", "studentData/alva", "students/alva"] } = {}) {
  await kamrat(sd, namn);
  await rigg.data.loggaIn("bilal");
  data.clearStudentDataCache();
  clearClassCache(); // som när eleven inte kommer från byn: flest läsningar
  await data.getStudentData(); // byn har läst elevens egna uppgifter
  const fore = { alva: rigg.data.las("alva"), bilal: rigg.data.las("bilal"), lagring: lagring() };
  nolla();
  const b = await rigg.besok("bilal", "?id=alva");
  await b.steg?.(20); // förbi djurens och kläckningens klockor
  await gor(b);
  await b.lamna?.();
  await b.steg?.(5);
  assert.equal(fs.rakna.skriv, 0, `skrivningar: ${skrivna().join()}`);
  assert.deepEqual(rigg.data.lista, []);
  assert.deepEqual(lasta(), laser);
  assert.deepEqual({ alva: rigg.data.las("alva"), bilal: rigg.data.las("bilal"), lagring: lagring() }, fore);
}

test("ett rum", () => fall({ ownedItems: ["soffa"], room: tre({ soffa }) }, (b) => {
  assert.deepEqual(iScenen(b), ["soffa"]);
  assert.ok(!b.app.querySelector(".rum3d-rumslista"));
  assert.ok(b.rot.classList.contains("rum3d-inne"));
}));

test("flera rum: varje rum har sina möbler, sin storlek och sin väggfärg", () => fall({
  ownedItems: ["soffa", "stol", "byra", "rum-litet-1", "rum-2"],
  room: { ...tre({ soffa }), paletteId: "persika" },
  extraRooms: { 0: { ...tre({ stol: soffa }), paletteId: "mint" }, 1: { ...tre({ byra: soffa }), paletteId: "sol" } },
}, async (b) => {
  const sedda = [], skriv = b.scen.visaRum.bind(b.scen);
  b.scen.visaRum = (r) => { sedda.push([r.index, r.storlek, r.paletteId]); skriv(r); };
  for (const [nr, sak] of [[2, "stol"], [3, "byra"], [1, "soffa"]]) {
    await b.knapp(`Rum ${nr}`, b.app);
    await b.steg(2);
    assert.deepEqual(iScenen(b), [sak]);
  }
  assert.deepEqual(sedda, [[1, "litet", "mint"], [2, "normal", "sol"], [0, "normal", "persika"]]);
}));

test("litet rum: en möbel utanför det lilla golvet hålls innanför", () => fall({
  ownedItems: ["soffa", "rum-litet-1"], room: tre(), extraRooms: { 0: tre({ soffa: { x: 99, z: 99, r: 0 } }) },
}, async (b) => {
  const skriv = b.scen.visaRum.bind(b.scen);
  let rum = null;
  b.scen.visaRum = (r) => { rum = r; skriv(r); };
  await b.knapp("Rum 2", b.app);
  await b.steg(2);
  assert.equal(rum.storlek, "litet");
  for (const p of Object.values(rum.saker)) assert.ok(Math.abs(p.x) <= rum.matt.b / 2 && Math.abs(p.z) <= rum.matt.d / 2, JSON.stringify([p, rum.matt]));
}));

test("tomt rum", () => fall({ ownedItems: [], room: tre() }, (b) => {
  assert.deepEqual(iScenen(b), []);
  assert.match(b.rot.querySelector(".rum3d-besked").textContent, /inte möblerat i 3D än/);
}));

test("kamrat som bara har möblerat i 2D", () => fall({ ownedItems: ["soffa"], room: { placements: { soffa: { x: 30, y: 70 } } } }, (b) => {
  assert.deepEqual(iScenen(b), []);
  assert.match(b.rot.querySelector(".rum3d-besked").textContent, /inte möblerat i 3D än/);
}));

test("kamrat med nästan tomma uppgifter", () => fall({ coins: 0 }, (b) => assert.ok(b.rot.classList.contains("rum3d-inne"))));

const TRASIGA = {
  "tre är en text": "x", "tre är en siffra": 4, "tre är en lista": [1], "tre är null": null, "tre är tom": {},
  "saker är null": { v: 1, saker: null, djur: null }, "saker är en text": { v: 1, saker: "abc", djur: "abc" },
  "platser är skräp": { v: 1, saker: { soffa: null, "soffa#2": 5, "soffa#3": "a", "soffa#4": { x: NaN, z: Infinity, r: "n" } }, djur: { p1: null }, golv: {}, fonster: 3 },
  "på en möbel som saknas": { v: 1, saker: { soffa: { x: 0, z: 0, r: 0, pa: "borta" } }, djur: {} },
  "prototypnamn": { v: 1, saker: { constructor: soffa, toString: soffa }, djur: { constructor: soffa } },
};
for (const [namn, t] of Object.entries(TRASIGA)) {
  test(`trasigt tre: ${namn}`, () => fall({ ownedItems: ["soffa", "constructor"], room: { placements: {}, tre: t }, pets: [{ id: "p1", speciesId: "electrofox", hatchedAt: 2 }] }, (b) => {
    assert.ok(b.rot.classList.contains("rum3d-inne"));
    assert.ok(!b.app.querySelector(".rum3d-reserv"));
  }));
}

test("sak utan recept, med och utan känd katalogpost", () => fall({ ownedItems: ["framtidssak", "soffa"], room: tre({ framtidssak: soffa, soffa: { x: 2, z: 0, r: 0 } }) },
  (b) => assert.deepEqual(iScenen(b), ["framtidssak", "soffa"])));

test("låst hus: rutan, inget rum, bara de två läsningarna", () => fall({ husLast: true, ownedItems: ["soffa"], room: tre({ soffa }) }, (b) => {
  assert.ok(!b.rot, "rummet ska inte öppnas"); // aldrig equal på ett DOM-träd: felet hänger körningen
  assert.match(b.app.textContent, /hus är låst/);
  assert.equal(document.body.classList.contains("varld-lage"), false);
}, { laser: ["classes (1 dok)", "studentData/alva", "students/alva"] }));

const nekad = (vad) => async (ref) => { if (vad(ref.path)) throw Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" }); };

test("kamrat utan studentData, som reglerna nekar: rutan och inga skrivningar", async () => {
  await fs.setDoc(fs.doc(fs.db, "students", "utan"), { namn: "Utan", username: "utan", classIds: ["4a"] });
  await rigg.data.loggaIn("bilal");
  data.clearStudentDataCache();
  await data.getStudentData();
  rigg.data.sparrLas = nekad((p) => p === "studentData/utan");
  nolla();
  const b = await rigg.besok("bilal", "?id=utan");
  assert.ok(!b.rot, "rummet ska inte öppnas"); // aldrig equal på ett DOM-träd: felet hänger körningen
  assert.match(b.app.textContent, /Dörren verkar vara låst.*Utans hus är låst/s);
  assert.equal(fs.rakna.skriv, 0, skrivna().join());
  assert.equal(rigg.data.las("utan") ?? null, null);
});

test("namn med < > & och citattecken: text i rubrik, titel, rad och skylt, aldrig element", async () => {
  for (const namn of ["<b>Alva</b>", "a<b", "</h1><script>x()</script>", `"'&<>`, "<".repeat(200)]) {
    data.clearStudentDataCache();
    await kamrat({ ownedItems: ["rum-2"], room: tre(), extraRooms: { 0: tre({}, { p1: { x: 0, z: 0 } }) }, pets: [{ id: "p1", name: namn, speciesId: "electrofox", hatchedAt: 2 }] }, namn);
    const b = await rigg.besok("bilal", "?id=alva");
    assert.equal(b.app.querySelector("#vardens-namn").textContent, namn);
    await b.knapp("Rum 2", b.app);
    await b.steg(1);
    assert.deepEqual(b.rot.querySelectorAll(".rum3d-skylt").map((s) => s.textContent), [namn]);
    assert.equal(b.app.querySelectorAll("script").length + b.app.querySelectorAll("b").length, 0, namn);
    await b.lamna();
  }
});

test("tio besök i rad: inga skrivningar, inget kvar i sidan", async () => {
  await kamrat({ ownedItems: ["soffa"], room: tre({ soffa }) });
  nolla();
  for (let i = 0; i < 10; i++) {
    const b = await rigg.besok("bilal", "?id=alva");
    await b.lamna();
    assert.ok(!b.app.querySelector(".rum3d"));
  }
  assert.equal(fs.rakna.skriv, 0, skrivna().join());
});

test("efter besöket öppnas besökarens eget rum som förut", async () => {
  await kamrat({ ownedItems: ["soffa"], room: tre({ soffa }) });
  const forst = await rigg.oppna(structuredClone(BILAL), { uid: "bilal" });
  const fore = { saker: iScenen(forst), sd: rigg.data.las("bilal") };
  await forst.stang();
  sessionStorage.setItem("pp:rum3d:ljus:bilal", JSON.stringify({ kvall: false, slackta: [] }));
  const ljusFore = sessionStorage.getItem("pp:rum3d:ljus:bilal");
  const b = await rigg.besok("bilal", "?id=alva");
  await b.knapp("Kväll");
  await b.steg(2);
  await b.lamna();
  assert.equal(sessionStorage.getItem("pp:rum3d:ljus:bilal"), ljusFore, "besökarens eget ljusval rörs inte");
  nolla();
  const sen = await rigg.oppna(rigg.data.las("bilal"), { uid: "bilal" });
  await sen.steg(2);
  assert.deepEqual(iScenen(sen), fore.saker);
  assert.deepEqual(rigg.data.las("bilal"), fore.sd);
});

// Den egna klassen (main 62775724)
const byn = async (fraga, laser) => {
  await rigg.data.loggaIn("bilal");
  data.clearStudentDataCache();
  clearClassCache();
  nolla();
  const b = await rigg.besok("bilal", fraga);
  await rigg.vanta(20);
  assert.ok(!b.rot, "rummet ska inte öppnas"); // aldrig equal på ett DOM-träd: felet hänger körningen
  assert.equal(window.location.hash, "#/elev/by");
  assert.equal(fs.rakna.skriv, 0, skrivna().join());
  if (laser) assert.deepEqual(lasta(), laser);
};

test("annan klass, gammal länk med klass, okänt id och elev utan klass: till egna byn, inget om eleven läses", async () => {
  await fs.setDoc(fs.doc(fs.db, "classes", "5b"), { name: "5B", studentIds: ["dani"] });
  await rigg.data.satt("dani", { ownedItems: [], room: tre() });
  for (const fraga of ["?id=dani", "?id=dani&klass=5b", "?id=dani&klass=4a", "?id=finnsinte", "?id=../x"]) await byn(fraga, ["classes (1 dok)"]);
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva"] });
  await byn("?id=alva&klass=5b"); // besökaren står inte i någon klass
});

test("klassen går inte att läsa: till egna byn utan krasch, och nästa försök går igenom", async () => {
  await kamrat({ ownedItems: [], room: tre() });
  rigg.data.sparrLas = async (q) => { if (q.path === "classes") throw new Error("nätet"); };
  await byn("?id=alva");
  rigg.data.sparrLas = null;
  const b = await rigg.besok("bilal", "?id=alva"); // utan att cachen töms: felet får inte ligga kvar
  assert.ok(b.rot);
});

test("en elev i två klasser når kamrater i båda", async () => {
  await fs.setDoc(fs.doc(fs.db, "classes", "5b"), { name: "5B", studentIds: ["bilal", "alva"] });
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["bilal", "cleo"] });
  await kamrat({ ownedItems: [], room: tre() });
  clearClassCache();
  assert.ok((await rigg.besok("bilal", "?id=alva")).rot);
});

// Kartpokaler: det egna rummet sparar, och 2D-rummets städning
const KARTA = "hrpokal-sverige-lan", SCHACK = "hrpokal-schack-damen";
const POKALSD = {
  ownedItems: ["soffa"], schack: { pokaler: { damen: 1 } },
  room: { placements: { [KARTA]: { x: 30, y: 70 }, [SCHACK]: { x: 60, y: 70 } }, tre: { v: 1, saker: { soffa: { x: 0, z: 0, r: 0 }, [KARTA]: { x: 2, z: 0, r: 0 }, [SCHACK]: { x: -2.5, z: 0, r: 0 } }, djur: {} } },
};
const lasfel = async (ref) => { if (ref.path.startsWith("hittaRattPokaler/")) throw new Error("nätet"); };
for (const [vad, gor, kvar] of [
  ["läsfel", () => { rigg.data.sparrLas = lasfel; }, true],
  ["dokumentet saknas", () => fs.deleteDoc(fs.doc(fs.db, "hittaRattPokaler", "bilal")), true],
  ["dokument utan kartan", () => fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", "bilal"), { packs: {} }), false],
]) {
  test(`2D-städningen, ${vad}: kartan ${kvar ? "kvar" : "tas bort"}, schack kvar`, async () => {
    const { laddaHusPokaler } = await import("../src/hitta-ratt/hr-pokal-rum.js");
    await gor();
    const pl = structuredClone(POKALSD.room.placements);
    const res = await laddaHusPokaler({ uid: "bilal", rum: [pl], schack: POKALSD.schack });
    assert.deepEqual(Object.keys(pl).sort(), (kvar ? [KARTA, SCHACK] : [SCHACK]).sort());
    assert.ok(res.pokaler.has(SCHACK));
  });

  test(`eget 3D-rum som sparas, ${vad}: tre ${kvar ? "har kvar båda pokalerna" : "har kvar schackpokalen"}`, async () => {
    await gor();
    const b = await rigg.oppna(structuredClone(POKALSD), { uid: "bilal" });
    await b.gaIn();
    await b.steg(2);
    assert.deepEqual(iScenen(b), [...(kvar ? [KARTA] : []), SCHACK, "soffa"].sort());
    await b.tangent("Escape");
    nolla();
    b.objekt("soffa");
    await b.knapp("Snurra rummet åt vänster");
    const { flytta } = await import("../src/rum3d/rum-andra.js");
    const { hamtaPokaler } = await import("../src/rum3d/rum-pokaler.js");
    const pokaler = await hamtaPokaler({ sd: POKALSD }, "bilal");
    const svar = flytta(rigg.data.las("bilal"), { nyckel: "soffa", rum: 0, plats: { x: 0, z: 1.5, r: 0 } }, { pokaler });
    assert.ok(svar.patch, JSON.stringify(svar));
    for (const [vag, v] of Object.entries(svar.patch)) await fs.updateDoc(fs.doc(fs.db, "studentData", "bilal"), { [vag]: v });
    await b.stang();
    const saker = rigg.data.las("bilal").room.tre.saker;
    assert.deepEqual(saker[SCHACK], POKALSD.room.tre.saker[SCHACK]);
    if (kvar) assert.deepEqual(saker[KARTA], POKALSD.room.tre.saker[KARTA]);
  });
}
