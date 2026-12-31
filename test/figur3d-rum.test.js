// Figurerna i 3D (#1032): det 3D-rummet räknar med. Fötterna på y = 0, meter, sitshöjden, liggytan, svaret från
// stega(dt), lugnt och skuggan.
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { HOJD } from "../src/tre/figur.js";
import { GANGFART, RORELSER, skapaFigur } from "../src/figur3d/figur3d.js";
import { REGISTER } from "../src/figur3d/register.js";
import { avtryck, horn, lada, rigg, ritas } from "./helpers/figur3d-rigg.js";

let T;
before(async () => { T = await rigg(); });

const ALLA = Object.keys(REGISTER.figurer), CM = 0.01;
const nara = (a, b, marginal, vad) => assert.ok(Math.abs(a - b) <= marginal, `${vad}: ${a.toFixed(3)} ≈ ${b}`);
async function figur(val) {
  const f = skapaFigur(T, val);
  assert.equal((await f.klar).visas, true);
  return f;
}
/** Stegar tills figuren har kommit fram (övergången är 0,3 s). */
const framme = (f) => { for (let i = 0; i < 8; i++) f.stega(0.05); };

for (const avatarId of ALLA) {
  test(`${avatarId}: fötterna står på y = 0, och figuren är lika stor som i dag`, async () => {
    const f = await figur({ avatarId, lugnt: true });
    const { min, max } = lada(T, f);
    nara(min.y, 0, 0.2 * CM, "fötterna");
    // Bilden är 120 mått och HOJD meter hög, med luft över öronen och under fötterna.
    assert.ok(max.y > 0.8 * HOJD && max.y <= HOJD, `höjden ${max.y}`);
    f.slapp();
  });

  test(`${avatarId}: står kvar på golvet när den går, och är över golvet i alla rörelser`, async () => {
    for (const rorelse of Object.keys(RORELSER)) {
      const f = await figur({ avatarId, rorelse });
      for (let i = 0; i < 40; i++) {
        f.stega(0.05);
        const { min } = lada(T, f);
        assert.ok(min.y > -1.5 * CM, `${rorelse}: ${min.y}`);
        if (rorelse === "ga") assert.ok(min.y < 5 * CM, `svävar: ${min.y}`);
      }
      f.slapp();
    }
  });

  test(`${avatarId}: sätter sig på den höjd sitsen har`, async () => {
    const f = await figur({ avatarId });
    for (const hojd of [0.26, 0.5, 1.76]) {
      f.satRorelse("sitta", { hojd });
      framme(f);
      nara(lada(T, f, { led: "bal" }).min.y, hojd - 3 * CM, CM, "magens undersida, 3 cm ner i dynan");
    }
    f.slapp();
  });

  test(`${avatarId}: ligger på liggytan, med huvudet där huvud() säger`, async () => {
    const f = await figur({ avatarId, lugnt: true, rorelse: "sova" });
    f.satRorelse("sova", { hojd: 0.6 });
    const plats = f.huvud(); // går att fråga innan figuren har lagt sig
    f.stega(0.01);
    assert.deepEqual(f.huvud(), plats);
    nara(lada(T, f, { led: "bal" }).min.y, 0.6 - 3 * CM, CM, "ryggen, 3 cm ner i madrassen");
    assert.ok(plats.z < -0.3 && Math.abs(plats.x) < 0.05, "huvudet är bakåt från gruppens mitt");
    assert.ok(plats.y > 0.6 && plats.y < 0.9, `huvudet över liggytan: ${plats.y}`);
    f.satRorelse("sova", { hojd: 1.6 });
    nara(f.huvud().y - plats.y, 1, 1e-6, "följer liggytans höjd");
    f.slapp();
  });
}

test("gruppen är anroparens att flytta, och 80 av bildens mått är en meter", async () => {
  const f = await figur({ avatarId: "fox", lugnt: true });
  const fore = lada(T, f);
  f.grupp.position.set(1, 0.2, -2);
  const efter = lada(T, f);
  nara(efter.max.x - fore.max.x, 1, 1e-6, "x");
  nara(efter.min.y - fore.min.y, 0.2, 1e-6, "y");
  nara(efter.max.z - fore.max.z, -2, 1e-6, "z");
  nara(fore.max.x, (83 + 9 - 50) / 80, 3 * CM, "svansens kant i bilden");
  f.slapp();
});

test("framåt är +z: nosen är framför och svansen bakom", async () => {
  const f = await figur({ avatarId: "fox", lugnt: true });
  f.grupp.rotation.y = Math.PI / 2 - 0; // riktning 0 i spelen = längs +x
  const { max } = lada(T, f);
  assert.ok(max.x > 0.25, "nosen pekar längs +x");
  f.slapp();
});

