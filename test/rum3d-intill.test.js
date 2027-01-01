// ============================================================================
// Nära en möbel dras det figuren bär in framför kroppen (#1043): mjukt, utan fladder, och bara för den som bär något.
// Kör: node --test test/rum3d-intill.test.js
// ============================================================================
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { avtryck, horn, rigg } from "./helpers/figur3d-rigg.js";

let T, REGISTER, skapaFigur, GANGFART, skapaFigur3d, skapaGolv, lasSaker, intill, hand;
before(async () => {
  T = await rigg();
  ({ REGISTER } = await import("../src/figur3d/register.js"));
  ({ skapaFigur, GANGFART } = await import("../src/figur3d/figur3d.js"));
  ({ skapaFigur3d } = await import("../src/rum3d/rum-figur-3d.js"));
  ({ skapaGolv } = await import("../src/rum3d/rum-golv.js"));
  ({ lasSaker } = await import("../src/rum3d/rum-nara.js"));
  ({ intill } = await import("../src/rum3d/rum-intill.js"));
  hand = (await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => [id, (await ladda()).recept.plats]))).filter(([, p]) => p === "hand").map(([id]) => id);
});

const varld = (saker) => {
  const rum = { index: 0, antalRum: 1, matt: { b: 8, d: 6, h: 3 }, saker, djur: {} };
  return { golv: skapaGolv(rum), lador: lasSaker(rum, []).lador };
};
const KOKSO = { "kok-o": { x: 0, z: 0, r: 0 } }, SPRINGA = { bokhylla: { x: 0, z: 0, r: 0 }, garderob: { x: 0, z: 1, r: 0 } }; // en halv meter emellan
async function ladda(avatarId, saker, lugnt = true) {
  const figur = skapaFigur(T, { avatarId, avatarItems: saker, lugnt, andas: false });
  assert.equal((await figur.klar).visas, true);
  return figur;
}

test("talen är 0 på fritt golv, 1 intill möbeln, och ändras jämnt när figuren går och vrider sig", () => {
  const { lador } = varld(KOKSO), [l] = lador;
  assert.deepEqual(intill({ x: -3, z: 2 }, 0, lador), { sida: 0, fram: 0 });
  assert.equal(intill({ x: 0, z: l.z1 + 0.1 }, 0, lador).sida, 1, "möbeln på handens sida");
  assert.equal(intill({ x: 0, z: l.z1 + 0.1 }, Math.PI, lador).sida, 0, "möbeln på andra sidan");
  const rakt = intill({ x: 0, z: l.z1 + 0.1 }, -Math.PI / 2, lador);
  assert.ok(rakt.sida < 0.1 && rakt.fram > 0.8, "möbeln framför");
  assert.deepEqual(intill({ x: 0, z: 0 }, 0, [{ ...l, y1: 0.3 }, { ...l, nyckel: "djur:x" }]), { sida: 0, fram: 0 }, "låga saker och djur räknas inte");
  for (const saker of [KOKSO, SPRINGA]) {
    const v = varld(saker).lador, skillnad = (a, b) => Math.max(Math.abs(a.sida - b.sida), Math.abs(a.fram - b.fram));
    for (let x = -2; x < 2; x += 0.07) for (const z of [0.5, 0.65, 1]) for (let r = 0; r < 6.3; r += 0.3) {
      const har = intill({ x, z }, r, v);
      assert.ok(skillnad(har, intill({ x: x + 0.005, z }, r, v)) < 0.1 && skillnad(har, intill({ x, z }, r + 0.01, v)) < 0.1, `${x} ${z} ${r}`);
    }
  }
});

test("armen rör sig mjukt och utan fladder längs möbler, genom en springa och när figuren snurrar där, också med minskad rörelse", async () => {
  const fel = [];
  for (const lugnt of [false, true]) for (const [vad, saker, start, hall, fart, byten] of [
    ["längs köksön", KOKSO, { x: 3, z: -0.65 }, () => Math.PI, 2.5, 1],
    ["fram till köksön", KOKSO, { x: 0.25, z: 2.5 }, () => -Math.PI / 2, 2.5, 0],
    ["genom springan", SPRINGA, { x: -3, z: 0.5 }, () => 0, 2.5, 1],
    ["tillbaka", SPRINGA, { x: 3, z: 0.5 }, () => Math.PI, 2.5, 1],
    ["snurrar i springan", SPRINGA, { x: 0, z: 0.5 }, (t) => t * Math.PI, 0, 4],
  ]) {
    const figur = await ladda("fox", ["gitarr"], lugnt), { golv, lador } = varld(saker), led = figur.grupp.getObjectByName("handH");
    let p = start, fore = null, langst = 0, senast = null, hallet = 0, antal = 0;
    for (let i = 0; i < 120; i++) {
      const r = hall(i / 60);
      if (fart) p = golv.ga(p, (Math.cos(r) * fart) / 60, (Math.sin(r) * fart) / 60);
      const nu = intill(p, r, lador);
      figur.satIntill(nu);
      figur.satRorelse(fart ? "ga" : "sta", fart ? { tempo: fart / GANGFART } : {});
      figur.stega(1 / 60);
      figur.grupp.updateMatrixWorld(true);
      const h = led.getWorldPosition(new T.Vector3());
      if (fore) langst = Math.max(langst, h.distanceTo(fore));
      fore = h;
      if (senast !== null && Math.abs(nu.sida - senast) > 1e-4) {
        const s = Math.sign(nu.sida - senast);
        if (hallet && s !== hallet) antal++;
        hallet = s;
      }
      senast = nu.sida;
    }
    if (langst > 0.07 || antal > byten) fel.push(`${vad}${lugnt ? ", minskad rörelse" : ""}: ${(100 * langst).toFixed(1)} cm på en bild, vänder ${antal} gånger`);
    figur.slapp();
  }
  assert.deepEqual(fel, []);
});

