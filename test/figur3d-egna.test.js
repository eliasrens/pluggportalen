// Figurerna i 3D (#1034): ugglan, fåret, igelkotten, sköldpaddan, biet och roboten med sina senare steg, mot dagens bild.
// Färgerna, att inget är löst, fästena för kläder, och valet av steg. Likheten i siluetten mäts på provsidan.
import test from "node:test";
import assert from "node:assert/strict";
import { CHARACTER_ART } from "../src/art-characters-art.js";
import { EVOLUTIONS, characterSvg } from "../src/art-characters.js";
import { BLACK } from "../src/figur3d/delar.js";
import { HATT } from "../src/figur3d/fasten.js";
import { RORELSER, skapaFigur } from "../src/figur3d/figur3d.js";
import { lada, ladaUr, ladYta, tagg } from "../src/figur3d/kantigt.js";
import { medDetalj, normaler } from "../src/figur3d/nat.js";
import { recept as halsband } from "../src/figur3d/plagg/parlhalsband.js";
import { kulle } from "../src/figur3d/plagg/keps.js";
import { REGISTER, figurLaddare } from "../src/figur3d/register.js";
import { lada as matten, rigg } from "./helpers/figur3d-rigg.js";

const IDN = ["owl", "sheep", "hedgehog", "turtle", "bee", "robot"];
const SENARE = [[2, { stage: 2 }], ["kraft", { stage: 3, branch: "kraft" }], ["vass", { stage: 3, branch: "vass" }], ["blixt", { stage: 3, branch: "blixt" }]];
const utseenden = [];
for (const id of IDN) utseenden.push({ namn: id, recept: (await figurLaddare(id)()).recept, bild: CHARACTER_ART[id] });
for (const [steg, evo] of SENARE) utseenden.push({ namn: `robot ${steg}`, recept: (await figurLaddare("robot", evo)()).recept, bild: EVOLUTIONS.robot.art(evo.stage, evo.branch).art, senare: true });
const matt = (namn) => utseenden.find((u) => u.namn === namn).recept.matt;

const hex = (f) => (/^#[0-9a-f]{3}$/i.test(f) ? `#${[...f.slice(1)].map((c) => c + c).join("")}` : f).toLowerCase();
const fargerI = (svg) => new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]+)"/g)].map((m) => hex(m[1])));
/** Vartannat hörn, och punkter inne i de stora trianglarna: robotens lådor har platta sidor utan hörn. */
const punkter = ({ pos, tri }) => [...pos.filter((_, i) => i % 2 === 0), ...tri.flatMap((t) => {
  const [a, b, c] = t.map((i) => pos[i]), n = Math.ceil(Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(...p.map((v, k) => v - q[k])))) / 5), ut = [];
  if (n > 1) for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) ut.push(a.map((v, k) => v + ((b[k] - v) * i + (c[k] - v) * j) / n));
  return ut;
})];
const trianglar = (lista) => lista.reduce((s, d) => s + d.nat.tri.length * (d.kant ? 2 : 1), 0);

