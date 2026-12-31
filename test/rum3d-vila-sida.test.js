// ============================================================================
// Sitta och sova i den riktiga rumssidan (#1029): inget läses eller skrivs, texten på knappen, och ritanropen i värsta fallet
// med figuren i 3D med kläder, julens ljusslinga, 40 saker och fem djur. Kör: node --test test/rum3d-vila-sida.test.js
// ============================================================================
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { matRum } from "../admin/qa-rum3d/matrum.mjs";
import { TESTREGISTER } from "../preview/figurer-3d/testplagg.js";
import { REGISTER } from "../src/figur3d/register.js";
import { skapaSidRigg } from "./helpers/rum3d-sida.js";

let rigg;
before(async () => { rigg = await skapaSidRigg(); });
afterEach(() => {
  delete document.documentElement.dataset.jul;
  return rigg.efterVarje();
});
after(() => rigg.stada());

const tipset = (s) => { const k = s.rot.querySelector(".rum3d-anvand"); return k.hidden ? null : [...k.children].map((d) => d.textContent); };
const elev = (saker, o = {}) => ({
  avatarId: "fox", avatarItems: [], ownedItems: Object.keys(saker), ownedCounts: {}, coins: 1,
  room: { placements: {}, tre: { v: 1, saker, djur: {} } }, ...o,
});

test("att sova, sitta, vakna och resa sig läser och skriver ingenting", async () => {
  // Sängen står framför dörren till höger om eleven, soffan mitt emot.
  const s = await rigg.oppna(elev({ sang: { x: -1.25, z: 1.25, r: 0 }, soffa: { x: 1.75, z: -2.5, r: 0 } }));
  await s.gaIn();
  const { logg } = rigg.data.fs.rakna;
  assert.ok(logg.length > 0, "räknaren räknar");
  const fore = logg.length, sd = JSON.stringify(s.sd());
  for (const [mal, tips, uppe] of [[{ x: -2.4, z: 1.6 }, ["Tryck E för att ", "sova"], "vakna"], [{ x: 1.75, z: -1.6 }, ["Tryck E: ", "sätt dig"], "res dig"]]) {
    await s.gaTill(() => mal, () => tipset(s)?.[1] === tips[1]);
    assert.deepEqual(tipset(s), tips);
    for (let i = 0; i < 3; i++) {
      await s.tangent("e");
      await s.steg(2);
      assert.deepEqual(tipset(s), ["Tryck E: ", uppe]);
      await s.tangent(i ? " " : "e");
      await s.steg(1);
      assert.deepEqual(tipset(s), tips);
    }
  }
  await s.steg(5);
  assert.equal(logg.slice(fore).join(), "");
  assert.equal(rigg.data.lista.length, 0);
  assert.equal(JSON.stringify(s.sd()), sd);
});

test("knappen på en pekskärm: samma knapp väcker och lägger figuren", async () => {
  const s = await rigg.oppna(elev({ sang: { x: -1.25, z: 1.25, r: 0 } }));
  await s.gaIn();
  await s.gaTill(() => ({ x: -2.4, z: 1.6 }), () => tipset(s)?.[1] === "sova");
  await s.knapp("sova");
  await s.steg(1);
  await s.knapp("vakna");
  await s.steg(1);
  assert.equal(tipset(s)[1], "sova");
});

test("värsta fallet: 40 saker, fem djur, julens ljus och figuren går, med kläder på alla platser: högst 112 ritanrop", async (t) => {
  document.documentElement.dataset.jul = "1";
  const rum = matRum({ antal: 40, djur: 0 }), ids = Object.keys(rum.saker).map((n) => n.split("#")[0]);
  // Alla plagg som finns, och provsidans genomskinliga glasögon och ballong: fyra ritanrop, så många som en figur kan ge.
  const egna = Object.keys(REGISTER.plagg), prov = Object.fromEntries(Object.entries(TESTREGISTER.plagg).filter(([id]) => !egna.includes(id)));
  Object.assign(REGISTER.plagg, prov);
  try {
    const s = await rigg.oppna(elev({}, {
      avatarItems: Object.keys(TESTREGISTER.plagg),
      ownedItems: [...Object.keys(TESTREGISTER.plagg), ...new Set(ids)],
      ownedCounts: Object.fromEntries([...new Set(ids)].map((id) => [id, ids.filter((x) => x === id).length])),
      room: { placements: {}, tre: { v: 1, saker: rum.saker, djur: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`hund#${n}`, { x: n - 3, z: 0 }])) } },
      roomAnimals: [1, 2, 3, 4, 5].map((n) => ({ uid: `hund#${n}`, id: "hund", name: `Hund ${n}`, pos: { x: 20, y: 80 } })),
    }));
    assert.equal(s.scen.tre.saker.alla().length, 45);
    /** Allt som syns, också utanför bilden, och allt som kastar skugga: mer än så kan en bild aldrig kosta. */
    const kostar = (rot = s.scen.tre.scen) => {
      let antal = 0;
      rot.traverseVisible((o) => {
        if (!(o.isMesh || o.isSprite || o.isPoints) || !o.geometry.attributes.position?.count) return;
        for (const m of [o.material].flat()) antal += m.transparent && m.side === rigg.T.DoubleSide && !m.forceSinglePass ? 2 : 1;
        if (o.isMesh && o.castShadow) antal++;
      });
      return antal;
    };
    await s.gaIn();
    assert.ok(s.figur.name.startsWith("figur:"), "figuren är i 3D");
    assert.equal(kostar(s.figur), 4);
    let gar = 0;
    for (let i = 0; i < 24; i++) {
      await s.hall(i % 3 ? "a" : "w", 0.3);
      gar = Math.max(gar, kostar());
    }
    t.diagnostic(`ritanrop med skuggan: ${gar} när figuren går`);
    assert.ok(gar <= 112 && gar > 60, `${gar}`);
  } finally {
    for (const id of Object.keys(prov)) delete REGISTER.plagg[id];
  }
});
