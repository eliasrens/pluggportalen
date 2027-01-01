// Figurerna i 3D (#1048): kläderna byggs i steg med en paus emellan, och byts på en gång när allt är klart. Testet släpper fram
// bildrutorna en i taget, och kan göra något annat med figuren i varje paus.
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { byggGeo, dela } from "../src/figur3d/bygg.js";
import { skapaFigur } from "../src/figur3d/figur3d.js";
import { medUppstick } from "../src/figur3d/genom.js";
import { medDetalj } from "../src/figur3d/nat.js";
import { REGISTER } from "../src/figur3d/register.js";
import { raknande, rigg, ritas } from "./helpers/figur3d-rigg.js";

let T;
before(async () => { T = await rigg(); });

const FEM = ["jul-tomtesack", "jul-luciakrona", "jul-rosiga-kinder", "parlhalsband", "ballong"], ANDRA = ["cape", "keps", "halsduk"];
const TAK = 60; // så många pauser får ett bygge högst ta

/** Bildrutorna kommer bara när testet säger till. Reservtimern i paus() står still. */
function rutor(t) {
  const fore = globalThis.requestAnimationFrame, ko = [];
  globalThis.requestAnimationFrame = (fn) => ko.push(fn);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => { if (fore) globalThis.requestAnimationFrame = fore; else delete globalThis.requestAnimationFrame; });
  const lugn = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => { setImmediate(r); }); };
  return {
    ko, lugn,
    async nasta() { for (const fn of ko.splice(0)) fn(0); await lugn(); },
    /** Släpper rutor tills löftet är klart. → antalet rutor */
    async tills(lofte, iPausen = () => {}) {
      let klart = false;
      lofte.then(() => { klart = true; }, () => { klart = true; });
      await lugn();
      for (let n = 0; ; n++) {
        if (klart) return n;
        assert.ok(n < TAK, "bygget blir aldrig klart");
        assert.ok(ko.length, "bygget väntar på något annat än en bildruta");
        await iPausen(n);
        await this.nasta();
      }
    },
  };
}

/** Registret, med en logg över vems former som byggs. */
function loggat() {
  const logg = [], minne = new Map();
  const lador = (ut) => Object.fromEntries(Object.entries(ut).map(([id, ladda]) => [id, async () => {
    const { recept } = await ladda();
    if (!minne.has(id)) minne.set(id, { ...recept, delar: (...a) => { logg.push(id); return recept.delar(...a); } });
    return { recept: minne.get(id) };
  }]));
  return { logg, figurer: lador(REGISTER.figurer), plagg: lador(REGISTER.plagg) };
}

const talen = (geo) => {
  const h = createHash("sha1");
  for (const [namn, { array, itemSize }] of [...Object.entries(geo.attributes), ["index", geo.index]]) {
    h.update(`${namn} ${itemSize} ${array.constructor.name} ${array.length}`).update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
  }
  return `${h.digest("hex")} ${geo.drawRange.count}`;
};
/** Allt som syns, som en rad text. */
const avbild = (f) => {
  const ut = [];
  f.grupp.traverseVisible((o) => { if (o.isSkinnedMesh) ut.push(`${o.name} ${talen(o.geometry)}`); });
  return ut.sort().join("\n");
};
/** Hur figuren ser ut när den är färdig, byggd utan störningar. */
async function facit(r, val) {
  const f = skapaFigur(T, val);
  await r.tills(f.klar);
  const ut = avbild(f);
  f.slapp();
  return ut;
}

test("inget steg bygger mer än kroppen eller ett plagg, och kroppen byggs inte om vid ett klädbyte", async (t) => {
  for (const avatarId of ["fox", "unicorn"]) {
    const r = rutor(t), reg = loggat(), f = skapaFigur(T, { avatarId, avatarItems: FEM, register: reg });
    const steg = [], las = () => { steg.push(reg.logg.splice(0)); };
    await r.tills(f.klar, las);
    las();
    for (const s of steg) assert.ok(s.length <= 1, `${avatarId}: ${s.join(" och ")} i samma steg`);
    assert.deepEqual([...new Set(steg.flat())].sort(), [avatarId, ...FEM].sort());
    await r.tills(f.kla(["keps", "parlhalsband"]), las);
    las();
    assert.deepEqual(steg.flat().slice(-2).sort(), ["keps", "parlhalsband"]);
    assert.ok(steg.at(-1).length <= 1);
    f.slapp();
    t.mock.timers.reset();
  }
});

