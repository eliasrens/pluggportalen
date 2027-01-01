// Besöket hos en klasskamrat i 3D (#1020): den riktiga pages-klasskamrat.js och besok-sida.js i node, mot minnes-Firestore som
// räknar varje läsning och skrivning. Reglerna prövas i firestore-rules-rum3d-besok.test.js.
// Kör: node --test test/rum3d-besok.test.js
import { after, afterEach, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg, fs, data, clearClassCache;
before(async () => {
  rigg = await skapaSidRigg();
  ({ fs } = rigg.data);
  data = await import("../src/data.js");
  ({ clearClassCache } = await import("../src/data-classes.js"));
});
beforeEach(async () => {
  rigg.data.sparrLas = null;
  delete globalThis.__PP_MELLAN_KLASSER;
  data.clearStudentDataCache();
  (await import("../src/hitta-ratt/hr-pokal-rum.js")).invalideraPokaler();
  await fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", "alva"), { packs: {} });
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bilal", "cleo", "utan"] });
  await fs.setDoc(fs.doc(fs.db, "students", "bilal"), { namn: "Bilal", username: "bilal", classIds: ["4a"] });
  await rigg.data.satt("bilal", structuredClone(BILAL));
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const DYGN = 86400000, MELLAN = { grannbyar: true, besok: true };
const BILAL = {
  avatarId: "bear", avatarItems: ["keps"], ownedItems: ["keps", "soffa"], ownedCounts: {}, coins: 7,
  room: { placements: {}, tre: { v: 1, saker: { soffa: { x: 1, z: 1, r: 0 } }, djur: {} } },
};
const tre = (saker = {}, djur = {}, mer = {}) => ({ placements: {}, tre: { v: 1, saker, djur, ...mer } });
/** Alva har allt som eleven själv hade kunnat göra något med: mat, hungriga djur, ett färdigt ägg, en gåva, lampor och en TV. */
const alva = () => ({
  avatarId: "fox", avatarItems: [], ownedCounts: {}, coins: 99, xp: 1234, husLast: false, appleCount: 5, matTugg: { "mat-pizza": 1 },
  ownedItems: ["soffa", "lampa", "tv", "matbord", "mat-pizza", "byra", "stol", "rum-2", "rum-litet-1"],
  room: { ...tre({ soffa: { x: -1, z: 1.75, r: 0 }, lampa: { x: -2.75, z: 0.25, r: 0 }, "mat-pizza": { x: 0, z: -0.25, r: 0 } }, { "hund#1": { x: 2, z: 1 }, p2: { x: 2, z: -1 } }), paletteId: "persika" },
  extraRooms: { 0: { ...tre({ byra: { x: 0, z: -1, r: 0 } }, { p1: { x: 1, z: 1 }, "animal_cow#1": { x: -1, z: 1 } }), paletteId: "mint" }, 1: tre({ stol: { x: 1, z: 0, r: 0 } }) },
  floorApples: [{ id: "a1", x: 50, y: 80, room: 1 }],
  roomAnimals: [{ uid: "hund#1", id: "hund", name: "Hemlisen", pos: { x: 50, y: 80 }, stowed: false }],
  pets: [
    { id: "p1", name: "Gnistan", eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 1, feedCount: 0, pos: { x: 40, y: 80 } },
    { id: "p2", name: null, eggBoughtAt: Date.now() - 9 * DYGN, speciesId: null, hatchedAt: null, stage: 0, feedCount: 0, pos: { x: 60, y: 80 } },
  ],
  farm: { gardenTier: 1, barnLevel: 1, inventoryHarvest: { crop_clover: 4 }, animals: [{ uid: "animal_cow#1", id: "animal_cow", name: "Rosahemlis", trivsel: 100 }], placedAnimals: [] },
});
async function kamrat(sd, namn = "Alva") {
  await fs.setDoc(fs.doc(fs.db, "students", "alva"), { namn, username: "alva", classIds: ["4a"] });
  await rigg.data.satt("alva", structuredClone(sd));
}
const nolla = () => { fs.nollstall(); rigg.data.lista.length = 0; };
const skrivet = () => [...fs.rakna.logg.filter((r) => !r.startsWith("las ")), ...rigg.data.lista.map((f) => Object.keys(f).join())];
const lasningar = () => fs.rakna.logg.filter((r) => r.startsWith("las ")).map((r) => r.slice(4)).sort();
const besked = (b) => b.rot.querySelector(".rum3d-besked").textContent;
const tips = (b) => (b.rot.querySelector(".rum3d-anvand")?.hidden === false ? b.rot.querySelector(".rum3d-gor").textContent : null);
const iScenen = (b) => b.scen.tre.saker.alla().map((o) => o.nyckel).sort();
const skyltar = (b) => b.rot.querySelectorAll(".rum3d-skylt").map((s) => s.textContent).sort();
const bredvid = (b, nyckel) => () => b.objekt(nyckel).grupp.position;

test("ett helt besök skriver ingenting: soffa, lampa, mat, djur, ägg, dörrar, kväll, väntan och hem igen", async () => {
  await kamrat(alva());
  // Eget rum först, som eleven gör: det som ligger kvar i E-registret eller i en kö ska inte nå kamraten.
  const eget = await rigg.oppna(structuredClone(BILAL), { uid: "bilal" });
  await eget.gaIn();
  await eget.stang();
  const fore = { alva: rigg.data.las("alva"), bilal: rigg.data.las("bilal") };
  nolla();
  const b = await rigg.besok("bilal", "?id=alva"), sett = new Set();
  const minns = () => { const t = tips(b); if (t) sett.add(t); };
  assert.deepEqual(iScenen(b), ["djur:hund~1", "djur:p2", "lampa", "mat-pizza", "soffa"]);

  await b.gaTill(bredvid(b, "lampa"), () => tips(b) === "släck lampan");
  await b.tangent("e");
  await b.steg(0.2);
  assert.equal(tips(b), "tänd lampan", "lampan går att släcka");
  await b.gaTill(bredvid(b, "soffa"), () => (minns(), tips(b) === "sätt dig"));
  await b.tangent("e");
  await b.steg(0.2);
  assert.equal(tips(b), "res dig");
  await b.tangent("e");
  for (const nyckel of ["mat-pizza", "djur:p2", "djur:hund~1"]) {
    const nara = () => { minns(); const p = b.figur.position, m = bredvid(b, nyckel)(); return Math.hypot(p.x - m.x, p.z - m.z) < 1; };
    await b.gaTill(bredvid(b, nyckel), nara);
    await b.tangent("e");
    await b.steg(0.3);
    minns();
  }
  await b.knapp("Kväll");
  await b.tangent("Escape");
  assert.ok(b.rot.classList.contains("rum3d-inne"), "det finns ingen möblering att gå ut till");

  // Genom dörren till rum 2: den sitter på höger vägg.
  const dorr = b.scen.tre.fast["dorr-nasta"].grupp.position;
  await b.gaTill(() => ({ x: dorr.x + 0.5, z: dorr.z }), () => iScenen(b).includes("byra"));
  assert.deepEqual(iScenen(b), ["byra", "djur:animal_cow~1", "djur:p1"]);
  await b.steg(45); // hungriga djur, mat på golvet och en gåva. Kläckningen går var 15:e sekund hos ägaren
  minns();
  await b.knapp("Rum 3", b.app);
  await b.steg(1);
  assert.deepEqual(iScenen(b), ["stol"]);
  await b.steg(1);
  await b.lamna();
  document.visibilityState = "hidden";
  document.dispatchEvent?.({ type: "visibilitychange" });
  await b.steg(5);

  assert.deepEqual(skrivet(), []);
  assert.deepEqual({ alva: rigg.data.las("alva"), bilal: rigg.data.las("bilal") }, fore);
  assert.deepEqual([...sett].filter((t) => !/lampan|dig|gå till rum/.test(t)), [], "inget att göra med maten, djuren eller ägget");
  // Räknaren räknar: en riktig skrivning syns.
  await data.saveRoom({ paletteId: "sol" }, "bilal");
  assert.ok(skrivet().length > 0);
});

test("besöket läser det som 2D-sidan läste, också när eleven nyss har sparat i sitt eget rum", async () => {
  await kamrat(alva());
  await rigg.data.loggaIn("bilal");
  data.clearStudentDataCache();
  await data.getStudentData(); // sidomenyn, någon gång innan
  data.invalidateStudentData("bilal"); // eleven möblerade
  clearClassCache(); // som när eleven inte kommer från byn: flest läsningar
  nolla();
  const b = await rigg.besok("bilal", "?id=alva");
  await b.steg(5);
  const utan = lasningar().filter((r) => r !== "students/bilal"); // riggens inloggning
  assert.deepEqual(utan, ["classes (1 dok)", "hittaRattPokaler/alva", "studentData/alva", "students/alva"]);
  await b.lamna();
  // Webbläsaren laddades om mitt i besöket: då är elevens egen figur inte läst än.
  data.clearStudentDataCache();
  nolla();
  await rigg.besok("bilal", "?id=alva");
  assert.deepEqual(lasningar().filter((r) => r.startsWith("studentData/")), ["studentData/alva", "studentData/bilal"]);
  assert.deepEqual(skrivet(), []);
});

test("figuren är besökarens, i egna kläder, och kamratens figur syns bredvid", async () => {
  await kamrat(alva());
  const b = await rigg.besok("bilal", "?id=alva");
  assert.equal(data.minSenasteData().avatarId, "bear");
  assert.equal(b.app.querySelector("#vardens-namn").textContent, "Alva");
  const { avatarMarkup } = await import("../src/avatars.js");
  const skrift = (e) => [e.tagName, ...["class", "d", "src", "fill"].map((a) => e.getAttribute(a)), e.children.map(skrift)].join();
  const rav = document.createElement("div");
  rav.innerHTML = avatarMarkup("fox", []);
  assert.ok(rav.children.length && skrift(b.app.querySelector(".rum3d-vard")).includes(rav.children.map(skrift).join()));
  await rigg.data.loggaIn("alva");
  assert.equal(data.minSenasteData(), null, "nästa elev på datorn får aldrig förra elevens figur");
});

test("ingen låda, ingen möblering och ingen länk till shoppen", async () => {
  await kamrat({ ownedItems: ["soffa"], room: tre({ soffa: { x: 0, z: 0, r: 0 } }) });
  const b = await rigg.besok("bilal", "?id=alva");
  assert.ok(!b.app.querySelector(".rum3d-lada"));
  assert.ok(!b.app.querySelector(".rum3d-djur"));
  assert.ok(!b.app.querySelector(".rum3d-fler"));
  assert.doesNotMatch(b.app.textContent, /Möblera|Ångra|Lägg i lådan|Vrid|Sköt om|Mitt rum/);
  assert.match(b.app.querySelector("#rum-titel").textContent, /Alvas rum/);
  assert.match(besked(b), /Du kan inte ändra något/);
});

test("namnskyltarna: djurets namn eller art, och aldrig hur djuren mår eller vad vanliga djur heter", async () => {
  await kamrat(alva());
  const b = await rigg.besok("bilal", "?id=alva");
  assert.deepEqual(skyltar(b), ["Hundvalp", "ruvar…"]);
  await b.knapp("Rum 2", b.app);
  await b.steg(1);
  assert.deepEqual(skyltar(b), ["Gnistan", "Ko"]);
  assert.doesNotMatch(b.app.textContent, /emlis|99|1234|🎁|😊|✏️/);
});

test("ett rum, tomt rum och en kamrat som inte har möblerat i 3D", async () => {
  await kamrat({ ownedItems: ["soffa"], room: { placements: { soffa: { x: 30, y: 70 } }, paletteId: "mint" } });
  let b = await rigg.besok("bilal", "?id=alva");
  assert.equal(besked(b), "Alva har inte möblerat i 3D än. Titta in en annan gång! 🙂");
  await b.steg(8);
  assert.match(besked(b), /inte möblerat i 3D än/, "raden står kvar");
  assert.equal(b.scen.tre.saker.alla().length, 0);
  await b.lamna();
  data.clearStudentDataCache();
  await kamrat({ ownedItems: ["soffa", "rum-2"], room: tre({ soffa: { x: 0, z: 0, r: 0 } }) });
  b = await rigg.besok("bilal", "?id=alva");
  await b.knapp("Rum 2", b.app);
  await new Promise((r) => setTimeout(r, 6100)); // beskedet om rumsbytet
  await b.steg(0.1);
  assert.equal(besked(b), "Rum 2 är fortfarande tomt. 🕸️");
});

test("trasigt `tre`, okända saker och uppgifter som saknas: rummet öppnas ändå", async () => {
  const fall = [
    {}, { room: null, extraRooms: 7, ownedItems: ["rum-2"] }, { ownedItems: ["soffa"], room: { tre: "trasig" } },
    { ownedItems: ["soffa"], pets: [null], roomAnimals: "nej", room: tre({ soffa: { x: "a", z: 0 }, "fel nyckel!": { x: 0, z: 0 } }, { borta: { x: 0, z: 0 } }, { golv: 5, fonster: [] }) },
    { ownedItems: ["soffa"], room: tre({ soffa: { x: 0, z: 0, r: 0 } }, {}, { v: 99 }) },
  ];
  for (const sd of fall) {
    data.clearStudentDataCache();
    await kamrat(sd);
    const b = await rigg.besok("bilal", "?id=alva");
    assert.ok(b.rot.classList.contains("rum3d-inne"), JSON.stringify(sd));
    await b.lamna();
  }
  data.clearStudentDataCache();
  await kamrat({ ownedItems: ["framtidssak"], room: tre({ framtidssak: { x: 0, z: 0, r: 0 }, soffa: { x: 2, z: 0, r: 0 } }) });
  const b = await rigg.besok("bilal", "?id=alva");
  assert.deepEqual(iScenen(b), ["framtidssak"], "saken utan recept syns. Soffan som kamraten inte äger gör det inte");
});

test("en pokal syns bara när listan säger att kamraten har den", async () => {
  const sd = { ownedItems: [], room: tre({ "hrpokal-sverige-lan": { x: 0, z: 0, r: 0 } }) };
  await kamrat(sd);
  let b = await rigg.besok("bilal", "?id=alva");
  assert.deepEqual(iScenen(b), [], "tappad pokal");
  await b.lamna();
  await fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", "alva"), { packs: { "sverige-lan": { titel: "Sveriges län", typ: "area" } } });
  (await import("../src/hitta-ratt/hr-pokal-rum.js")).invalideraPokaler();
  b = await rigg.besok("bilal", "?id=alva");
  assert.deepEqual(iScenen(b), ["hrpokal-sverige-lan"]);
});

test("ett rum där det inte går att stå: besökaren tittar in uppifrån och kan gå till nästa", async () => {
  const { harPlats } = await import("../src/rum3d/rum-inne.js"), { lasRum3d } = await import("../src/rum3d/rum-data.js");
  const soffor = {};
  let n = 0;
  for (let x = -1.5; x <= 1.5; x += 0.5) for (let z = -2.5; z <= 2.5; z += 0.5) if (n < 60) soffor[n++ ? `soffa#${n}` : "soffa"] = { x, z, r: 0 };
  const sd = { ownedItems: ["soffa", "rum-litet-1"], ownedCounts: { soffa: 99 }, room: tre(), extraRooms: { 0: tre(soffor) } };
  assert.equal(harPlats(lasRum3d(sd).rum[1]), false, "testets rum är fullt");
  await kamrat(sd);
  const b = await rigg.besok("bilal", "?id=alva");
  const dorr = b.scen.tre.fast["dorr-nasta"].grupp.position;
  await b.gaTill(() => ({ x: dorr.x + 0.5, z: dorr.z }), () => iScenen(b).length > 0);
  await b.steg(0.5);
  assert.equal(b.rot.classList.contains("rum3d-inne"), false);
  assert.match(besked(b), /fullt av saker/);
  await b.knapp("Gå in i rummet");
  assert.match(besked(b), /fullt av saker/);
  await b.knapp("Rum 1", b.app);
  for (let i = 0; i < 200 && !b.rot.classList.contains("rum3d-inne"); i++) await new Promise((r) => setTimeout(r, 2));
  assert.ok(b.rot.classList.contains("rum3d-inne"));
  await b.steg(1);
});

test("namn med tecken som < visas som text överallt", async () => {
  const elak = `<img src=x onerror="alert(1)">`;
  const sd = { ownedItems: [], room: tre(), pets: [{ id: "p1", name: elak, eggBoughtAt: 1, speciesId: "electrofox", hatchedAt: 2, stage: 1, pos: { x: 1, y: 1 } }] };
  await kamrat(sd, elak);
  let b = await rigg.besok("bilal", "?id=alva");
  const inga = () => assert.equal(b.app.querySelectorAll("[onerror]").length, 0);
  inga();
  assert.equal(b.app.querySelector("#vardens-namn").textContent, elak);
  assert.ok(b.app.querySelector("#rum-titel").textContent.startsWith(elak));
  assert.ok(besked(b).startsWith(elak));
  await b.lamna();
  for (const husLast of [true, false]) {
    data.clearStudentDataCache();
    await kamrat({ ...sd, husLast, room: tre({}, { p1: { x: 0, z: 0 } }) }, elak);
    b = await rigg.besok("bilal", "?id=alva");
    inga();
    if (!husLast) assert.deepEqual(skyltar(b), [elak]);
    else assert.match(b.app.textContent, /&lt;img src=x/);
  }
});

const nekad = (vad) => async (ref) => { if (vad(ref.path)) throw Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" }); };
test("låst hus och nekad läsning: samma vänliga ruta, och tillbaka till rätt by", async () => {
  await kamrat({ ...alva(), husLast: true });
  nolla();
  let b = await rigg.besok("bilal", "?id=alva");
  assert.ok(!b.rot, "inget 3D-rum");
  assert.match(b.app.textContent, /Alvas hus är låst.*Kika in en annan gång/s);
  data.clearStudentDataCache();
  rigg.data.sparrLas = nekad((p) => p === "studentData/alva");
  globalThis.__PP_MELLAN_KLASSER = MELLAN; // annars räknas inte ?klass=
  for (const [fraga, by] of [["?id=alva", "#/elev/by"], ["?id=alva&klass=5b", "#/elev/grannby?id=5b"]]) {
    b = await rigg.besok("bilal", fraga);
    assert.ok(!b.rot, "inget 3D-rum");
    assert.match(b.app.textContent, /Dörren verkar vara låst.*Alvas hus är låst/s);
    b.app.querySelector("#to-klass").dispatchEvent(new rigg.Handelse("click"));
    assert.equal(window.location.hash, by);
  }
  rigg.data.sparrLas = nekad((p) => /alva$/.test(p));
  b = await rigg.besok("bilal", "?id=alva");
  assert.match(b.app.textContent, /Huset är låst just nu/);
  assert.deepEqual(skrivet(), []);
});

test("sidomenyn ritas för ett besök, ett låst hus och en nekad läsning, också när besöket är det första som öppnas", async () => {
  const meny = async (sd, sparr = null, o = {}) => {
    await kamrat(sd);
    data.clearStudentDataCache();
    rigg.data.sparrLas = sparr;
    rigg.menyer.length = 0;
    await rigg.besok("bilal", "?id=alva", o);
    return [...rigg.menyer];
  };
  const ett = ["#/elev/klasskamrat?id=alva"];
  assert.deepEqual(await meny(alva()), ett);
  assert.deepEqual(await meny({ ...alva(), husLast: true }), ett);
  assert.deepEqual(await meny(alva(), async (ref) => { if (/alva$/.test(ref.path)) throw Object.assign(new Error("nej"), { code: "permission-denied" }); }), ett);
});

test("knappen leder till klassbyn, och från en grannby är rummet detsamma i 3D men knappen leder tillbaka dit", async () => {
  await kamrat(alva());
  const b = await rigg.besok("bilal", "?id=alva");
  b.app.querySelector("#ut-btn").dispatchEvent(new rigg.Handelse("click"));
  assert.equal(window.location.hash, "#/elev/by");
  globalThis.__PP_MELLAN_KLASSER = MELLAN;
  const granne = await rigg.besok("bilal", "?id=alva&klass=5b");
  assert.ok(granne.rot, "3D-rummet");
  assert.equal(granne.app.querySelector("#vardens-namn").textContent, "Alva");
  assert.match(granne.app.querySelector("#ut-btn").textContent, /Till klassens by/);
  granne.app.querySelector("#ut-btn").dispatchEvent(new rigg.Handelse("click"));
  assert.equal(window.location.hash, "#/elev/grannby?id=5b");
});

const las = (vad, svar) => async (ref) => { if (ref.path === vad) { await new Promise((r) => setTimeout(r, 60)); svar?.(); } };
test("eleven hinner gå vidare medan kamraten läses: det gamla besöket ritar inget", async () => {
  const { pageElevKlasskamrat } = await import("../src/pages-klasskamrat.js");
  const nekas = () => { throw Object.assign(new Error("nej"), { code: "permission-denied" }); };
  const trasig = () => { throw new Error("nätet"); };
  await kamrat(alva());
  for (const [vad, husLast, svar] of [["ett öppet hus", false], ["ett låst hus", true], ["nekad läsning", false, nekas], ["ett fel", false, trasig]]) {
    await rigg.data.satt("alva", { ...alva(), husLast });
    await rigg.data.loggaIn("bilal");
    data.clearStudentDataCache();
    rigg.data.sparrLas = las("studentData/alva", svar);
    document.body.classList.remove("varld-lage"); // routern
    window.location.hash = "#/elev/klasskamrat?id=alva";
    const besoket = pageElevKlasskamrat();
    window.location.hash = "#/elev/by";
    rigg.app.textContent = "byn";
    await besoket;
    assert.equal(rigg.app.textContent, "byn", vad);
    assert.equal(document.body.classList.contains("varld-lage"), false, vad);
  }
});

test("eleven byter till en annan kamrat medan den första läses: den sista visas", async () => {
  const { pageElevKlasskamrat } = await import("../src/pages-klasskamrat.js");
  await rigg.data.loggaIn("bilal");
  await fs.setDoc(fs.doc(fs.db, "students", "alva"), { namn: "Alva", username: "alva", classIds: ["4a"] });
  await fs.setDoc(fs.doc(fs.db, "students", "cleo"), { namn: "Cleo", username: "cleo", classIds: ["4a"] });
  await rigg.data.satt("cleo", { ownedItems: [], room: tre() });
  await rigg.data.satt("alva", alva());
  data.clearStudentDataCache();
  rigg.data.sparrLas = las("studentData/alva");
  window.location.hash = "#/elev/klasskamrat?id=alva";
  const forsta = pageElevKlasskamrat();
  const b = await rigg.besok("bilal", "?id=cleo");
  await forsta;
  await b.steg(0.1);
  assert.equal(b.app.querySelector("#vardens-namn").textContent, "Cleo");
  assert.equal(b.app.querySelectorAll(".rum3d-besok").length, 1);
});

test("går 3D inte att visa får besökaren en vänlig ruta och kan försöka igen", async () => {
  await kamrat(alva());
  const { warn } = console;
  console.warn = () => {};
  const b = await rigg.besok("bilal", "?id=alva", { laddaScen: async () => null });
  await rigg.vanta();
  assert.match(b.rot.querySelector(".rum3d-reserv").textContent, /går inte att visa på den här datorn/);
  globalThis.__besokScen = async () => { throw new Error("nätet"); };
  await b.knapp("Försök igen");
  await rigg.vanta();
  console.warn = warn;
  assert.match(b.rot.querySelector(".rum3d-reserv").textContent, /gick inte att öppna/);
});

test("besöket laddar aldrig filerna som sparar, matar, döper eller kläcker", () => {
  const rum = new URL("../src/rum3d/", import.meta.url), sedda = new Set(), ko = ["besok-sida.js", "rum-pokaler.js"].map((f) => new URL(f, rum).href); // det pages-klasskamrat.js laddar
  while (ko.length) {
    const fil = ko.pop();
    if (sedda.has(fil)) continue;
    sedda.add(fil);
    const kod = readFileSync(new URL(fil), "utf8").replace(/^\s*(\/\/|\*|\/\*).*$/gm, "");
    for (const [, , sokvag] of kod.matchAll(/(from|import|import\()\s*["'](\.[^"']+)["']/g)) {
      const nasta = new URL(sokvag, fil).href;
      if (nasta.startsWith(rum.href) && existsSync(new URL(nasta))) ko.push(nasta);
    }
  }
  const namn = [...sedda].map((f) => f.slice(rum.href.length));
  assert.ok(namn.includes("rum-inne.js") && namn.includes("djur-liv.js"), "grafen följs");
  for (const fil of ["rum-spara.js", "rum-ko.js", "rum-kvar.js", "rum-sida.js", "rum-mat.js", "rum-lada-vy.js", "djur-sida.js", "djur-vard.js", "djur-klack.js", "djur-gard.js", "djur-mat.js"]) assert.ok(!namn.includes(fil), fil);
});

test("meddelandet står bredvid kortet med kamratens namn, på stor skärm och på telefon", () => {
  const css = readFileSync(new URL("../src/styles/65-rum-3d.css", import.meta.url), "utf8");
  const kort = [...css.matchAll(/\.rum3d-vard \{[^}]*?left: (\d+)px;[^}]*?max-width: (\d+)px/g)].map(([, left, bredd]) => +left + +bredd);
  const text = [...css.matchAll(/\.rum3d-besok \.rum3d-besked \{ left: (\d+)px/g)].map(([, left]) => +left);
  assert.deepEqual([kort.length, text.length], [2, 2]);
  kort.forEach((slut, i) => assert.ok(text[i] >= slut, `meddelandet börjar vid ${text[i]}, kortet slutar vid ${slut}`));
});
