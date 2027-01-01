// Möbleringen i 3D-rummet (#1011): 500 slumpade drag, vridningar och ångra, och reglerna för sig.
import { test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { slump, slumpadElev, utan3d } from "./helpers/rum3d-elev.js";

installeraFirebaseStubbe();
installeraWebbStubbe();
await (await import("../src/art-items.js")).loadCollectionArt();
const { skapaMoblering } = await import("../src/rum3d/rum-mobler.js");
const { krockar, djurNyckel, vagFri, arDjur, receptAv } = await import("../src/rum3d/rum-ledigt.js");
const { ladan } = await import("../src/rum3d/rum-lada.js");
const { lasRum3d } = await import("../src/rum3d/rum-data.js");
const { agdaDjur, agdaSaker } = await import("../src/rum3d/rum-agda.js");
const { medPatch } = await import("../src/rum3d/rum-andra.js");
const { itemIdFromKey } = await import("../src/shop-items.js");

/** Som rumSparning, utan server. */
const minne = (sd) => ({
  sd, pokaler: null,
  andra(fn, vad) {
    const svar = fn(this.sd, vad, { pokaler: null });
    if (svar.ok) this.sd = svar.sd;
    return svar;
  },
  vagg(rum, id) {
    this.sd = medPatch(this.sd, { [`${rum ? `extraRooms.${rum - 1}` : "room"}.paletteId`]: id });
    return { ok: true };
  },
});
const elev = (saker, resten = {}) => ({ ownedItems: Object.keys(saker), ownedCounts: saker, room: {}, ...resten });
const mob = (saker, resten) => {
  const spar = minne(elev(saker, resten));
  return Object.assign(skapaMoblering({ spar }), { spar });
};
const iLada = (m, id) => ladan(m.spar.sd).flikar.flatMap((f) => f.saker).find((s) => s.id === id)?.antal ?? 0;
const stall = (m, id, punkt) => {
  m.taUr(id);
  m.till(punkt);
  return m.slapp();
};

/** Varje ägd sak finns precis en gång: framme i ett rum eller i lådan. */
function kollaAllt(sd, vad) {
  const { rum, bort } = lasRum3d(sd), lada = ladan(sd);
  assert.equal(bort.length, 0, vad);
  const framme = new Map(), nycklar = rum.flatMap((r) => Object.keys(r.saker));
  assert.equal(new Set(nycklar).size, nycklar.length, vad);
  for (const n of nycklar) framme.set(itemIdFromKey(n), (framme.get(itemIdFromKey(n)) || 0) + 1);
  const kvar = new Map([...lada.flikar.flatMap((f) => f.saker), ...lada.okanda].map((s) => [s.id, s.antal]));
  for (const { id, antal } of agdaSaker(sd)) assert.equal((framme.get(id) || 0) + (kvar.get(id) || 0), antal, `${vad}: ${id}`);
  const djur = [...rum.flatMap((r) => Object.keys(r.djur)), ...lada.djur.map((d) => d.id)].sort();
  assert.equal(djur.join(), agdaDjur(sd).map((d) => d.id).sort().join(), vad);
  for (const r of rum) {
    assert.equal(JSON.stringify(krockar(r)), "[]", `${vad}, rum ${r.index}`);
    for (const [n, p] of Object.entries(r.saker)) {
      if ("vagg" in p || p.pa) continue;
      const [b, d] = p.r % 2 ? [...receptAv(n).yta].reverse() : receptAv(n).yta;
      assert.ok(Math.abs(p.x) + b / 2 <= r.matt.b / 2 + 1e-6 && Math.abs(p.z) + d / 2 <= r.matt.d / 2 + 1e-6, `${vad}: ${n} sticker ut`);
      assert.equal(((p.x - b / 2) * 2) % 1 || 0, 0, `${vad}: ${n} står utanför rutnätet`);
    }
  }
}

test("500 slumpade drag, vridningar och ångra: inget krockar och allt finns på ett enda ställe", () => {
  const raknat = { slapp: 0, rott: 0, vrid: 0, angra: 0, lada: 0, rum: 0 };
  for (const fro of [1, 2, 3, 4]) {
    const s = slump(fro * 77), sd = slumpadElev(fro);
    sd.ownedItems = [...new Set([...sd.ownedItems, "matbord", "stol", "lavalampa", "tavla", "matta", "soffa", "byra", "rum-2", "rum-litet-1"])];
    sd.ownedCounts = { ...sd.ownedCounts, stol: 6, lavalampa: 3, byra: 2 };
    const spar = minne(sd), m = skapaMoblering({ spar }), fore = JSON.stringify(utan3d(sd));
    const punkt = () => (m.hall && "vagg" in m.hall.punkt
      ? { vagg: s.hel(4), u: s.tal() * 8 - 4, y: s.tal() * 3 } : { x: s.tal() * 9 - 4.5, z: s.tal() * 7 - 3.5 });
    for (let i = 0; i < 125; i++) {
      const lada = ladan(spar.sd), r = m.rum, vad = `frö ${fro}, steg ${i}`;
      const framme = [...Object.keys(r.saker), ...Object.keys(r.djur).map(djurNyckel), "fonster"];
      const val = s.tal();
      if (val < 0.45) {
        const ur = [...lada.flikar.flatMap((f) => f.saker).map((x) => x.id), ...lada.djur.map((d) => djurNyckel(d.id))];
        const [ta, vem] = ur.length && s.chans(0.6) ? ["taUr", s.ur(ur)] : ["lyft", s.ur(framme)];
        m[ta](vem);
        for (let n = s.hel(4); n >= 0; n--) if (s.chans(0.7)) m.till(punkt()); else m.steg(s.hel(3) - 1, s.hel(3) - 1);
        if (s.chans(0.3)) m.vrid();
        if (s.chans(0.1)) m.avbryt();
        const rott = m.hall && !m.hall.ok, innan = JSON.stringify(spar.sd);
        const svar = m.slapp();
        raknat.slapp++;
        if (rott) {
          raknat.rott++;
          assert.ok(!svar.ok && svar.text, vad);
          assert.equal(JSON.stringify(spar.sd), innan, vad);
        }
      } else if (val < 0.6) {
        m.valj(s.ur(framme));
        m.vrid();
        raknat.vrid++;
      } else if (val < 0.7) {
        m.valj(s.ur(framme));
        m.iLadan();
        raknat.lada++;
      } else if (val < 0.8) {
        const ur = lada.flikar.flatMap((f) => f.saker);
        if (ur.length) m.laggUt(s.ur(ur).id);
      } else if (val < 0.95) {
        m.angra();
        raknat.angra++;
      } else {
        m.bytRum(s.hel(m.antalRum));
        raknat.rum++;
      }
      kollaAllt(spar.sd, vad);
      // `tre` skrivs in i rummen; allt annat är orört.
      assert.equal(JSON.stringify(utan3d(spar.sd)), fore, vad);
    }
  }
  assert.ok(Object.values(raknat).every((n) => n >= 10), JSON.stringify(raknat));
});

test("fyra kvartsvarv leder tillbaka, också för en möbel med udda mått", () => {
  for (const id of ["soffa", "sang", "bokhylla", "stol", "matbord", "matta"]) {
    const m = mob({ [id]: 1 });
    stall(m, id, { x: 0, z: 0 });
    const start = JSON.stringify(m.rum.saker[id]);
    for (let i = 0; i < 4; i++) {
      assert.equal(m.vrid().ok, true);
      assert.equal(m.rum.saker[id].r, (i + 1) % 4);
    }
    assert.equal(JSON.stringify(m.rum.saker[id]), start, id);
  }
});

test("en möbel i ett hörn flyttar sig lite när den vrids. I en trång lucka vägrar den", () => {
  const m = mob({ soffa: 1, garderob: 1 }, { ownedCounts: { garderob: 59 } });
  stall(m, "soffa", { x: 0, z: -2.5 });
  assert.equal(m.vrid().ok, true);
  assert.ok(Math.abs(m.rum.saker.soffa.z) <= 1.75);
  m.angra();
  for (let x = -2; x <= 2; x++) for (let z = -2.75; z < 3; z += 0.5) stall(m, "garderob", { x, z });
  m.valj("soffa");
  const svar = m.vrid();
  assert.equal(`${svar.ok} ${svar.text}`, "false Det är för trångt att vrida den här.");
});

test("småsaker: på bordet, följer med när det flyttas och vrids, och ner i lådan med det", () => {
  const m = mob({ matbord: 1, lavalampa: 2, stol: 1 });
  stall(m, "matbord", { x: 1, z: 0.25 });
  m.laggUt("lavalampa");
  assert.equal(m.rum.saker.lavalampa.pa, "matbord");
  const fore = JSON.stringify(m.rum.saker.lavalampa);
  m.lyft("matbord");
  m.till({ x: -2, z: 1 });
  assert.ok(m.syns().saker.lavalampa.pa === "matbord" && m.syns().saker.matbord.x === -2, "lampan följer med redan under draget");
  m.slapp();
  m.vrid();
  assert.equal(JSON.stringify(m.rum.saker.lavalampa), fore);
  m.valj("matbord");
  m.iLadan();
  assert.equal(`${iLada(m, "matbord")} ${iLada(m, "lavalampa")}`, "1 2");
  m.angra();
  assert.equal(JSON.stringify(m.rum.saker.lavalampa), fore);
});

test("två småsaker får inte samma plats på bordet. Utan bord står de på golvet", () => {
  const m = mob({ nattduksbord: 1, lavalampa: 3 });
  stall(m, "nattduksbord", { x: 0.25, z: 0.25 });
  assert.equal(stall(m, "lavalampa", { x: 0.25, z: 0.25 }).ok, true);
  assert.equal(stall(m, "lavalampa", { x: 0.25, z: 0.25 }).ok, false);
  assert.equal(stall(m, "lavalampa", { x: 2, z: 2 }).ok, true);
  assert.equal(m.rum.saker["lavalampa#2"].pa, undefined);
});

test("mattor ligger under möbler, men inte på varandra", () => {
  const m = mob({ matta: 2, soffa: 1 });
  assert.equal(stall(m, "matta", { x: 0, z: 0 }).ok, true);
  assert.equal(stall(m, "soffa", { x: 0, z: 0 }).ok, true);
  assert.equal(stall(m, "matta", { x: 0.5, z: 0.5 }).ok, false);
});

test("väggsaker går längs väggen, runt hörnet, och inte över fönstret eller dörren", () => {
  const m = mob({ tavla: 1 });
  assert.equal(stall(m, "tavla", { vagg: 0, u: 0, y: 1.75 }).ok, false, "fönstret");
  assert.equal(stall(m, "tavla", { vagg: 1, u: -2, y: 1 }).ok, false, "dörren");
  assert.equal(stall(m, "tavla", { vagg: 0, u: 3, y: 2 }).ok, true);
  m.lyft("tavla");
  for (let i = 0; i < 3; i++) m.steg(1, 0);
  assert.equal(m.hall.plats.vagg, 3);
  m.steg(-1, 0);
  assert.equal(m.hall.plats.vagg, 0);
  assert.equal(m.hall.plats.u, 3.5);
  for (let i = 0, v = 0; i < 200; i++) {
    m.steg(1, 0);
    assert.ok(m.hall.plats.vagg === v || m.hall.plats.vagg === (v + 3) % 4);
    v = m.hall.plats.vagg;
  }
});

test("Escape: avbryt lämnar allt som det var, och ur lådan hamnar saken i lådan igen", () => {
  const m = mob({ stol: 1 });
  m.taUr("stol");
  assert.equal(Object.keys(m.syns().saker).join(), "stol#ny");
  assert.equal(m.hall.ok, true, "börjar på en ledig plats");
  m.avbryt();
  assert.equal(`${Object.keys(m.syns().saker)} ${iLada(m, "stol")} ${m.kanAngra}`, " 1 false");
});

test("högst 60 saker och 5 djur, med rätt text", () => {
  const katter = Array.from({ length: 6 }, (_, i) => ({ uid: `katt#${i}x`, id: "katt", pos: { x: 1, y: 1 } }));
  const m = mob({ stol: 61 }, { roomAnimals: katter });
  for (let i = 0; i < 60; i++) assert.equal(m.laggUt("stol").ok, true, `stol ${i}`);
  assert.equal(m.taUr("stol").text, "Det får plats 60 saker i rummet. Lägg tillbaka en först.");
  assert.equal(m.hall, null);
  for (let i = 0; i < 5; i++) assert.equal(m.laggUt(djurNyckel(`katt#${i}x`)).ok, true, `katt ${i}`);
  assert.equal(m.laggUt(djurNyckel("katt#5x")).text, "Det får plats 5 djur. Lägg tillbaka ett först.");
  assert.equal(Object.keys(m.rum.djur)[0], "katt#0x");
});

test("ett djur ur ett annat rum som inte får plats där det släpps är kvar i sitt rum", () => {
  const m = mob({ soffa: 1, "rum-2": 1 }, { roomAnimals: [{ uid: "hund#1", id: "hund", pos: { x: 1, y: 2 } }], extraRooms: { 0: { tre: { v: 1, saker: {}, djur: { "hund#1": { x: 1, z: 1 } } } } } });
  stall(m, "soffa", { x: 0, z: 0, r: 0 });
  const fore = JSON.stringify(m.spar.sd);
  assert.deepEqual(stall(m, "djur:hund~1", { x: 0, z: 0 }), { ok: false, text: "Den får inte plats där. Den är tillbaka där den var." });
  assert.equal(JSON.stringify(m.spar.sd), fore);
  assert.equal(stall(m, "djur:hund~1", { x: 2, z: 2 }).ok, true);
  assert.deepEqual(m.rumLista.map((r) => Object.keys(r.djur)), [["hund#1"], []]);
});

test("ångra: 40 steg, även golv, väggfärg och fönster, och tillbaka till rätt rum", () => {
  const m = mob({ stol: 50, "rum-2": 1 });
  m.golv("rutigt");
  m.farg("mynta");
  m.fonster(false);
  assert.equal(m.syns().fonster, null);
  m.bytRum(1);
  m.laggUt("stol");
  m.bytRum(0);
  m.angra();
  assert.equal(`${m.rum.index} ${Object.keys(m.rum.saker).length}`, "1 0");
  m.angra();
  assert.equal(`${m.rum.index} ${!!m.syns().fonster}`, "0 true");
  m.angra();
  m.angra();
  assert.equal(`${m.rum.golv} ${m.rum.paletteId} ${m.kanAngra}`, "tragolv null false");
  for (let i = 0; i < 45; i++) m.laggUt("stol");
  let steg = 0;
  while (m.kanAngra) { m.angra(); steg++; }
  assert.equal(`${steg} ${Object.keys(m.rum.saker).length}`, "40 5");
});

test("en sak som ställs ner där den stod blir inget steg att ångra", () => {
  const m = mob({ stol: 1 });
  m.laggUt("stol");
  m.lyft("stol");
  m.slapp();
  m.angra();
  assert.equal(m.kanAngra, false);
});

test("vägen från dörren till mitten: en ruta räcker, en mur stoppar", () => {
  const m = mob({ garderob: 9 });
  assert.equal(vagFri(m.rum), true);
  for (let z = -2.5; z < 3; z++) stall(m, "garderob", { x: -2, z, r: 1 });
  assert.equal(Object.keys(m.rum.saker).length, 6);
  assert.equal(vagFri(m.rum), false);
  m.valj("garderob");
  m.iLadan();
  assert.equal(vagFri(m.rum), true);
});

test("ett klick i lådan stänger inte vägen från dörren så länge det finns annan plats", () => {
  const m = mob({ soffa: 1, matbord: 1, sang: 2, garderob: 3, bokhylla: 2, skrivbord: 1 });
  for (const f of ladan(m.spar.sd).flikar) for (const s of f.saker) for (let i = 0; i < s.agda; i++) {
    assert.equal(m.laggUt(s.id).ok, true, s.id);
    assert.equal(vagFri(m.rum), true, s.id);
  }
  assert.ok(!Object.keys(m.rum.djur).some(arDjur));
});