test("geometrin är densamma som när allt byggs i ett svep", async () => {
  for (const [avatarId, plagg, enkel] of [["fox", FEM, false], ["unicorn", ["cape", "strahatt", "ballong"], false], ["koala", ["hw-vampyrmantel", "strahatt", "halsduk"], true], ["penguin", [], false], ["robot", ["keps", "myst-fevingar"], true]]) {
    const { recept } = await REGISTER.figurer[avatarId](), { matt } = recept, klader = await Promise.all(plagg.map(async (id) => ({ id, ...(await REGISTER.plagg[id]()).recept })));
    const svep = medDetalj(enkel ? 0.5 : 1, () => {
      const kropp = recept.delar(matt), sallskap = { figur: recept, klader };
      return { kropp: [...kropp.filter((d) => !d.uppstick), ...kropp.filter((d) => d.uppstick)], ...dela(klader.flatMap((p) => (p.plats === "hatt" ? medUppstick(recept, p, matt) : p.delar(matt, sallskap)))) };
    });
    const nummer = Object.fromEntries(Object.keys(matt.leder).map((led, i) => [led, i])), f = skapaFigur(T, { avatarId, avatarItems: plagg, enkel });
    await f.klar;
    const syns = {};
    f.grupp.traverse((o) => { if (o.isSkinnedMesh) syns[o.name] = o; });
    for (const [namn, delar] of [["kropp", svep.kropp], ["klader", svep.tata], ["genom", svep.genom]]) {
      assert.equal(!!syns[namn], !!delar.length, `${avatarId}: ${namn}`);
      if (!delar.length) continue;
      const geo = byggGeo(T, delar, nummer, matt.golv);
      geo.drawRange.count = syns[namn].geometry.drawRange.count;
      assert.equal(talen(syns[namn].geometry), talen(geo), `${avatarId}: ${namn}`);
      assert.equal(syns[namn].skeleton.bones.every((ben, i) => nummer[ben.name] === i), true, "lederna har samma nummer i skelettet");
    }
    f.slapp();
  }
});

test("ett halvfärdigt byte syns aldrig: inget före första bygget, och sedan de gamla kläderna tills alla nya är klara", async (t) => {
  const r = rutor(t), f = skapaFigur(T, { avatarId: "cat", avatarItems: FEM });
  await r.tills(f.klar, () => { assert.deepEqual(ritas(f), [], "figuren visas inte utan sina plagg"); assert.equal(f.stega(0.1), false); });
  for (const gor of [() => f.kla(ANDRA), () => f.kla([]), () => f.kla(FEM), () => f.satEnkel(true), () => f.satEnkel(false)]) {
    const fore = avbild(f), rutorna = await r.tills(gor(), () => { f.stega(0.1); assert.equal(avbild(f), fore); });
    assert.ok(rutorna >= 1, "bygget släpper fram minst en bildruta");
    assert.notEqual(avbild(f), fore);
    assert.equal(f.stega(0.1), true, "bilden behöver ritas om");
  }
  f.slapp();
});

test("ett nytt kla() i vilken paus som helst: det sista valet vinner, det gamla bygget avbryts och inget läcker", async (t) => {
  const r = rutor(t), ratt = await facit(r, { avatarId: "fox", avatarItems: ANDRA });
  for (const forsta of [true, false]) for (let paus = 0, langst = 1; paus < langst; paus++) {
    const { T: R, kvar } = raknande(T), reg = loggat(), f = skapaFigur(R, { avatarId: "fox", avatarItems: forsta ? FEM : [], register: reg });
    if (!forsta) await r.tills(f.klar);
    const gammalt = forsta ? f.klar : f.kla(FEM);
    let nytt = null;
    const antal = await r.tills(gammalt, (n) => {
      if (n !== paus) return;
      reg.logg.length = 0;
      nytt = f.kla(ANDRA);
      assert.equal(f.klar, nytt);
    });
    if (!nytt) { assert.ok(paus > 5, "alla pauser är prövade"); f.slapp(); break; }
    langst = paus + 2;
    assert.ok(antal > paus);
    for (const lofte of [gammalt, nytt]) assert.deepEqual(await lofte, { visas: true, saknas: [] });
    assert.deepEqual(reg.logg.filter((id) => FEM.includes(id)), [], `paus ${paus}: det gamla bygget fortsatte`);
    assert.equal(avbild(f), ratt, `paus ${paus}`);
    f.slapp();
    assert.equal(kvar(), 0);
  }
});

