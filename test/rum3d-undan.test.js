// ============================================================================
// Den som bär något går undan för möblerna i 3D-rummet (#1043), och den som inte bär något går precis som förut.
// Kör: node --test test/rum3d-undan.test.js
// ============================================================================
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { rigg, horn } from "./helpers/figur3d-rigg.js";

let T, REGISTER, skapaFigur, GANGFART, skapaFigur3d, skapaGolv, lasSaker, skapaUndan, vagUndan, hand;
before(async () => {
  T = await rigg();
  ({ REGISTER } = await import("../src/figur3d/register.js"));
  ({ skapaFigur, GANGFART } = await import("../src/figur3d/figur3d.js"));
  ({ skapaFigur3d } = await import("../src/rum3d/rum-figur-3d.js"));
  ({ skapaGolv } = await import("../src/rum3d/rum-golv.js"));
  ({ lasSaker } = await import("../src/rum3d/rum-nara.js"));
  ({ skapaUndan, vagUndan } = await import("../src/rum3d/rum-undan.js"));
  hand = (await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => [id, (await ladda()).recept.plats]))).filter(([, p]) => p === "hand").map(([id]) => id);
});

const rum = (saker) => ({ index: 0, antalRum: 1, matt: { b: 8, d: 6, h: 3 }, saker, djur: {} });
const varld = (saker) => ({ golv: skapaGolv(rum(saker)), lador: lasSaker(rum(saker), []).lador });
async function figuren(avatarId, sak) {
  const figur3d = skapaFigur(T, { avatarId, avatarItems: sak ? [sak] : [], lugnt: true, andas: false });
  assert.equal((await figur3d.klar).visas, true);
  return skapaFigur3d(T, { figur3d, gangfart: GANGFART }, { lugnt: true });
}
const HALL = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
/** Platserna tätt runt möbeln, så nära figuren får gå. */
const intill = ({ golv, lador: [l] }) => {
  const ut = [];
  for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) {
    ut.push({ x: l.x0 + ((l.x1 - l.x0) * k) / 4, z: s < 0 ? l.z0 - 0.1 : l.z1 + 0.1 }, { x: s < 0 ? l.x0 - 0.1 : l.x1 + 0.1, z: l.z0 + ((l.z1 - l.z0) * k) / 4 });
  }
  return ut.filter((p) => golv.fri(p.x, p.z));
};

test("varje sak i handen går fri från möbeln, tätt intill den och åt alla håll", async () => {
  const fel = [];
  for (const avatarId of ["fox", "penguin", "robot", "jul-av-pingvin", "hw-av-spoke"]) for (const sak of hand) {
    const f = await figuren(avatarId, sak);
    assert.ok(f.sak, `${avatarId} ${sak} är mätt`);
    for (const id of ["kok-o", "soffa", "garderob", "bokhylla", "matbord"]) {
      const v = varld({ [id]: { x: 0, z: 0, r: 0 } }), [l] = v.lador;
      for (const p of intill(v)) for (const rot of HALL) {
        const d = vagUndan(p, rot, f.sak, v.lador, v.golv), dit = { x: p.x + d.x, z: p.z + d.z };
        assert.ok(v.golv.fri(dit.x, dit.z));
        f.flytta();
        f.stega({ p: dit, riktning: Math.PI / 2 - rot, dt: 1, gar: false, fart: 0, vila: null });
        const inne = horn(T, f, ["handH"], ["klader", "genom"]).some((q) => q.y < l.y1 && q.x > l.x0 && q.x < l.x1 && q.z > l.z0 && q.z < l.z1);
        if (inne) fel.push(`${avatarId} ${sak} ${id} ${p.x.toFixed(2)},${p.z.toFixed(2)} ${rot.toFixed(1)}`);
      }
    }
    f.slapp();
  }
  assert.deepEqual(fel.slice(0, 20), []);
});

test("den som inte bär något ritas där den går", async () => {
  const f = await figuren("fox", null), v = varld({ "kok-o": { x: 0, z: 0, r: 0 } }), undan = skapaUndan({ lugnt: false });
  assert.equal(f.sak, null);
  for (const p of intill(v)) for (const rot of HALL) assert.deepEqual(undan.stega({ p, rot, sak: f.sak, ...v, dt: 0.05 }), { ...p, ror: false });
  f.slapp();
});