for (const { namn, recept: { matt: m, delar }, bild, senare } of utseenden) {
  const lista = delar(m);

  test(`${namn}: alla färger i dagens bild finns i 3D`, () => {
    const i3d = new Set([...lista.map((d) => hex(d.farg)), hex(BLACK)]);
    // Robotens fötter har en halvt genomskinlig vit glans. I 3D är den en egen färg.
    const borta = [...fargerI(bild)].filter((f) => !i3d.has(f) && !(senare && f === "#ffffff"));
    assert.deepEqual(borta, []);
  });

  test(`${namn}: ingen del är lös`, () => {
    const kvar = lista.map((d) => ({ d, p: punkter(d.nat) }));
    const nara = (a, b) => a.p.some(([x, y, z]) => b.p.some(([u, v, w]) => (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2 < 49));
    const ko = kvar.splice(kvar.findIndex(({ d }) => d.led === "bal" || d.led === "huvud"), 1);
    while (ko.length) {
      const del = ko.pop();
      for (let i = kvar.length - 1; i >= 0; i--) if (nara(kvar[i], del)) ko.push(...kvar.splice(i, 1));
    }
    assert.deepEqual(kvar.map(({ d }) => `${d.led} ${d.farg}`), []);
  });

  test(`${namn}: fästena stämmer med det som ritas`, () => {
    const huvudet = lista.filter((d) => d.led === "huvud").flatMap((d) => d.nat.pos);
    for (const { namn: vad, spets, r } of m.sticker) {
      assert.ok(huvudet.some(([x, y]) => Math.hypot(x - spets[0], y - spets[1]) < Math.max(4, r)), `${vad}: inget ritat vid spetsen`);
      assert.ok(spets[1] < m.hatt.kant, `${vad}: sticker inte upp ur hatten`);
    }
    const { y, dx, r } = m.ansikte.ogon, ogon = lista.filter((d) => d.led === "ogon").flatMap((d) => d.nat.pos);
    assert.ok(Math.abs(Math.max(...ogon.map((p) => p[0])) - (50 + dx + r + 1.1)) < 0.2, "ögonen sitter där matt säger");
    assert.equal(m.leder.ogon.vid[1], y, "ögonen blinkar runt sin mitt");
    // Ryggens djup är det längst bak på bålen, med konturen: det figuren ligger på i sängen.
    const bak = Math.max(...lista.filter((d) => d.led === "bal").flatMap((d) => { const n = normaler(d.nat); return d.nat.pos.map((p, i) => -p[2] - n[i][2] * d.kant); }), 0);
    if (bak) assert.ok(Math.abs(bak - (m.rygg.djup + 3)) < 0.5, `ryggen: ritad ${bak.toFixed(1)}, matt säger ${m.rygg.djup + 3}`);
  });

  test(`${namn}: hatten har samma storlek som på dagens bild, ovanför ögonen`, () => {
    assert.deepEqual([m.hatt.bredd, m.hatt.djup], [HATT.bredd, HATT.djup]);
    assert.ok(m.hatt.kant < m.ansikte.ogon.y - 4);
  });

  test(`${namn}: högst 13 000 trianglar, och den enklare formen högst 4 000 och 35 %`, () => {
    const hel = trianglar(lista), enkel = medDetalj(0.5, () => trianglar(delar(m)));
    assert.ok(hel <= 13000 && enkel <= 4000 && enkel < 0.35 * hel, `${hel} och ${enkel}`);
  });

  test(`${namn}: varje pärla i halsbandet syns utanpå kroppen`, () => {
    // Avståndet från mitten i pärlans riktning, mot allt på bålen på samma höjd.
    const kropp = lista.filter((d) => d.led === "bal" && d.kant && hex(d.farg) !== "#ddebf7") // inte biets vingar: bandet går innanför dem
      .flatMap((d) => d.nat.pos);
    for (const { nat } of halsband.delar(m).slice(1)) {
      const c = [0, 1, 2].map((k) => (Math.min(...nat.pos.map((p) => p[k])) + Math.max(...nat.pos.map((p) => p[k]))) / 2);
      const a = Math.atan2(c[0] - 50, c[2]), ut = Math.hypot(c[0] - 50, c[2]) + 1.7;
      const inne = kropp.filter(([x, y, z]) => Math.abs(y - c[1]) < 1.5 && Math.abs(Math.atan2(x - 50, z) - a) < 0.12).map(([x, , z]) => Math.hypot(x - 50, z));
      assert.ok(Math.max(0, ...inne) < ut, `pärlan vid ${Math.round((a * 180) / Math.PI)}°: ${Math.max(0, ...inne).toFixed(1)} mot ${ut.toFixed(1)}`);
    }
  });
}

test("alla figurer: armarna sitter mitt i kroppens djup, vid sidan, och halsbandet ligger innanför dem", async () => {
  const alla = [...utseenden.filter((u) => u.senare)];
  for (const [id, ladda] of Object.entries(REGISTER.figurer)) alla.push({ namn: id, recept: (await ladda()).recept });
  assert.ok(alla.length >= 34);
  for (const { namn, recept: { matt: m, delar } } of alla) {
    const lista = delar(m);
    for (const [arm, hand, sida] of [["armV", "V", -1], ["armH", "H", 1]]) {
      const p = lista.filter((d) => d.led === arm).flatMap((d) => d.nat.pos), z = p.map((q) => q[2]);
      assert.ok(Math.abs((Math.min(...z) + Math.max(...z)) / 2) < 2, `${namn}: armens mitt på djupet`);
      assert.ok(Math.abs(m.leder[arm].vid[2]) < 1 && Math.abs(m.hand[hand][2]) < 2, `${namn}: leden och handen`);
      const ute = Math.max(...p.map((q) => sida * (q[0] - 50))), axel = m.leder[arm].vid;
      assert.ok(ute > Math.max(...m.kropp.profil.map(([r]) => r)) + 4, `${namn}: armen försvinner in i kroppen`);
      // Bandet ligger nära kroppen. Pärlorna mot lyfta armar: figur3d-halsband.test.js.
      const band = halsband.delar(m).flatMap((d) => d.nat.pos).map((q) => sida * (q[0] - 50));
      assert.ok(Math.max(...band) < Math.max(ute, Math.abs(axel[0] - 50) + 6), `${namn}: halsbandet går utanpå armen`);
    }
  }
});

test("får, igelkott, sköldpadda och bi: inget på huvudet går ut genom kepsens kulle", () => {
  for (const id of ["sheep", "hedgehog", "turtle", "bee"]) {
    const { recept: { matt: m, delar } } = utseenden.find((u) => u.namn === id), { kant, bredd, djup } = m.hatt;
    let ute = 0;
    for (const [x, y, z] of delar(m).filter((d) => d.led === "huvud").flatMap((d) => d.nat.pos)) {
      const h = (kant - y) / 21.5; // 0 vid kepsens nederkant, 1 i toppen.
      if (h > 0.02) ute = Math.max(ute, h < 1 ? Math.hypot((x - 50) / bredd, z / djup) - kulle(h) / bredd : 1);
    }
    assert.ok(ute < 0.01, `${id}: ${(ute * bredd).toFixed(1)} mått utanför kepsen`);
  }
});

test("igelkottens taggar i nacken börjar nedanför kepsens kant eller ryms i den, med konturen", () => {
  const { recept: { matt: m, delar } } = utseenden.find((u) => u.namn === "hedgehog"), { kant, bredd } = m.hatt;
  const taggar = delar(m).filter((d) => d.led === "huvud" && d.kant && hex(d.farg) === "#8a6242");
  assert.ok(taggar.length > 12);
  for (const { nat, kant: linje } of taggar) {
    const n = normaler(nat), ytan = nat.pos.flatMap((p, i) => [p, p.map((v, k) => v + n[i][k] * linje)]).filter(([, y]) => y < kant + 0.5);
    assert.ok(Math.max(0, ...ytan.map(([x, , z]) => Math.hypot(x - 50, z))) < bredd, "en tagg går genom kanten");
  }
});

test("fårets hjässa är mörk framifrån och vit bakifrån", () => {
  const lista = utseenden.find((u) => u.namn === "sheep").recept, ull = lista.delar(lista.matt).filter((d) => d.led === "huvud" && hex(d.farg) === "#f4f1f6");
  const [mossa] = ull.filter((d) => Math.min(...d.nat.pos.map((p) => p[2])) < -15), { mitt, r } = lista.matt.huvud;
  // Framifrån syns ingen ull utanför huvudets rand, och bakifrån täcker den nästan hela huvudet.
  const ut = mossa.nat.pos.map(([x, y]) => Math.hypot((x - mitt[0]) / r[0], (y - mitt[1]) / r[1]));
  assert.ok(Math.max(...mossa.nat.pos.map((p) => p[2])) < 0 && Math.max(...ut) < 1.005 && Math.max(...ut) > 0.95);
});

test("ugglans tofsar sticker ut vid sidan av kepsen, som i bilden", () => {
  const { sticker, hatt } = matt("owl");
  assert.ok(sticker.length === 2 && sticker.every(({ spets }) => Math.abs(spets[0] - 50) > hatt.bredd));
});

test("robotens antenn ryms under hatten i alla steg", () => {
  for (const { namn, recept } of utseenden.filter((u) => u.namn.startsWith("robot"))) {
    const { sticker, hatt } = recept.matt;
    assert.ok(sticker.length && sticker.every(({ spets }) => spets[1] > hatt.kant - 21.5), namn);
  }
});

test("varje steg och gren i EVOLUTIONS har ett eget utseende i registret", () => {
  assert.deepEqual(Object.keys(REGISTER.utveckling), Object.keys(EVOLUTIONS));
  for (const [id, { branches }] of Object.entries(EVOLUTIONS)) assert.deepEqual(Object.keys(REGISTER.utveckling[id]).sort(), ["2", ...Object.keys(branches)].sort());
});

test("figurLaddare väljer samma utseende som characterSvg", () => {
  const { robot } = REGISTER.utveckling, namnPa = new Map([[REGISTER.figurer.robot, "Robot"], [robot[2], "Megarobot"], [robot.kraft, "Kraftrobot"], [robot.vass, "Taggrobot"], [robot.blixt, "Blixtrobot"]]);
  const grenar = [undefined, null, "", "kraft", "vass", "blixt", "finns-inte"];
  for (const stage of [undefined, null, "", "skräp", NaN, -1, 0, 1, 1.4, 1.6, "2", 2, 2.4, 3, 9]) for (const branch of grenar) {
    const i2d = characterSvg("robot", { stage, branch }).match(/aria-label="([^"]+)"/)[1];
    assert.equal(namnPa.get(figurLaddare("robot", { stage, branch })), i2d, `steg ${stage}, gren ${branch}`);
  }
  for (const evo of [undefined, null, {}]) assert.equal(figurLaddare("robot", evo), REGISTER.figurer.robot);
  assert.equal(figurLaddare("fox", { stage: 3, branch: "vass" }), REGISTER.figurer.fox, "utan utveckling: grundutseendet");
  assert.equal(figurLaddare("robot", { stage: 3, branch: "toString" }), robot[2], "bara grenar som finns");
  assert.equal(figurLaddare("finns-inte"), undefined);
});

