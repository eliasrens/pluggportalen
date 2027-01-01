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

/** Figurer utan ben: spöket svävar, och snögubben står på sin nedersta boll. Talet är luften under dem i meter. */
const UTAN_BEN = {};
for (const id of ALLA) {
  const { matt, delar } = (await REGISTER.figurer[id]()).recept;
  if (!delar(matt).some((d) => d.led === "benV")) UTAN_BEN[id] = (matt.golv - matt.buk) / 80;
}
test("bara spöket och snögubben saknar ben, och bara spöket svävar", () => {
  assert.deepEqual(Object.keys(UTAN_BEN), ["hw-av-spoke", "jul-av-snogubbe"]);
  assert.ok(UTAN_BEN["hw-av-spoke"] > 0.08 && UTAN_BEN["hw-av-spoke"] < 0.13 && UTAN_BEN["jul-av-snogubbe"] === 0, JSON.stringify(UTAN_BEN));
});

for (const avatarId of ALLA) {
  const luft = UTAN_BEN[avatarId] ?? 0;
  test(`${avatarId}: fötterna står på y = 0, och figuren är lika stor som i dag`, async () => {
    const f = await figur({ avatarId, lugnt: true });
    const { min, max } = lada(T, f);
    nara(min.y, luft, (luft ? 1 : 0.2) * CM, "fötterna");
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
        if (rorelse === "ga") assert.ok(min.y < luft + 5 * CM, `svävar: ${min.y}`);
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
    const { rygg } = (await REGISTER.figurer[avatarId]()).recept.matt;
    const { min, max } = lada(T, f, { led: "bal" });
    nara(min.y, 0.6 - 3 * CM - rygg.sjunk / 80, CM, "ryggen, 3 cm ner i madrassen, och ett skal eller taggar lite till");
    assert.ok(max.y < 0.6 + 0.55, `ett täcke 55 cm över liggytan täcker magen: ${max.y - 0.6}`);
    assert.ok(plats.z < -0.3 && Math.abs(plats.x) < 0.05, "huvudet är bakåt från gruppens mitt");
    assert.ok(plats.y > 0.6 && plats.y < 0.9, `huvudet över liggytan: ${plats.y}`);
    f.satRorelse("sova", { hojd: 1.6 });
    nara(f.huvud().y - plats.y, 1, 1e-6, "följer liggytans höjd");
    f.slapp();
  });
}

test("i sängen når svansen inte längre än fötterna, och den ligger helt under täcket", async () => {
  // Provsidans täcke börjar 0,06 meter från gruppens mitt och är 0,98 brett. Rummets börjar närmare huvudet och följer figuren.
  const TACKE = { fran: 0.06, halv: 0.49 }, fel = [];
  let antal = 0;
  for (const avatarId of ALLA) {
    if (!(await REGISTER.figurer[avatarId]()).recept.matt.svans) continue;
    antal++;
    for (const enkel of [false, true]) {
      const f = await figur({ avatarId, enkel, rorelse: "sova" });
      f.satRorelse("sova", { hojd: 0.6 });
      for (let i = 0; i < 3; i++) { // ett helt andetag är 4,8 sekunder
        f.stega(1.2);
        const svans = lada(T, f, { led: "svans" }), fot = Math.max(...["fotV", "fotH", "benV", "benH"].map((led) => lada(T, f, { led }).max.z).filter(Number.isFinite));
        const sida = Math.max(svans.max.x, -svans.min.x);
        if (svans.max.z > fot || svans.min.z < TACKE.fran || sida > TACKE.halv) fel.push(`${avatarId}${enkel ? ", enklare" : ""}: svansen ${svans.min.z.toFixed(2)} till ${svans.max.z.toFixed(2)}, ${sida.toFixed(2)} åt sidan, fötterna ${fot.toFixed(2)}`);
      }
      f.slapp();
    }
  }
  assert.ok(antal >= 15, `bara ${antal} figurer med svans`);
  assert.deepEqual(fel, []);
});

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