test("längs en rad möbler stannar armen inne förbi luckorna, och kommer ut lika fort som förut efter den sista", async () => {
  const fel = [], bredd = (id) => varld({ [id]: { x: 0, z: 0, r: 0 } }).lador[0];
  for (const lucka of [0.25, 0.5]) for (const avstand of [0.1, 0.3]) for (const hall of [1, -1]) for (const lugnt of [false, true]) {
    // Framsidorna ligger i samma linje, på handens sida när figuren går åt `hall`.
    const saker = {};
    let x = -2;
    for (const id of ["bokhylla", "garderob", "tv"]) {
      const l = bredd(id), b = l.x1 - l.x0;
      saker[id] = { x: x + b / 2, z: (hall * (l.z1 - l.z0)) / -2, r: 0 };
      x += b + lucka;
    }
    const { lador } = varld(saker), slut = x - lucka, figur = await ladda("fox", ["gitarr"], lugnt), arm = figur.grupp.getObjectByName("armH");
    const start = hall > 0 ? -3.5 : slut + 1.5, sist = hall > 0 ? slut : -2, riktning = hall > 0 ? 0 : Math.PI;
    let inne = false, minst = 1, ute = null, allra = 0;
    for (let i = 0; i < 240; i++) {
      const p = { x: start + (hall * 2.5 * i) / 60, z: hall * avstand }, { sida } = intill(p, riktning, lador), kvar = (sist - p.x) * hall;
      figur.satIntill({ sida, fram: 0 });
      figur.satRorelse("sta");
      figur.stega(1 / 60);
      allra = Math.max(allra, arm.rotation.x * -1);
      if (sida > 0.95) inne = true;
      if (inne && kvar > 0.15) minst = Math.min(minst, sida);
      if (kvar < 0 && ute === null && arm.rotation.x * -1 < 0.1 * allra) ute = -kvar / 2.5;
    }
    if (!inne || minst < 0.9 || ute === null || ute > 0.5) fel.push(`lucka ${lucka}, ${avstand} m, ${hall}: minst ${minst.toFixed(2)}, ute efter ${ute?.toFixed(2)} s`);
    figur.slapp();
  }
  assert.deepEqual(fel, []);
});

test("indragen är saken framför kroppen, och ungefär hälften av den går fri från en möbel tätt intill", async () => {
  const fel = [];
  let allt = 0, antal = 0;
  for (const avatarId of ["fox", "penguin", "robot", "elephant", "jul-av-pingvin"]) for (const sak of hand) {
    const figur = await ladda(avatarId, [sak]), vid = () => horn(T, figur, ["handH"], ["klader", "genom"]), mitt = (p, a) => p.reduce((s, q) => s + q[a], 0) / p.length;
    figur.stega(1);
    const ute = vid();
    figur.satIntill({ sida: 1, fram: 0 });
    for (let i = 0; i < 4; i++) figur.stega(1);
    const inne = vid();
    // En möbel tätt intill börjar en decimeter från figurens mitt.
    allt += inne.filter((q) => q.x > 0.1).length / inne.length;
    antal++;
    if (mitt(inne, "x") > mitt(ute, "x") - 0.15 || mitt(inne, "z") < mitt(ute, "z") + 0.05) fel.push(`${avatarId} ${sak}`);
    figur.slapp();
  }
  assert.deepEqual(fel, []);
  assert.ok(allt / antal < 0.5, `${(100 * allt) / antal} % i möbeln`);
});

test("figuren ritas där den går, och den som inte bär något eller sitter och sover ser ut precis som förut", async () => {
  for (const [saker, rorelse, hojd] of [[["keps"], "sta"], [["keps"], "ga"], [["gitarr"], "sitta", 0.5], [["gitarr"], "sova", 0.5]]) {
    const [a, b] = [await ladda("fox", saker), await ladda("fox", saker)];
    b.satIntill({ sida: 1, fram: 1 });
    for (const f of [a, b]) {
      f.satRorelse(rorelse, hojd ? { hojd } : {});
      for (let i = 0; i < 5; i++) f.stega(0.3);
    }
    assert.equal(avtryck(T, a), avtryck(T, b), `${saker} ${rorelse}`);
    a.slapp();
    b.slapp();
  }
  const figur3d = await ladda("fox", ["gitarr"]), f = skapaFigur3d(T, { figur3d, gangfart: GANGFART }, { lugnt: true });
  f.satIntill({ sida: 1, fram: 0 });
  f.stega({ p: { x: 1.3, z: -0.7 }, riktning: 0.4, dt: 0.1, gar: false, fart: 0, vila: null });
  assert.deepEqual([f.grupp.position.x, f.grupp.position.z], [1.3, -0.7]);
  f.slapp();
});