test("ett nytt kla() med ett plagg som saknas i 3D gömmer figuren, och det gamla bygget tar inte fram den igen", async (t) => {
  t.mock.method(console, "warn", () => {});
  const r = rutor(t), f = skapaFigur(T, { avatarId: "fox" });
  await r.tills(f.klar);
  const gammalt = f.kla(FEM);
  await r.lugn();
  await r.nasta();
  const nytt = f.kla(["finns-inte"]);
  await r.tills(gammalt);
  for (const lofte of [gammalt, nytt]) assert.deepEqual(await lofte, { visas: false, saknas: ["finns-inte"] });
  assert.deepEqual(ritas(f), []);
  assert.deepEqual(await (f.satEnkel(true)), { visas: false, saknas: ["finns-inte"] }, "den enklare formen visar den inte heller");
  assert.deepEqual(ritas(f), []);
  f.slapp();
});

test("slapp() i vilken paus som helst: inget byggs efteråt och inget läcker", async (t) => {
  const r = rutor(t);
  for (const forsta of [true, false]) for (let paus = 0, langst = 1; paus < langst; paus++) {
    const { T: R, kvar } = raknande(T), reg = loggat(), scen = new T.Group(), f = skapaFigur(R, { avatarId: "cat", avatarItems: forsta ? FEM : ["keps"], register: reg });
    scen.add(f.grupp);
    if (!forsta) await r.tills(f.klar);
    const lofte = forsta ? f.klar : f.kla(FEM);
    let slappt = false;
    await r.tills(lofte, (n) => { if (n === paus) { f.slapp(); slappt = true; reg.logg.length = 0; } });
    if (!slappt) { assert.ok(paus > 5); f.slapp(); break; }
    langst = paus + 2;
    assert.deepEqual(await lofte, { visas: false, saknas: [] });
    assert.deepEqual(reg.logg, []);
    assert.equal(r.ko.length, 0, "inget väntar på fler bildrutor");
    assert.equal(kvar(), 0, `paus ${paus}`);
    assert.equal(scen.children.length, 0);
  }
});

test("satEnkel(), satRorelse() och stega() i vilken paus som helst: rätt form, kläder och rörelse till slut, utan läckor", async (t) => {
  const r = rutor(t), ratt = { true: await facit(r, { avatarId: "fox", avatarItems: FEM, enkel: true }), false: await facit(r, { avatarId: "fox", avatarItems: FEM }) };
  for (const forsta of [true, false]) for (const tillbaka of [false, true]) for (let paus = 0, langst = 1; paus < langst; paus++) {
    const { T: R, kvar } = raknande(T), f = skapaFigur(R, { avatarId: "fox", avatarItems: forsta ? FEM : ["cape"] });
    if (!forsta) await r.tills(f.klar);
    const lofte = forsta ? f.klar : f.kla(FEM);
    let gjort = false;
    await r.tills(lofte, (n) => {
      f.stega(0.1);
      f.huvud();
      if (n === paus) { gjort = true; f.satEnkel(true); f.satRorelse("sova", { hojd: 0.5, sjunk: 0.1, tacke: 0.04 }); }
      if (n === paus + 2 && tillbaka) f.satEnkel(false);
    });
    await r.tills(f.klar);
    if (!gjort) { assert.ok(paus > 5); f.slapp(); break; }
    langst = paus + 2;
    assert.deepEqual(await lofte, { visas: true, saknas: [] });
    assert.equal(avbild(f), ratt[!tillbaka], `paus ${paus}, tillbaka ${tillbaka}`);
    assert.equal(f.rorelse, "sova");
    assert.ok(f.hatthojd() > 0 && f.utanpa() > 0);
    f.slapp();
    assert.equal(kvar(), 0);
  }
});

test("pausen går vidare utan bildrutor: i en dold flik, när fliken döljs under tiden och där requestAnimationFrame inte finns", async (t) => {
  const fore = globalThis.requestAnimationFrame, hade = Object.getOwnPropertyDescriptor(document, "hidden");
  t.after(() => {
    if (fore) globalThis.requestAnimationFrame = fore; else delete globalThis.requestAnimationFrame;
    if (hade) Object.defineProperty(document, "hidden", hade); else delete document.hidden;
  });
  const dold = (value) => Object.defineProperty(document, "hidden", { value, configurable: true });
  for (const [namn, hidden, raf] of [["dold", true, () => 0], ["döljs under tiden", false, () => 0], ["utan requestAnimationFrame", false, undefined]]) {
    dold(hidden);
    globalThis.requestAnimationFrame = raf;
    const f = skapaFigur(T, { avatarId: "penguin", avatarItems: ["keps"] });
    let klocka;
    const svar = await Promise.race([f.klar, new Promise((klar) => { klocka = setTimeout(() => klar("står still"), 8000); })]);
    clearTimeout(klocka);
    assert.deepEqual(svar, { visas: true, saknas: [] }, namn);
    f.slapp();
  }
});
