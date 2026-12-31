// Plattan under saken man flyttar och konturen runt den valda (#1028), mot den riktiga scenen.
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { ritanrop, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { exempelRum } from "../preview/rum-3d-exempel.js";
import { receptAv } from "../src/rum3d/rum-ledigt.js";

let rigg, T, skapaMarkor;
before(async () => {
  rigg = await skapaRumRigg();
  T = rigg.T;
  ({ skapaMarkor } = await import("../src/rum3d/rum-markor.js"));
});
afterEach(() => rigg.stangAlla());
after(() => rigg.stada());

const GUL = "ffb400", ROD = "e5484d";

function starta(karta, o = {}) {
  const { scen } = rigg.starta({ antal: 0, lugnt: true, ...o }), markor = skapaMarkor(scen), { matt } = exempelRum({ antal: 0 });
  scen.visaSaker(karta);
  const [platta, tecken] = markor.grupp.children;
  const visa = (nyckel, lage) => { markor.visa({ karta, fonster: null, matt, nyckel, lage }); scen.ruta(0, 0); markor.grupp.updateMatrixWorld(true); };
  /** Konturens färg, ur det som materialet skickar till grafikkortet. */
  const kontur = (nyckel) => {
    const program = { uniforms: {}, vertexShader: "", fragmentShader: "" };
    scen.tre.saker.objekt(nyckel).kropp.material.onBeforeCompile(program);
    return program.uniforms.konturFarg.value.getHexString();
  };
  return { scen, markor, platta, tecken, visa, kontur };
}

test("plattan är exakt sakens yta, med skissens styrka: på golvet, vriden, på ett bord och på väggen", () => {
  const karta = {
    soffa: { x: 0, z: 0, r: 0 }, "soffa#2": { x: 2, z: 1, r: 1 }, matbord: { x: -2, z: 1, r: 0 },
    lavalampa: { pa: "matbord", x: 0, z: 0, r: 0 }, tavla: { vagg: 1, u: 0, y: 1.5 },
  };
  const { platta, tecken, visa } = starta(karta);
  const [sb, sd] = receptAv("soffa").yta, [lb, ld] = receptAv("lavalampa").yta, t = receptAv("tavla");
  assert.notEqual(sb, sd);
  const fall = { soffa: [sb, 0, sd], "soffa#2": [sd, 0, sb], lavalampa: [lb, 0, ld], tavla: [0, t.hojd, t.yta[0]] };
  for (const [nyckel, vantad] of Object.entries(fall)) for (const [lage, farg] of [["ja", "38c172"], ["nej", ROD]]) {
    visa(nyckel, lage);
    const matt = new T.Box3().setFromObject(platta).getSize(new T.Vector3()).toArray();
    assert.ok(matt.every((v, i) => Math.abs(v - vantad[i]) < 1e-6), `${nyckel}: ${matt} mot ${vantad}`);
    assert.equal([platta.visible, tecken.visible, platta.material.opacity, platta.material.color.getHexString()].join(), `true,true,0.45,${farg}`);
  }
  visa("lavalampa", "ja");
  assert.ok(platta.getWorldPosition(new T.Vector3()).y > 0.5, "på bordet, inte på golvet");
});

test("bara den valda saken får gul kontur, inte en annan av samma sort, och formen delas fortfarande", () => {
  const { scen, markor, platta, tecken, visa, kontur } = starta({ stol: { x: 0, z: 0, r: 0 }, "stol#2": { x: 1, z: 0, r: 0 } });
  const svart = kontur("stol");
  visa("stol", "vald");
  assert.equal([kontur("stol"), kontur("stol#2")].join(), [GUL, svart].join());
  assert.ok(!platta.visible && !tecken.visible);
  const { objekt } = scen.tre.saker;
  assert.ok(objekt("stol").kropp.geometry === objekt("stol#2").kropp.geometry);
  visa("stol#2", "vald");
  assert.equal([kontur("stol"), kontur("stol#2")].join(), [svart, GUL].join());
  markor.dolj();
  assert.equal([kontur("stol"), kontur("stol#2")].join(), [svart, svart].join());
});

test("en lampa förblir tänd eller släckt när den är vald", () => {
  const { scen, visa, kontur } = starta({ lampa: { x: 0, z: 0, r: 0 } });
  const styrka = () => {
    const program = { uniforms: {}, vertexShader: "", fragmentShader: "" };
    scen.tre.saker.objekt("lampa").kropp.material.onBeforeCompile(program);
    return program.uniforms.glodStyrka.value;
  };
  visa("lampa", "vald");
  assert.equal(styrka(), 1);
  scen.tand("lampa", false);
  assert.equal([styrka(), kontur("lampa")].join(), `0,${GUL}`);
  scen.tand("lampa", true);
  assert.equal([styrka(), kontur("lampa")].join(), `1,${GUL}`);
});

test("en väggsak som inte får plats har röd kontur, och fönstret får också sin kontur", () => {
  const { scen, visa, kontur, platta, markor } = starta({ tavla: { vagg: 0, u: 0, y: 1.5 } });
  visa("tavla", "nej");
  assert.equal(kontur("tavla"), ROD);
  visa("tavla", "ja");
  assert.equal(kontur("tavla"), GUL);
  markor.visa({ karta: {}, fonster: { vagg: 0, u: 0, y: 1.5 }, matt: exempelRum().matt, nyckel: "fonster", lage: "vald" });
  const { fast: { fonster, dorr } } = scen.tre;
  assert.ok(fonster.kropp.material !== dorr.kropp.material && !platta.visible);
  markor.dolj();
  assert.ok(fonster.kropp.material === dorr.kropp.material);
});

test("det som inte har någon kontur får en gul platta i sin storlek: platta bilder, och småsaker på Låg", () => {
  const karta = { pahittad: { x: 0, z: 0, r: 0 }, lavalampa: { x: 2, z: 0, r: 0 } };
  for (const [nyckel, niva, har] of [["pahittad", 2, true], ["lavalampa", 0, true], ["lavalampa", 2, false]]) {
    const { platta, tecken, visa } = starta(karta, { niva });
    visa(nyckel, "vald");
    assert.equal([platta.visible, tecken.visible].join(), [har, false].join(), `${nyckel} nivå ${niva}`);
    if (har) assert.equal([platta.scale.x, platta.scale.y, platta.material.color.getHexString()].join(), [...receptAv(nyckel).yta, GUL].join());
  }
});

test("40 saker blir högst 120 ritanrop också när en flyttas eller är vald", () => {
  for (const blandat of [false, true]) {
    const { scen } = rigg.starta({ antal: 40, blandat, lugnt: true }), markor = skapaMarkor(scen), rum = exempelRum({ antal: 40, blandat });
    for (const nyckel of Object.keys(rum.saker)) for (const lage of ["vald", "nej"]) {
      markor.visa({ karta: rum.saker, fonster: null, matt: rum.matt, nyckel, lage });
      scen.ruta(0, 0);
      const antal = ritanrop(T, scen.tre.scen, scen.tre.kamera);
      assert.ok(antal <= 120, `${nyckel} ${lage}: ${antal}`);
    }
    rigg.stang(scen);
  }
});
