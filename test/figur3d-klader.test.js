// Figurerna i 3D (#1032): kläderna. Högst 6 ritanrop, sista valet vinner, inget plagg försvinner tyst, och allt släpps.
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { PER_METER } from "../src/figur3d/delar.js";
import { skapaFigur } from "../src/figur3d/figur3d.js";
import { REGISTER, saknasI3d } from "../src/figur3d/register.js";
import { horn, raknande, rigg, ritas } from "./helpers/figur3d-rigg.js";

let T;
before(async () => { T = await rigg(); });

const ALLA = Object.keys(REGISTER.figurer), GRANS = 6;
/** Ett plagg på var och en av de fem platserna. Kinderna är genomskinliga, och kräver ett eget ritanrop. */
const FEM_PLAGG = ["keps", "jul-rosiga-kinder", "parlhalsband", "ballong", "cape"];

/** Ett register där testet bestämmer när varje recept är klart: slapp(id) eller fela(id). */
function styrt(bas = REGISTER) {
  const vantar = new Map();
  const styr = (lador) => Object.fromEntries(Object.entries(lador).map(([id, ladda]) => [id, () => new Promise((klart, fel) => {
    vantar.set(id, [...(vantar.get(id) ?? []), { klart: () => ladda().then(klart), fel: () => fel(new Error("nätet")) }]);
  })]));
  const kor = (id, vad) => { const lista = vantar.get(id) ?? []; vantar.delete(id); assert.ok(lista.length, `${id} laddas inte`); lista.forEach((l) => l[vad]()); };
  return { figurer: styr(bas.figurer), plagg: styr(bas.plagg), slapp: (id) => kor(id, "klart"), fela: (id) => kor(id, "fel"), laddas: () => [...vantar.keys()].sort() };
}
/** Låter allt som är klart hinna köras. */
const lugna = () => new Promise((r) => setTimeout(r, 20));
const trianglar = (figur, namn) => {
  let geo = null;
  figur.grupp.traverseVisible((o) => { if (o.name === namn) geo = o.geometry; });
  return geo ? geo.index.count / 3 : 0;
};

test("högst 6 ritanrop med ett plagg på var och en av de fem platserna, också med genomskinliga delar", async () => {
  const platser = await Promise.all(FEM_PLAGG.map(async (id) => (await REGISTER.plagg[id]()).recept.plats));
  assert.deepEqual([...platser].sort(), ["ansikte", "hals", "hand", "hatt", "rygg"]);
  for (const avatarId of ALLA) for (const enkel of [false, true]) {
    const f = skapaFigur(T, { avatarId, enkel });
    await f.klar;
    assert.deepEqual(ritas(f), ["kropp", "skugga"]);
    assert.deepEqual(await f.kla(FEM_PLAGG), { visas: true, saknas: [] });
    assert.deepEqual(ritas(f), ["genom", "klader", "kropp", "skugga"]);
    assert.ok(ritas(f).length <= GRANS);
    f.grupp.traverse((o) => { if (o.isMesh) assert.ok(!Array.isArray(o.material), "ett material per mesh, annars blir det fler ritanrop"); });
    await f.kla([]);
    assert.deepEqual(ritas(f), ["kropp", "skugga"], "kläderna är borta");
    f.slapp();
  }
});

test("två snabba klädbyten där det äldre laddas klart sist: det sista valet vinner", async () => {
  const r = styrt(REGISTER), f = skapaFigur(T, { avatarId: "fox", register: r });
  r.slapp("fox");
  await f.klar;
  const forst = f.kla(["keps"]), sedan = f.kla(["jul-rosiga-kinder"]);
  r.slapp("fox"); // figurens recept frågas efter varje gång, och svarar direkt i verkligheten
  r.slapp("jul-rosiga-kinder");
  assert.deepEqual(await sedan, { visas: true, saknas: [] });
  const ratt = trianglar(f, "klader");
  assert.ok(trianglar(f, "genom") > 0, "kinderna syns");
  r.slapp("keps");
  assert.deepEqual(await forst, { visas: true, saknas: [] }, "det äldre löftet svarar för det som visas");
  await lugna();
  assert.equal(trianglar(f, "klader"), ratt, "kepsen tog inte över");
  assert.ok(trianglar(f, "genom") > 0);
  f.slapp();
});

test("nytt klädval medan figuren själv laddas: bara det sista syns, och figuren byggs en gång", async () => {
  const { T: R, kvar } = raknande(T), r = styrt(REGISTER);
  const f = skapaFigur(R, { avatarId: "cat", avatarItems: ["keps"], register: r });
  const start = f.klar;
  f.kla(["cape"]);
  f.kla([]);
  const sist = f.kla(["jul-rosiga-kinder"]);
  assert.equal(f.klar, sist);
  assert.equal(f.stega(0.1), false, "inget att rita än");
  for (const id of ["jul-rosiga-kinder", "cape", "keps", "cat"]) { r.slapp(id); await lugna(); }
  for (const lofte of [start, sist]) assert.deepEqual(await lofte, { visas: true, saknas: [] });
  assert.deepEqual(ritas(f), ["genom", "klader", "kropp", "skugga"]);
  const antal = kvar();
  f.slapp();
  assert.ok(antal > 0);
  assert.equal(kvar(), 0);
});

