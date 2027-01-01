// ============================================================================
// Plaggen i 3D-rummet (#1043): det figuren bär mot sängarna och stolarna. Saken i handen ligger på täcket, den på ryggen sticker
// fram på kudden, hattarna går fria från gaveln och hängmattans stolpar, och mantlar och vingar från ryggstöden.
// Kör: node --test test/rum3d-plagg.test.js
// ============================================================================
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { rigg, horn } from "./helpers/figur3d-rigg.js";

let T, REGISTER, skapaFigur, GANGFART, skapaFigur3d, sittplats, sovplats, tackeYta, receptFor, SANGAR, plagg;
before(async () => {
  T = await rigg();
  ({ REGISTER } = await import("../src/figur3d/register.js"));
  ({ skapaFigur, GANGFART } = await import("../src/figur3d/figur3d.js"));
  ({ skapaFigur3d } = await import("../src/rum3d/rum-figur-3d.js"));
  ({ sittplats, sovplats } = await import("../src/rum3d/rum-vila.js"));
  ({ tackeYta } = await import("../src/rum3d/rum-tacke.js"));
  ({ receptFor } = await import("../src/rum3d/recept.js"));
  SANGAR = Object.keys((await import("../src/rum3d/recept/sovrum.js")).SOVRUM).filter((id) => receptFor(id).sov);
  plagg = await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => [id, (await ladda()).recept.plats]));
});

const FIGURER = ["fox", "penguin", "robot", "jul-av-tomtenisse"];
const pa = (plats) => plagg.filter(([, p]) => p === plats).map(([id]) => id);

/** Figuren med ett plagg, i rummets hand. i(id) lägger eller sätter den i möbeln, som står mitt i origo. */
async function kladd(avatarId, sak) {
  const figur3d = skapaFigur(T, { avatarId, avatarItems: [sak], lugnt: true, andas: false });
  assert.equal((await figur3d.klar).visas, true);
  const f = skapaFigur3d(T, { figur3d, gangfart: GANGFART }, { lugnt: true }), matt = f.matt();
  return {
    matt, slapp: f.slapp,
    i(id) {
      const recept = receptFor(id), rad = { nyckel: id, recept, plats: { x: 0, z: 0, r: 0 } }, vila = recept.sov ? sovplats(rad, matt) : sittplats(rad, { x: 0, z: 2 }, f.utanpa());
      f.flytta();
      for (let n = 0; n < 2; n++) f.stega({ p: { x: 0, z: 2 }, riktning: 0, dt: 1, gar: false, fart: 0, vila });
      return { recept, vila, p: horn(T, f, null, ["klader", "genom"]), kropp: horn(T, f, ["bal"], ["kropp"]) };
    },
  };
}
/** Så djupt inne i delen punkten är, minus = utanför. Lådor och rör, utan de runda hörnen. */
function djupI({ form, matt, pos, vrid = [0, 0, 0] }) {
  const inat = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...vrid)), new T.Vector3(1, 1, 1)).invert(), q = new T.Vector3();
  return (p) => {
    q.copy(p).applyMatrix4(inat);
    if (form === "lada") return Math.min(matt[0] / 2 - Math.abs(q.x), matt[1] / 2 - Math.abs(q.y), matt[2] / 2 - Math.abs(q.z));
    return Math.min(Math.max(matt[0], matt[1]) - Math.hypot(q.x, q.z), matt[2] / 2 - Math.abs(q.y));
  };
}

test("i sängen ligger saken i handen på täcket och inte under det, och inte längre ut än sängen", async () => {
  const fel = [];
  for (const avatarId of FIGURER) for (const sak of pa("hand")) {
    const f = await kladd(avatarId, sak);
    assert.ok(f.matt.sak.length > 50, `${avatarId} ${sak}: saken är mätt`);
    for (const id of SANGAR) {
      const { vila, p } = f.i(id), yta = tackeYta(vila, f.matt), { sov } = vila, bred = receptFor(id).yta[sov.langs === "x" ? 1 : 0];
      // Det som är ovanför madrassen: ballongens snöre hänger ner i den.
      const ovan = p.map((v) => (sov.langs === "x" ? [-v.z, v.x, v.y - sov.hojd] : [v.x, v.z, v.y - sov.hojd])).filter(([, langs, y]) => y > 0.06 && langs > vila.langs + 0.36);
      const under = ovan.filter(([x, z, y]) => y < yta(x, z) - 0.01).length / Math.max(1, ovan.length);
      const ut = Math.max(...f.matt.sak.map(([sida]) => vila.at + sida)) - bred / 2;
      if (under > 0.2) fel.push(`${avatarId} ${sak} ${id}: ${Math.round(under * 100)} % under täcket`);
      if (ut > 0.1) fel.push(`${avatarId} ${sak} ${id}: ${ut.toFixed(2)} utanför sängen`);
    }
    f.slapp();
  }
  assert.deepEqual(fel, []);
});

test("i sängen sticker det på ryggen fram ovanför täcket", async () => {
  const fel = [];
  for (const avatarId of FIGURER) for (const sak of pa("rygg")) {
    const f = await kladd(avatarId, sak);
    for (const id of SANGAR) {
      const { p, vila, recept } = f.i(id), x = recept.sov.langs === "x";
      const syns = p.filter((v) => v.y > recept.sov.hojd && (x ? v.x - vila.huvud.x : v.z - vila.huvud.z) < 0.34).length / p.length;
      if (syns < 0.2) fel.push(`${avatarId} ${sak} ${id}: ${Math.round(syns * 100)} %`);
    }
    f.slapp();
  }
  assert.deepEqual(fel, []);
});

