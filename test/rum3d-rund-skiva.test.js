// Småsaker på runda och ovala bord (#1017): hörnen är luft, så där får inget ställas. Det som redan står där står kvar.
// Kör: node --test test/rum3d-rund-skiva.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

installeraFirebaseStubbe();
installeraWebbStubbe();
await (await import("../src/art-items.js")).loadCollectionArt();
const { GRUPPER, receptFor } = await import("../src/rum3d/recept.js");
const { ledigPlats, prova, vriden } = await import("../src/rum3d/rum-ledigt.js");
const { platsIRum } = await import("../src/rum3d/rum-plats.js");
const { skapaMoblering } = await import("../src/rum3d/rum-mobler.js");
const { RUM_MATT } = await import("../src/rum3d/rum-tal.js");

const RUNDA = ["matbord", "rundbord"];
const SMA = Object.values(GRUPPER).flatMap((g) => Object.entries(g)).filter(([, r]) => r.sort === "smasak").map(([id]) => id);
const rum = (saker) => ({ index: 0, antalRum: 1, matt: RUM_MATT.normal, fonster: { borta: true }, saker, djur: {} });
/** Bordet står så att det ligger rätt i rutnätet, i alla fyra vridningar. */
const bord = (id, r) => {
  const [b, d] = receptFor(id).yta, [bx, bz] = r % 2 ? [d, b] : [b, d];
  return { x: bx % 1 ? 0.25 : 0, z: bz % 1 ? 0.25 : 0, r };
};
const iRummet = (id, r, p) => platsIRum({ [id]: bord(id, r), sak: { pa: id, r: 0, ...p } }, "sak");

test("i ett hörn får saken inte plats, men i mitten och mitt på kanterna, hur bordet än är vridet", () => {
  for (const [id, horn, fria] of [
    ["matbord", { x: 0.75, z: 0.5 }, [[0.25, 0], [0.75, 0], [0.25, 0.5]]],
    ["rundbord", { x: 0.5, z: 0.5 }, [[0, 0], [0.5, 0], [0, 0.5]]],
  ]) for (const r of [0, 1, 2, 3]) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const svar = (x, z) => prova(rum({ [id]: bord(id, r) }), "nallebjorn", iRummet(id, r, { x: sx * x, z: sz * z }));
    const nej = svar(horn.x, horn.z);
    assert.ok(!nej.ok && nej.plats.pa === id, `${id} r=${r}: hörnet ${sx} ${sz}`);
    for (const [x, z] of fria) assert.ok(svar(x, z).ok, `${id} r=${r}: ${x * sx}, ${z * sz}`);
  }
});

test("en avlång sak får inte sticka ut över kanten fast mitten är innanför", () => {
  for (const id of RUNDA) for (const r of [0, 1]) {
    const x = receptFor(id).yta[0] / 2 - 0.5, r0 = rum({ [id]: bord(id, r) });
    assert.equal(prova(r0, "bordslopare", { ...iRummet(id, r, { x, z: 0.5 }), r }).ok, false, `${id} r=${r} ute i hörnet`);
    assert.equal(prova(r0, "bordslopare", { ...iRummet(id, r, { x, z: 0 }), r }).ok, true, `${id} r=${r} längs mitten`);
  }
});

test("alla småsaker får plats på bordet från lådan, och går att vrida där", () => {
  assert.ok(SMA.length > 15);
  for (const id of RUNDA) for (const r of [0, 1, 2, 3]) for (const sak of SMA) {
    const r0 = rum({ [id]: bord(id, r) }), plats = ledigPlats(r0, sak);
    assert.equal(plats.pa, id, `${sak} på ${id} r=${r}`);
    const vridet = vriden(rum({ ...r0.saker, [sak]: plats }), sak);
    assert.equal(vridet?.pa, id, `${sak} vrids på ${id} r=${r}`);
  }
});

const minne = (saker) => {
  const spar = {
    sd: { ownedItems: Object.keys(saker), ownedCounts: Object.fromEntries(Object.keys(saker).map((k) => [k, 1])), room: { tre: { v: 1, saker, djur: {} } } },
    pokaler: null,
    andra(fn, vad) {
      const svar = fn(this.sd, vad, { pokaler: null });
      if (svar.ok) this.sd = svar.sd;
      return svar;
    },
  };
  return skapaMoblering({ spar });
};

test("en sak som redan är sparad i ett hörn står kvar: när rummet öppnas, och när bordet flyttas och vrids", () => {
  for (const [id, x, z] of [["matbord", 0.75, 0.5], ["rundbord", 0.5, 0.5]]) {
    const sparad = { pa: id, x, z, r: 0 }, m = minne({ [id]: bord(id, 0), nallebjorn: sparad });
    const kvar = (nar) => assert.deepEqual({ ...m.rum.saker.nallebjorn }, sparad, `${id} ${nar}`);
    kvar("öppnat");
    m.lyft(id);
    m.till({ x: 1.25, z: 1.25 });
    assert.ok(m.slapp().ok);
    assert.ok(m.rum.saker[id].x > 0.5);
    kvar("flyttat");
    m.valj(id);
    assert.ok(m.vrid().ok);
    assert.equal(m.rum.saker[id].r, 1);
    kvar("vridet");
    m.lyft("nallebjorn");
    m.slapp();
    kvar("lyft och släppt på samma ställe");
  }
});

test("bord utan fältet: varje ruta på skivan duger, också hörnen", () => {
  const ovriga = Object.values(GRUPPER).flatMap((g) => Object.entries(g)).filter(([, r]) => r.bord && !r.rundSkiva);
  assert.ok(ovriga.length > 8);
  for (const [id, { yta: [b, d] }] of ovriga) for (const r of [0, 1]) {
    for (let x = 0.25 - b / 2; x < b / 2; x += 0.5) for (let z = 0.25 - d / 2; z < d / 2; z += 0.5) {
      const svar = prova(rum({ [id]: bord(id, r) }), "nallebjorn", iRummet(id, r, { x, z }));
      assert.ok(svar.ok && svar.plats.pa === id && Math.abs(svar.plats.x - x) < 1e-9 && Math.abs(svar.plats.z - z) < 1e-9, `${id} r=${r} ${x}, ${z}`);
    }
  }
});