test("stega: svarar false när inget rör sig, och true så länge något gör det", async () => {
  const f = await figur({ avatarId: "cat", andas: false });
  assert.equal(f.stega(0.02), true, "första bilden");
  assert.equal(f.stega(0.02), false);
  const fore = avtryck(T, f);
  assert.equal(f.stega(5), false);
  assert.equal(avtryck(T, f), fore, "ingenting har rört sig");

  f.satRorelse("sitta", { hojd: 0.5 });
  let bilder = 0;
  for (let forra = fore; f.stega(0.05); forra = avtryck(T, f)) {
    assert.ok(++bilder < 20, "kommer aldrig fram");
    assert.notEqual(avtryck(T, f), forra, "svarade att något rör sig");
  }
  const framme1 = avtryck(T, f);
  f.stega(0.05);
  assert.equal(avtryck(T, f), framme1, "den sista ställningen är ritad");
  f.satRorelse("sitta", { hojd: 0.5 });
  assert.equal(f.stega(0.05), false, "samma rörelse igen är ingen ändring");

  f.satRorelse("ga");
  for (let i = 0; i < 50; i++) assert.equal(f.stega(0.1), true, "går");
  f.slapp();
  assert.equal(f.stega(0.1), false, "borttagen");
});

test("stega: en figur som andas rör sig hela tiden, också när den står", async () => {
  const f = await figur({ avatarId: "cat" });
  for (let i = 0; i < 20; i++) assert.equal(f.stega(0.1), true);
  f.slapp();
});

test("hoppa: ett hopp, sedan tillbaka till rörelsen före eller den som valdes under tiden", async () => {
  const f = await figur({ avatarId: "penguin", andas: false });
  const hopp = (val) => {
    f.satRorelse("hoppa", val);
    let topp = 0, tid = 0;
    while (f.rorelse === "hoppa") {
      f.stega(0.02);
      tid += 0.02;
      topp = Math.max(topp, lada(T, f).min.y);
      assert.ok(tid < 5, "landar aldrig");
    }
    return { topp, tid };
  };
  const h = hopp({ hojd: 0.55, tid: 0.8 });
  nara(h.tid, 0.8, 0.03, "tid");
  nara(h.topp, 0.55, 6 * CM, "höjd"); // fötterna pekar lite neråt i luften
  assert.equal(f.rorelse, "sta");
  f.satRorelse("hoppa");
  f.stega(0.1);
  f.satRorelse("ga");
  assert.equal(f.rorelse, "hoppa", "hoppet görs klart");
  f.stega(2);
  assert.equal(f.rorelse, "ga");
  f.satRorelse("sitta", { hojd: 0.5 });
  hopp();
  assert.equal(f.rorelse, "sta", "den som hoppar upp från stolen står sedan");
  f.slapp();
});

test("lugnt: direkt på plats och helt stilla i varje rörelse", async () => {
  const f = await figur({ avatarId: "fox", lugnt: true });
  f.stega(0.01);
  for (const [rorelse, val] of [["sitta", { hojd: 0.5 }], ["sova", { hojd: 0.6 }], ["vinka"], ["ga"], ["sta"]]) {
    const fore = avtryck(T, f);
    f.satRorelse(rorelse, val);
    assert.equal(f.stega(0.001), true, `${rorelse}: en bild att rita`);
    const direkt = avtryck(T, f);
    if (rorelse !== "ga" && rorelse !== "sta") assert.notEqual(direkt, fore, rorelse);
    for (const dt of [0.1, 1, 3.95, 10]) assert.equal(f.stega(dt), false, rorelse);
    assert.equal(avtryck(T, f), direkt, `${rorelse}: rör sig inte`);
  }
  f.satRorelse("hoppa", { hojd: 0.6 });
  let topp = 0;
  for (let i = 0; i < 200 && f.rorelse === "hoppa"; i++) { f.stega(0.02); topp = Math.max(topp, lada(T, f).min.y); }
  nara(topp, 0.2, CM, "en tredjedel så högt");
  assert.equal(f.rorelse, "sta");
  f.slapp();
});

test("skuggan: anroparen gömmer och visar den, och den är borta när figuren sitter eller sover", async () => {
  const f = await figur({ avatarId: "fox", lugnt: true });
  const syns = () => ritas(f).includes("skugga");
  assert.equal(syns(), true);
  f.visaSkugga(false);
  assert.equal(syns(), false);
  f.satRorelse("ga");
  f.stega(0.1);
  assert.equal(syns(), false, "gömd tills den visas igen");
  f.visaSkugga(true);
  assert.equal(syns(), true);
  for (const [rorelse, vantat] of [["sitta", false], ["sta", true], ["sova", false], ["sta", true]]) {
    f.satRorelse(rorelse);
    f.stega(0.1);
    assert.equal(syns(), vantat, rorelse);
  }
  f.grupp.traverse((o) => assert.ok(!o.castShadow, "kastar ingen skugga i rummets skuggkarta"));
  f.slapp();
});