test("ingen hatt går genom gaveln eller hängmattans stolpar", async () => {
  const fel = [];
  for (const avatarId of [...FIGURER, "frog", "rabbit"]) for (const sak of pa("hatt")) {
    const f = await kladd(avatarId, sak);
    for (const id of SANGAR) {
      const { p, recept } = f.i(id);
      const delar = id === "hangmatta"
        ? [-0.4, 0.4].map((z0) => (v) => 0.045 - Math.hypot(v.x + 0.94, v.z - z0 * (1 - v.y / 1.32)))
        : recept.delar.filter((d) => d.form === "lada" && d.pos[2] < recept.sov.fran).map(djupI);
      const djup = Math.max(0, ...delar.flatMap((d) => p.map(d)));
      if (djup > 0.015) fel.push(`${avatarId} ${sak} ${id}: ${djup.toFixed(3)}`);
    }
    f.slapp();
  }
  assert.deepEqual(fel, []);
});

test("mantlar, vingar och säcken går inte genom stolarnas ryggstöd", async () => {
  const STOLAR = ["koksstol", "barnstol", "matbank", "gungstol", "fatolj", "soffa", "toalett"], fel = [];
  for (const avatarId of FIGURER) for (const sak of pa("rygg")) {
    const f = await kladd(avatarId, sak);
    for (const id of STOLAR) {
      const { p, recept } = f.i(id), { sitt: [hojd] } = recept;
      // Ryggstödet: det bakom sitsen som når högre än den.
      const stod = recept.delar.filter((d) => ["lada", "cyl"].includes(d.form) && d.pos[2] < -0.1 && d.pos[1] + d.matt[d.form === "lada" ? 1 : 2] / 2 > hojd + 0.1).map(djupI);
      const inne = p.filter((v) => stod.some((d) => d(v) > 0)).length / p.length;
      if (inne > 0.02) fel.push(`${avatarId} ${sak} ${id}: ${(inne * 100).toFixed(1)} %`);
    }
    f.slapp();
  }
  assert.deepEqual(fel, []);
});

test("utan något på ryggen sitter figuren framför stolarnas ryggstöd, också den som är djup", async () => {
  const fel = [];
  for (const avatarId of [...FIGURER, "hedgehog", "owl"]) {
    const f = await kladd(avatarId, "keps");
    for (const id of ["koksstol", "barnstol", "matbank"]) {
      const { kropp, recept } = f.i(id), { sitt: [hojd] } = recept;
      const stod = recept.delar.filter((d) => d.form === "lada" && d.pos[2] < -0.1 && d.pos[1] > hojd + 0.1), bak = Math.min(...stod.map((d) => d.pos[2] - d.matt[2] / 2)), halv = Math.max(...stod.map((d) => d.matt[0] / 2)), topp = Math.max(...stod.map((d) => d.pos[1] + d.matt[1] / 2));
      const ut = bak - Math.min(...kropp.filter((v) => Math.abs(v.x) < halv && v.y > hojd + 0.08 && v.y < topp).map((v) => v.z));
      if (ut > 0.01) fel.push(`${avatarId} ${id}: ${ut.toFixed(3)} bakom ryggstödet`);
    }
    f.slapp();
  }
  assert.deepEqual(fel, []);
});

test("barnstolens skål göms i magen på alla figurer, med mantel, med vingar och utan", async () => {
  const fel = [], [hojd, langst, mantel] = receptFor("barnstol").sitt;
  const skal = receptFor("barnstol").delar.filter((d) => d.form === "cyl" && d.pos[1] > 0.7 && d.pos[2] > 0);
  assert.equal(skal.length, 3, "skålen, maten och skeden");
  for (const avatarId of Object.keys(REGISTER.figurer)) {
    const f = skapaFigur(T, { avatarId, lugnt: true, andas: false });
    await f.klar;
    f.satRorelse("sitta", { hojd });
    for (let n = 0; n < 2; n++) f.stega(1);
    f.grupp.updateMatrixWorld(true);
    const m = f.grupp.getObjectByName("kropp"), ix = m.geometry.index?.array, antal = ix?.length ?? m.geometry.attributes.position.count, h = Array.from({ length: m.geometry.attributes.position.count }, (_, i) => m.getVertexPosition(i, new T.Vector3()).applyMatrix4(m.matrixWorld));
    for (const d of skal) {
      const g = new T.CylinderGeometry(d.matt[0] + (d.kant ?? 0), d.matt[1] + (d.kant ?? 0), d.matt[2], 8), at = new T.Matrix4().compose(new T.Vector3(...d.pos), new T.Quaternion().setFromEuler(new T.Euler(...(d.vrid ?? [0, 0, 0]))), new T.Vector3(1, 1, 1));
      for (let i = 0; i < g.attributes.position.count; i++) {
        const q = new T.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(at);
        let bak = Infinity, fram = -Infinity; // kroppens yta rakt bakom och framför punkten
        for (let t = 0; t < antal; t += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => h[ix ? ix[t + k] : t + k]), D = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
          if (Math.abs(D) < 1e-12) continue;
          const u = ((b.y - c.y) * (q.x - c.x) + (c.x - b.x) * (q.y - c.y)) / D, v = ((c.y - a.y) * (q.x - c.x) + (a.x - c.x) * (q.y - c.y)) / D;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = u * a.z + v * b.z + (1 - u - v) * c.z;
          [bak, fram] = [Math.min(bak, z), Math.max(fram, z)];
        }
        for (const dit of [langst, (langst + mantel) / 2, mantel]) if (q.z > fram + dit || q.z < bak + dit) fel.push(`${avatarId} ${dit}: ${q.toArray().map((v) => v.toFixed(2))} syns`);
      }
      g.dispose();
    }
    f.slapp();
  }
  assert.deepEqual(fel.slice(0, 20), []);
});