test("skapaFigur visar steget i evo, med kläder", async () => {
  const T = await rigg(), antal = [];
  for (const evo of [undefined, ...SENARE.map(([, e]) => e)]) {
    const f = skapaFigur(T, { avatarId: "robot", evo, avatarItems: ["keps"] });
    assert.deepEqual(await f.klar, { visas: true, saknas: [] });
    antal.push(f.trianglar());
    f.slapp();
  }
  assert.equal(new Set(antal).size, 5, `fem olika utseenden: ${antal}`);
});

test("robotens senare steg står på golvet och är över det i alla rörelser, och ligger i madrassen", async () => {
  const T = await rigg();
  for (const [steg, evo] of SENARE) {
    const f = skapaFigur(T, { avatarId: "robot", evo });
    await f.klar;
    for (const rorelse of Object.keys(RORELSER)) {
      f.satRorelse(rorelse);
      for (let i = 0; i < 30; i++) {
        f.stega(0.05);
        const { min } = matten(T, f);
        assert.ok(min.y > -0.015, `${steg}, ${rorelse}: ${min.y}`);
        if (rorelse === "ga" && i > 7) assert.ok(min.y < 0.05, `${steg} svävar: ${min.y}`);
      }
    }
    f.satRorelse("sova", { hojd: 0.6 });
    for (let i = 0; i < 30; i++) f.stega(0.05);
    const { rygg } = matt(`robot ${steg}`), y = matten(T, f, { led: "bal" }).min.y;
    assert.ok(Math.abs(y - (0.57 - rygg.sjunk / 80)) < 0.02, `${steg}: ryggen på ${y}`);
    f.slapp();
  }
});

test("lada och tagg: måtten stämmer med rektangeln i bilden", () => {
  const l = ladaUr([20, 10, 60, 40, 12], 15), { pos } = lada(l), min = (k) => Math.min(...pos.map((p) => p[k])), max = (k) => Math.max(...pos.map((p) => p[k]));
  for (const [k, a, b] of [[0, 21.5, 78.5], [1, 11.5, 48.5], [2, -15, 15]]) assert.ok(Math.abs(min(k) - a) < 1e-9 && Math.abs(max(k) - b) < 1e-9, `led ${k}: ${min(k)} till ${max(k)}`);
  assert.equal(ladYta(l)(50, 30), 15);
  const t = tagg([0, 10, 0], [0, 0, 0], 3);
  assert.deepEqual([Math.min(...t.pos.map((p) => p[1])), Math.max(...t.pos.map((p) => p[1]))], [0, 10]);
});