test("i en springa på en halvmeter går figuren inte in i möbeln bredvid, och saken når aldrig ut på andra sidan", async () => {
  const f = await figuren("fox", "gitarr"), v = varld({ bokhylla: { x: 0, z: 0, r: 0 }, garderob: { x: 0, z: 1.25, r: 0 } });
  const [a, b] = v.lador, mitt = (a.z1 + b.z0) / 2;
  assert.ok(b.z0 - a.z1 >= 0.5 - 1e-6 && v.golv.fri(0, mitt), "springan går att gå i");
  for (const rot of HALL) {
    const d = vagUndan({ x: 0, z: mitt }, rot, f.sak, v.lador, v.golv);
    assert.ok(v.golv.fri(d.x, mitt + d.z));
    f.flytta();
    f.stega({ p: { x: d.x, z: mitt + d.z }, riktning: Math.PI / 2 - rot, dt: 1, gar: false, fart: 0, vila: null });
    const inom = horn(T, f, ["handH"], ["klader", "genom"]).filter((q) => q.x > a.x0 && q.x < a.x1);
    assert.ok(inom.every((q) => q.z > a.z0 && q.z < b.z1), `${rot}`);
  }
  f.slapp();
});

test("figuren glider undan och tillbaka. Med minskad rörelse, och i ett nytt rum, är den där direkt", async () => {
  const f = await figuren("fox", "gitarr"), v = varld({ "kok-o": { x: 0, z: 0, r: 0 } }), [l] = v.lador, sak = f.sak;
  const nara = { x: l.x0 - 0.1, z: 0 }, langt = { x: -3, z: 0 }, rot = 0, mal = vagUndan(nara, rot, sak, v.lador, v.golv);
  assert.ok(Math.hypot(mal.x, mal.z) > 0.2);
  const mjuk = skapaUndan({ lugnt: false }), steg = (p) => mjuk.stega({ p, rot, sak, ...v, dt: 1 / 60 });
  assert.equal(steg(langt).x, -3);
  const forst = steg(nara);
  assert.ok(Math.abs(forst.x - nara.x) < 0.2 && forst.ror);
  for (let i = 0; i < 120; i++) steg(nara);
  assert.deepEqual(steg(nara), { x: nara.x + mal.x, z: nara.z + mal.z, ror: false });
  for (let i = 0; i < 120; i++) steg(langt);
  assert.deepEqual(steg(langt), { ...langt, ror: false });
  mjuk.flytta();
  assert.equal(steg(nara).x, nara.x + mal.x);
  const lugn = skapaUndan({ lugnt: true });
  lugn.stega({ p: { x: nara.x, z: -0.04 }, rot, sak, ...v, dt: 1 / 60 });
  assert.equal(lugn.stega({ p: nara, rot, sak, ...v, dt: 1 / 60 }).x, nara.x + mal.x);
  f.slapp();
});

test("på väg förbi och fram till en möbel hinner saken undan, och figuren går aldrig bakåt", async () => {
  const f = await figuren("fox", "gitarr"), sak = f.sak, fel = [];
  for (const id of ["kok-o", "soffa", "garderob", "bokhylla"]) {
    const v = varld({ [id]: { x: 0, z: 0, r: 0 } }), [l] = v.lador;
    for (const [vad, fran, [hx, hz]] of [["förbi", { x: l.x0 - 1.5, z: l.z1 + 0.15 }, [1, 0]], ["fram till", { x: 0.25, z: l.z1 + 1.5 }, [0, -1]]]) {
      const undan = skapaUndan({ lugnt: false }), rot = Math.atan2(hx, hz), [s, c] = [Math.sin(rot), Math.cos(rot)];
      let p = fran, djupt = 0, bakat = 0, fore = null;
      for (let i = 0; i < 90; i++) {
        p = v.golv.ga(p, (hx * 2.5) / 60, (hz * 2.5) / 60);
        const r = undan.stega({ p, rot, sak, ...v, dt: 1 / 60 }), horn4 = [[sak.x0, sak.z0], [sak.x0, sak.z1], [sak.x1, sak.z0], [sak.x1, sak.z1]].map(([a, b]) => [a * c + b * s + r.x, b * c - a * s + r.z]);
        const [X, Z] = [0, 1].map((k) => horn4.map((h) => h[k]));
        djupt = Math.max(djupt, Math.min(Math.max(...X) - l.x0, l.x1 - Math.min(...X), Math.max(...Z) - l.z0, l.z1 - Math.min(...Z)));
        if (fore && vad === "förbi") bakat = Math.max(bakat, (fore.x - r.x) * hx + (fore.z - r.z) * hz);
        fore = r;
      }
      if (djupt > 0.1 || bakat > 0.005) fel.push(`${id} ${vad}: ${djupt.toFixed(2)} in, ${bakat.toFixed(2)} bakåt`);
    }
  }
  f.slapp();
  assert.deepEqual(fel, []);
});
