// ============================================================================
// Rummet i 3D (#1016): varje pokal ser ut efter sin karta, också när listan över kartorna kommer sent.
// Kör: node --test test/rum3d-pokaler.test.js
// ============================================================================
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { raknare } from "./helpers/rum3d-form.js";
import { skapaRumRigg } from "./helpers/rum3d-scen.js";
import { bandFarg, motivFor } from "../src/hitta-ratt/hr-pokal-art.js";
import { receptFor } from "../src/rum3d/recept.js";
import { kannPokaler } from "../src/rum3d/recept/pokaler.js";

let rigg;
before(async () => { rigg = await skapaRumRigg(); });
after(() => rigg.stada());

const packs = JSON.parse(readFileSync(new URL("../src/hitta-ratt/content/packs/index.json", import.meta.url), "utf8"));
const utseende = (id) => receptFor(id).delar.map((d) => [d.form, d.farg, ...d.matt, ...d.pos].join()).join(";");

test("två av våra kartor har samma pokal bara om de har det i 2D", (t) => {
  assert.ok(packs.length >= 12);
  const grupper = (fn) => {
    const m = new Map();
    for (const p of packs) m.set(fn(p), [...(m.get(fn(p)) ?? []), p.id]);
    return [...m.values()].map((g) => g.join("+")).sort();
  };
  const i3d = grupper((p) => utseende(`hrpokal-${p.id}`)), i2d = grupper((p) => [motivFor(p.id), p.type, bandFarg(p.id)].join());
  assert.equal(i3d.join(" "), i2d.join(" "));
  t.diagnostic(`lika: ${i3d.filter((g) => g.includes("+")).join(", ") || "inga"}`);
});

test("markören är rätt innan listan har laddats: en ring på områdeskartor, en nål på de andra", () => {
  for (const { id, type } of packs) {
    const fore = receptFor(`hrpokal-${id}`);
    kannPokaler([{ packId: id, typ: type }]);
    assert.equal(fore === receptFor(`hrpokal-${id}`), true, `${id} är ${type}`);
  }
});

test("schackpokalen är bägaren med damen, inte en glob", () => {
  assert.notEqual(utseende("hrpokal-schack-damen"), utseende("hrpokal-sverige-lan"));
  assert.equal(receptFor("hrpokal-schack-damen") === receptFor("hrpokal-schack-damen"), true, "samma svar varje gång");
});

test("en lärares karta: listan kommer efter att rummet öppnats. Rätt motiv då, och allt annat på saken är kvar", () => {
  const nyckel = "hrpokal-e-sen", granne = "hrpokal-sverige-lan", saker = { [nyckel]: { x: 1, z: -1, r: 3 }, [granne]: { x: -1, z: 0, r: 0 } };
  const kvar = new Set(), { scen } = rigg.starta({ antal: 0, niva: 0 });
  scen.visaSaker(saker);
  scen.markera(nyckel, "#ffcc33");
  raknare(scen, kvar);
  const o = scen.tre.saker.objekt(nyckel), g = scen.tre.saker.objekt(granne);
  const bild = () => [o.grupp.position.toArray(), o.grupp.rotation.y, o.kropp.material.id, o.kropp.geometry.drawRange.count === o.kropp.geometry.userData.kropp].join();
  const fore = { bild: bild(), form: o.kropp.geometry.id, granne: g.kropp.geometry.id, antal: scen.tre.saker.antal().former, kvar: kvar.size, sken: utseende(nyckel) };
  assert.equal(o.kropp.material.id, scen.tre.saker.objekt(nyckel).kropp.material.id);

  kannPokaler([{ nyckel, packId: "e-sen", titel: "Våra län", typ: "area", scope: "sverige" }]);
  scen.visaSaker(saker);
  raknare(scen, kvar);
  assert.equal(scen.tre.saker.objekt(nyckel) === o, true, "samma sak");
  assert.notEqual(utseende(nyckel), fore.sken);
  assert.notEqual(o.kropp.geometry.id, fore.form);
  assert.equal(g.kropp.geometry.id, fore.granne, "grannen rörs inte");
  assert.equal(bild(), fore.bild, "plats, vridning, vald kontur och konturens nivå");
  assert.equal(scen.tre.saker.antal().former, fore.antal);
  assert.equal(kvar.size, fore.kvar, "den gamla formen är släppt");

  const nu = o.kropp.geometry.id;
  scen.visaSaker(saker);
  assert.equal(o.kropp.geometry.id, nu, "byggs inte om när inget har ändrats");
  scen.markera(null);
  assert.equal(o.kropp.material.id, g.kropp.material.id);
  rigg.stang(scen);
  assert.equal(kvar.size, 0);
});