test("ta bort figuren medan den laddas: inget byggs efteråt och inget läcker", async () => {
  for (const nar of ["före figuren", "före plagget"]) {
    const { T: R, kvar } = raknande(T), r = styrt(), scen = new T.Group();
    const f = skapaFigur(R, { avatarId: "fox", avatarItems: ["keps"], register: r });
    scen.add(f.grupp);
    if (nar === "före plagget") { r.slapp("fox"); await lugna(); }
    f.slapp();
    assert.equal(scen.children.length, 0);
    for (const id of r.laddas()) r.slapp(id);
    assert.deepEqual(await f.klar, { visas: false, saknas: [] });
    assert.equal(kvar(), 0, nar);
    assert.deepEqual(ritas(f), []);
  }
});

test("slapp frigör allt: geometrier, material, skuggans bild och skelettet, också efter många byten", async () => {
  const { T: R, kvar } = raknande(T), scen = new T.Group();
  const f = skapaFigur(R, { avatarId: "penguin", avatarItems: FEM_PLAGG });
  scen.add(f.grupp);
  await f.klar;
  const fullt = kvar();
  for (let i = 0; i < 6; i++) {
    await f.kla(i % 2 ? FEM_PLAGG : ["keps"]);
    f.satEnkel(i % 3 === 0);
    f.stega(0.1);
  }
  assert.equal(kvar(), fullt, "bytena lämnar inget efter sig");
  const pagar = f.kla(["keps"]);
  f.slapp();
  f.slapp();
  assert.deepEqual(await pagar, { visas: false, saknas: [] });
  assert.equal(kvar(), 0);
  assert.equal(scen.children.length, 0);
  assert.deepEqual(await f.kla(["keps"]), { visas: false, saknas: [] }, "efter slapp händer inget");
  for (const gor of [() => f.satRorelse("ga"), () => f.satEnkel(true), () => f.visaSkugga(false), () => f.satAndas(false), () => f.satEgenljus(0xffffff), () => f.huvud(), () => f.stega(0.1)]) gor();
  assert.equal(kvar(), 0);
});

test("saknas ett plagg i 3D göms hela figuren och svaret säger vad: plagget försvinner aldrig tyst", async (t) => {
  const varnat = t.mock.method(console, "warn", () => {});
  assert.deepEqual(saknasI3d("fox", ["keps", "parlhalsband"]), []);
  assert.deepEqual(saknasI3d("fox", ["keps", "finns-inte", "finns-inte"]), ["finns-inte"]);
  assert.deepEqual(saknasI3d("okand", ["finns-inte"]), ["okand", "finns-inte"]);
  assert.deepEqual(saknasI3d(null, null), [], "inget val = standardfiguren");
  const f = skapaFigur(T, { avatarId: "fox", avatarItems: ["keps"] });
  await f.klar;
  assert.deepEqual(await f.kla(["keps", "finns-inte"]), { visas: false, saknas: ["finns-inte"] });
  assert.deepEqual(ritas(f), [], "hellre ingen figur än en utan sitt plagg");
  assert.equal(varnat.mock.callCount(), 1);
  assert.deepEqual(await f.kla(["keps"]), { visas: true, saknas: [] });
  assert.deepEqual(ritas(f), ["klader", "kropp", "skugga"], "nästa val går bra igen");
  f.slapp();
});

test("ett recept som inte går att ladda räknas som saknat, och nästa försök kan lyckas", async (t) => {
  t.mock.method(console, "warn", () => {});
  const r = styrt(), f = skapaFigur(T, { avatarId: "cat", avatarItems: ["keps"], register: r });
  r.slapp("cat");
  r.fela("keps");
  assert.deepEqual(await f.klar, { visas: false, saknas: ["keps"] });
  const igen = f.kla(["keps"]);
  r.slapp("cat");
  r.slapp("keps");
  assert.deepEqual(await igen, { visas: true, saknas: [] });
  f.slapp();
});

test("hatthojd: så långt hatten når ovanför hjässan i sängen, 0 utan hatt", async () => {
  const f = skapaFigur(T, { avatarId: "bjorn", rorelse: "sova", lugnt: true });
  assert.equal(f.hatthojd(), 0, "inte laddad än");
  await f.klar;
  const bak = () => -Math.min(...horn(T, f, ["huvud"], ["klader"]).map((p) => p.z));
  assert.equal(f.hatthojd(), 0);
  const { matt } = (await REGISTER.figurer.bjorn()).recept, fran = f.huvud(), hjassa = -fran.z + matt.huvud.r[1] / PER_METER;
  for (const id of ["keps", "partyhatt", "myst-blomkrans"]) {
    await f.kla([id]);
    assert.ok(Math.abs(f.hatthojd() - (bak() - hjassa)) < 0.03, `${id}: ${f.hatthojd()} och ${bak() - hjassa}`);
  }
  await f.kla(["halsduk"]);
  assert.equal(f.hatthojd(), 0, "halsduken är ingen hatt");
  f.slapp();
  assert.equal(f.hatthojd(), 0);
});