test("stega: svarar true varje gång ställningen ändras, också i bilden där ett hopp landar", async () => {
  for (const val of [{ lugnt: true }, { andas: false }]) {
    for (const [efter, hojd] of [["sta"], ["sitta", 0.5], ["sova", 0.6]]) {
      for (const dt of [1 / 60, 1 / 30, 0.1, 0.5]) {
        const f = await figur({ avatarId: "fox", ...val }), vad = `${JSON.stringify(val)} ${efter} dt ${dt.toFixed(3)}`;
        framme(f);
        f.satRorelse("hoppa", { hojd: 0.55, tid: 0.7 });
        f.satRorelse(efter, { hojd });
        let forra = avtryck(T, f), svar = true, n = 0;
        for (; svar && n < 200; n++) {
          svar = f.stega(dt);
          const nu = avtryck(T, f);
          if (nu !== forra) assert.equal(svar, true, `${vad}: bild ${n} ändrades`);
          forra = nu;
        }
        assert.ok(n < 200, `${vad}: blir stilla till slut`);
        assert.equal(f.rorelse, efter, vad);
        f.stega(dt);
        assert.equal(avtryck(T, f), forra, `${vad}: stilla efter false`);
        f.slapp();
      }
    }
  }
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

/** Benens vinklar, lästa ur lederna. */
const benen = (f) => { const v = []; f.grupp.traverse((o) => { if (o.name === "benV" || o.name === "benH") v.push(o.rotation.x); }); return v; };

test("gå med tempo: steget fortsätter där det är när tempot ändras, också tvärt", async () => {
  const f = await figur({ avatarId: "fox" }), DT = 1 / 60;
  f.satRorelse("ga", { tempo: 1 });
  f.stega(0.5);
  const tempon = [
    ...Array.from({ length: 240 }, (_, i) => 2 + 1.5 * Math.sin(i / 9)), // nytt tempo varje bild
    ...Array.from({ length: 240 }, (_, i) => (Math.floor(i / 20) % 2 ? 3.2 : 0.4)), // tvära byten
  ];
  for (const [i, tempo] of tempon.entries()) {
    const fore = benen(f);
    f.satRorelse("ga", { tempo });
    f.stega(1e-7);
    benen(f).forEach((v, k) => nara(v, fore[k], 1e-4, `bild ${i}: tempobytet flyttar inte benet`));
    assert.equal(f.stega(DT), true);
    // Benets högsta fart i tempo 1 är 0,75 · 7,5 rad/s. Stegen blir längre, inte fortare, så det här räcker.
    benen(f).forEach((v, k) => assert.ok(Math.abs(v - fore[k]) <= (0.75 * 7.5 * Math.max(1, tempo) + 2) * DT, `hoppar till vid bild ${i}`));
  }
  f.slapp();
});

test("gå: utan tempo gäller tempo 1, och samma tempo varje bild är samma sak som att säga det en gång", async () => {
  const [a, b, c] = await Promise.all([0, 1, 2].map(() => figur({ avatarId: "penguin", rorelse: "ga" })));
  b.satRorelse("ga", { tempo: 1 });
  for (let i = 0; i < 100; i++) {
    c.satRorelse("ga");
    for (const f of [a, b, c]) f.stega(1 / 60);
  }
  assert.equal(avtryck(T, b), avtryck(T, a));
  assert.equal(avtryck(T, c), avtryck(T, a));
  for (const f of [a, b, c]) f.slapp();
});

/** Mäter gången i två varv: farten på golvet medan en fot är där, andelen av tiden med en fot där, och steg per sekund. */
async function mataGang(avatarId, tempo) {
  const f = await figur({ avatarId });
  f.satRorelse("ga", { tempo });
  f.stega(3);
  const DT = 1 / 400 / tempo, byten = [];
  let vag = 0, mark = 0, tid = 0, nu = horn(T, f, ["benV", "benH"]), forra = benen(f)[0], lagst = Infinity;
  while (byten.length < 5) {
    assert.ok(tid < 10, "benen går inte");
    const k = nu.reduce((b, p, i) => (p.y < nu[b].y ? i : b), 0), pa = nu[k].y < 0.4 * CM;
    lagst = Math.min(lagst, nu[k].y);
    f.stega(DT);
    tid += DT;
    const ny = horn(T, f, ["benV", "benH"]), v = benen(f)[0];
    if (Math.sign(v) !== Math.sign(forra)) byten.push(tid); // benen passerar varandra: ett steg
    forra = v;
    // Hörnet som nuddar golvet: så långt som det flyttas bakåt måste kroppen ha flyttats framåt.
    if (byten.length && byten.length < 5 && pa) { vag += nu[k].z - ny[k].z; mark += DT; }
    nu = ny;
  }
  f.slapp();
  const hela = byten[4] - byten[0];
  return { fart: vag / mark, mark: mark / hela, steg: 4 / hela, lagst };
}

test("gå: i farten GANGFART gånger tempot glider inte foten som är på golvet", async (t) => {
  for (const avatarId of ALLA.filter((id) => !(id in UTAN_BEN))) for (const tempo of [1, 2, 2.5 / GANGFART]) {
    const { fart, mark, steg, lagst } = await mataGang(avatarId, tempo), ratt = GANGFART * tempo;
    t.diagnostic(`${avatarId} tempo ${tempo.toFixed(1)} (${ratt.toFixed(2)} m/s): foten ${fart.toFixed(2)} m/s, ${steg.toFixed(1)} steg/s, på golvet ${Math.round(100 * mark)} %`);
    nara(fart, ratt, 0.12 * ratt, `${avatarId} i tempo ${tempo.toFixed(1)}, m/s`);
    assert.ok(lagst > -0.5 * CM, `foten går genom golvet: ${lagst}`);
    assert.ok(steg < 4.6, `trippar: ${steg} steg per sekund`);
    if (tempo === 1) assert.ok(mark > 0.9, "i tempo 1 är en fot på golvet hela tiden");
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