/** Vänster bens vinkel, läst ur leden. */
const benet = (f) => { let v; f.grupp.traverse((o) => { if (o.name === "benV") v = o.rotation.x; }); return v; };

test("gå med tempo: steget fortsätter där det är när tempot ändras varje bild", async () => {
  const f = await figur({ avatarId: "fox" }), jamn = await figur({ avatarId: "fox" });
  const DT = 1 / 60, SNABBAST = 0.75 * 7.5; // benets högsta fart i tempo 1, rad/s
  jamn.satRorelse("ga", { tempo: 1 });
  let fas = 0, forra = null;
  for (let i = 0; i < 300; i++) {
    const tempo = 2 + 1.5 * Math.sin(i / 9);
    f.satRorelse("ga", { tempo });
    assert.equal(f.stega(DT), true);
    fas += tempo * DT;
    const v = benet(f);
    if (i > 30) { // övergången från att stå är klar
      nara(v, 0.75 * Math.sin(7.5 * fas), 1e-6, `bild ${i}`);
      assert.ok(Math.abs(v - forra) <= SNABBAST * tempo * DT + 1e-9, `hoppar till vid bild ${i}`);
    }
    forra = v;
    jamn.stega(tempo * DT); // samma väg i tempo 1
    if (i > 30) nara(benet(jamn), v, 1e-6, "tempo 1 med samma klocka");
  }
  f.satRorelse("ga");
  const fore = benet(f);
  f.stega(1e-6);
  nara(benet(f), fore, 1e-4, "utan tempo: tempo 1, utan omstart");
  f.slapp();
  jamn.slapp();
});

test("gå: i farten GANGFART gånger tempot glider inte foten som står på golvet", async () => {
  for (const [avatarId, tempo] of ALLA.flatMap((id) => [[id, 1], [id, 2.5 / GANGFART]])) {
    const f = await figur({ avatarId }), halva = Math.PI / 7.5 / tempo, N = 120;
    f.satRorelse("ga", { tempo });
    f.stega(1);
    let vag = 0, nu = horn(T, f, ["benV", "benH"]);
    for (let i = 0; i < 2 * N; i++) {
      // Hörnet som nuddar golvet: så långt som det flyttas bakåt måste kroppen ha flyttats framåt.
      const lagst = nu.reduce((b, p, k) => (p.y < nu[b].y ? k : b), 0);
      nara(nu[lagst].y, 0, 1.5 * CM, "en fot är alltid på golvet");
      f.stega(halva / N);
      const ny = horn(T, f, ["benV", "benH"]);
      vag += nu[lagst].z - ny[lagst].z;
      nu = ny;
    }
    nara(vag / (2 * halva), GANGFART * tempo, 0.1 * GANGFART * tempo, `${avatarId} i tempo ${tempo.toFixed(1)}, m/s`);
    f.slapp();
  }
});

test("satAndas: av och på i samma figur, utan att den hoppar till, och lugnt vinner alltid", async () => {
  const f = await figur({ avatarId: "cat" });
  for (let i = 0; i < 25; i++) f.stega(0.1);
  const andades = avtryck(T, f);
  f.satAndas(false);
  f.stega(1e-6);
  const tal = (s) => s.split(",").map(Number), skillnad = (a, b) => Math.max(...tal(a).map((v, i) => Math.abs(v - tal(b)[i])));
  assert.ok(skillnad(avtryck(T, f), andades) < 1e-3, "glider, hoppar inte");
  framme(f);
  assert.equal(f.stega(0.1), false, "stilla");
  const still = avtryck(T, f);
  f.satAndas(false);
  assert.equal(f.stega(3), false, "samma val igen är ingen ändring");
  assert.equal(avtryck(T, f), still);

  f.satRorelse("sova", { hojd: 0.6 });
  f.satAndas(true);
  for (let i = 0; i < 30; i++) assert.equal(f.stega(0.1), true, "andas när den sover");
  f.satAndas(false);
  f.satRorelse("ga");
  framme(f);
  assert.equal(f.stega(0.1), true, "går som vanligt");
  f.slapp();

  const lugn = await figur({ avatarId: "cat", lugnt: true });
  lugn.stega(0.1);
  const fore = avtryck(T, lugn);
  for (const pa of [false, true]) {
    lugn.satAndas(pa);
    for (let i = 0; i < 5; i++) assert.equal(lugn.stega(0.5), false);
    assert.equal(avtryck(T, lugn), fore);
  }
  lugn.slapp();
});
